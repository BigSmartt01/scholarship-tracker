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

function cleanProgramme(value) {
  let s = tidy(value);
  if (!s) return null;
  s = s.replace(/\s*\|\s*(fully funded|full scholarship|step-by-step.*|how to.*)\b.*$/i, '');
  s = s.replace(/\s*\((fully funded|full scholarship)\)\s*$/i, '');
  s = s.replace(/\s*\.{2,}$/g, '').trim();
  return s || tidy(value);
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
  s = s.replace(/\s*No IELTS Required.*$/i, '').trim();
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

function extractCountry(country, host, hostCountry) {
  const sources = [country, hostCountry, host];
  for (const source of sources) {
    const text = String(source || '');
    const labeled = text.match(/(?:Host Country|Country)\s*:?\s*([^\[\*|,/]+)/i);
    if (labeled) {
      const value = tidy(labeled[1]);
      if (value && value.length < 60 && !/https?:|category|eligible/i.test(value)) return value.split(',')[0].trim();
    }
    const simple = tidy(source);
    if (simple && simple.length < 40 && !/https?:|category|\//.test(simple) && /^[A-Z]/.test(simple)) {
      return simple.split(/[,|]/)[0].trim();
    }
  }
  return null;
}

function usableUniversity(value) {
  const s = tidy(value);
  if (!s) return null;
  if (/^(a|an|the|uk|to|winners)\s+/i.test(s)) return null;
  if (/recognized university|activate tracker|scholarship details/i.test(s)) return null;
  if (s.length < 4 || s.length > 80) return null;
  if (!/university|institute|college|school|foundation/i.test(s)) return null;
  return s;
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
    Programme: cleanProgramme(prev.Programme || item.Programme),
    Link: hyperlink(prev.Link || item.Link || null),
    'Link URL': plainLinkUrl(prev.Link || item.Link || null),
    University: usableUniversity(prev.UniversityGuess),
    Country: extractCountry(null, prev.Host, prev.HostCountry),
    Field: null,
    'Funding Type': shortFundingType(prev['Funding Type']),
    Benefits: benefitsWithoutFundingType(prev['Funding Type'], shortFundingType(prev['Funding Type'])),
    'Degree Level': extractDegreeLevel(prev.DegreeLevelGuess, prev.Category),
    'Eligibility Notes': tidy(prev['Eligibility Notes Raw']),
    'Documents Required': null,
    Deadline: tidy(prev.Deadline),
    Status: status,
    'Date Applied': null,
    'Referees Contacted': null,
    Relevance: null
  };
}

let parsed;
try {
  parsed = JSON.parse(cleaned);
} catch (e) {
  return [{ json: fallback('Not Started') }];
}

if (Array.isArray(parsed)) parsed = parsed[0] || {};

parsed.Programme = cleanProgramme(parsed.Programme || prev.Programme);
parsed.University = usableUniversity(parsed.University) || usableUniversity(prev.UniversityGuess);
parsed.Country = extractCountry(parsed.Country, prev.Host, prev.HostCountry);
parsed.Field = parsed.Field == null ? null : tidy(parsed.Field);
parsed['Funding Type'] = shortFundingType(parsed['Funding Type'] || prev['Funding Type']);
parsed.Benefits = benefitsWithoutFundingType(
  parsed.Benefits || prev['Funding Type'],
  parsed['Funding Type']
);
parsed['Degree Level'] = extractDegreeLevel(
  parsed['Degree Level'] || prev.DegreeLevelGuess,
  prev.Category
);
let eligibility = tidy(parsed['Eligibility Notes']);
const rawNotes = tidy(prev['Eligibility Notes Raw']);
if (!eligibility || eligibility.length < 25 || /owner_header|eligible countries \*/i.test(eligibility)) {
  eligibility = rawNotes || eligibility;
}
if (eligibility && eligibility.length > 280) eligibility = eligibility.slice(0, 277) + '...';
parsed['Eligibility Notes'] = eligibility;
parsed['Documents Required'] = parsed['Documents Required'] == null ? null : tidy(parsed['Documents Required']);
parsed.Deadline = tidy(parsed.Deadline || prev.Deadline);
const allowedStatuses = ['Not Started', 'Researching', 'Documents in Progress', 'Submitted', 'Interview Stage', 'Accepted', 'Rejected'];
parsed.Status = allowedStatuses.includes(parsed.Status) ? parsed.Status : 'Not Started';
const rawLinkSource = parsed.Link || prev.Link || null;
parsed.Link = hyperlink(rawLinkSource);
parsed['Link URL'] = plainLinkUrl(rawLinkSource) || plainLinkUrl(item.Link || null);
parsed['Date Applied'] = parsed['Date Applied'] ?? null;
parsed['Referees Contacted'] = parsed['Referees Contacted'] ?? null;
const relevanceNum = Number(parsed.CareerRelevance);
parsed.Relevance = Number.isFinite(relevanceNum)
  ? Math.max(0, Math.min(1, Math.round(relevanceNum * 100) / 100))
  : null;
delete parsed.Priority;
delete parsed.CareerRelevance;

return [{ json: parsed }];
