const item = $input.first().json;

let prev = {};
try {
  prev = $('Still Eligible?').item.json || {};
} catch (e) {
  try {
    prev = $('Loop Over Items1').item.json || {};
  } catch (e2) {
    prev = {};
  }
}

function extractText(src) {
  const blocks = src.content || src.output?.[0]?.content || src.message?.content || [];
  if (Array.isArray(blocks)) {
    const textBlock =
      blocks.find((b) => b && b.type === 'text' && b.text) ||
      blocks.find((b) => b && typeof b.text === 'string');
    if (textBlock?.text) return textBlock.text;
  }
  if (typeof src.content === 'string') return src.content;
  return src.text || src.response || src.output || '';
}

function tidy(value) {
  if (value == null) return null;
  const s = String(value)
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/\s*\*+\s*$/g, '')
    .replace(/\s*\[[^\]]*\]/g, '')
    .trim();
  return s || null;
}

function hyperlink(value) {
  const link = tidy(value);
  if (!link) return null;
  if (/^=HYPERLINK\(/i.test(link)) return link;
  return `=HYPERLINK("${link.replace(/"/g, '""')}", "Apply")`;
}

function plainLinkUrl(value) {
  const s = tidy(value);
  if (!s) return null;
  const m = s.match(/^=HYPERLINK\(\s*"((?:[^"]|"")*)"/i);
  if (m) return m[1].replace(/""/g, '"').trim() || null;
  if (/^https?:\/\//i.test(s)) return s;
  return null;
}

function shortFundingType(value) {
  const s = tidy(value);
  if (!s) return null;
  const lower = s.toLowerCase();
  if (/full scholarship|fully funded/.test(lower)) return 'Full Scholarship';
  if (/tuition waiver/.test(lower)) return 'Tuition Waiver';
  if (/partial/.test(lower)) return 'Partial Scholarship';
  const first = s.split('|')[0].trim();
  return first || s;
}

function benefitsWithoutFundingType(value, fundingType) {
  const benefits = tidy(value);
  if (!benefits) return null;
  const normalizedFunding = String(fundingType || '').toLowerCase().replace(/\s+/g, ' ').trim();
  const fundingLabels = new Set([
    normalizedFunding,
    'full scholarship',
    'fully funded',
    'partial scholarship',
    'partially funded',
    'tuition waiver'
  ].filter(Boolean));
  const remaining = benefits
    .split(/\s*[;|]\s*/)
    .map((part) => part.trim())
    .filter((part) => {
      const normalizedPart = part.toLowerCase().replace(/[.!:]+$/, '').replace(/\s+/g, ' ').trim();
      return normalizedPart && !fundingLabels.has(normalizedPart);
    });
  return remaining.length ? remaining.join('; ') : null;
}

function extractCountry(country, host) {
  const fromCountry = tidy(country);
  if (fromCountry && !/https?:|category|host country/i.test(fromCountry) && fromCountry.length < 60) {
    return fromCountry.split(',')[0].trim();
  }
  const hostText = String(host || '');
  const m = hostText.match(/Host Country:\s*([^\[\*]+)/i);
  if (m) return tidy(m[1].split(',')[0]);
  return fromCountry;
}

function extractDegreeLevel(degree, category) {
  const source = `${degree || ''} ${category || ''}`;
  const levels = [];
  if (/undergraduate/i.test(source)) levels.push('Undergraduate');
  if (/postgraduate/i.test(source)) levels.push('Postgraduate');
  if (/masters?/i.test(source)) levels.push('Masters');
  if (/phd|doctoral/i.test(source)) levels.push('PhD');
  if (levels.length) return [...new Set(levels)].join(', ');
  return tidy(degree);
}

const rawText = extractText(item);
const cleaned = String(rawText)
  .trim()
  .replace(/^```(?:json)?\s*/i, '')
  .replace(/```\s*$/i, '')
  .trim();

function fallback(status) {
  return {
    Programme: tidy(prev.Programme || item.Programme),
    Link: hyperlink(prev.Link || item.Link || null),
    'Link URL': plainLinkUrl(prev.Link || item.Link || null),
    University: tidy(prev.UniversityGuess),
    Country: extractCountry(null, prev.Host),
    Field: null,
    'Funding Type': shortFundingType(prev['Funding Type']),
    Benefits: null,
    'Degree Level': extractDegreeLevel(prev.DegreeLevelGuess, prev.Category),
    'Eligibility Notes': tidy(prev['Eligibility Notes Raw']),
    'Documents Required': null,
    Deadline: tidy(prev.Deadline),
    Status: status,
    'Date Applied': null,
    'Referees Contacted': null,
    Priority: null,
    Relevance: null,
  };
}

let parsed;
try {
  parsed = JSON.parse(cleaned);
} catch (e) {
  return [{ json: fallback('Not Started') }];
}

if (Array.isArray(parsed)) parsed = parsed[0] || {};

if (!parsed.University && prev.UniversityGuess) parsed.University = prev.UniversityGuess;
if (!parsed['Degree Level'] && prev.DegreeLevelGuess) parsed['Degree Level'] = prev.DegreeLevelGuess;
if (!parsed.Country && prev.Host) parsed.Country = prev.Host;
if (parsed.Benefits === undefined) parsed.Benefits = null;

parsed.Programme = tidy(parsed.Programme || prev.Programme);
if (parsed.Programme) parsed.Programme = parsed.Programme.replace(/\s*[(\|]\s*(fully funded|full scholarship)(\s*\)\s*)?$/i, '').trim() || parsed.Programme;
parsed.University = tidy(parsed.University);
parsed.Country = extractCountry(parsed.Country, prev.Host);
parsed.Field = parsed.Field == null ? null : tidy(parsed.Field);
parsed['Funding Type'] = shortFundingType(parsed['Funding Type'] || prev['Funding Type']);
parsed.Benefits = benefitsWithoutFundingType(parsed.Benefits, parsed['Funding Type']);
parsed['Degree Level'] = extractDegreeLevel(
  parsed['Degree Level'] || prev.DegreeLevelGuess,
  prev.Category
);
parsed['Eligibility Notes'] = tidy(parsed['Eligibility Notes']);
parsed['Documents Required'] = parsed['Documents Required'] == null ? null : tidy(parsed['Documents Required']);
parsed.Deadline = tidy(parsed.Deadline || prev.Deadline);
const allowedStatuses = ['Not Started', 'Researching', 'Documents in Progress', 'Submitted', 'Interview Stage', 'Accepted', 'Rejected'];
parsed.Status = allowedStatuses.includes(parsed.Status) ? parsed.Status : 'Not Started';
const rawLinkSource = parsed.Link || prev.Link || null;
parsed.Link = hyperlink(rawLinkSource);
parsed['Link URL'] = plainLinkUrl(rawLinkSource) || plainLinkUrl(item.Link || null);
parsed['Date Applied'] = parsed['Date Applied'] ?? null;
parsed['Referees Contacted'] = parsed['Referees Contacted'] ?? null;
parsed.Priority = ['High', 'Medium', 'Low'].includes(parsed.Priority) ? parsed.Priority : null;

const relevanceNum = Number(parsed.CareerRelevance);
parsed.Relevance = Number.isFinite(relevanceNum) ? Math.max(0, Math.min(1, Math.round(relevanceNum * 100) / 100)) : null;

return [{ json: parsed }];
