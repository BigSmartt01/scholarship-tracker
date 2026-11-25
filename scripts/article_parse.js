function tidy(value) {
  if (value == null) return null;
  const s = String(value)
    .replace(/\u00a0/g, ' ')
    .replace(/\s*\[[^\]]*\]/g, ' ')
    .replace(/\s*\*+\s*/g, ' ')
    .replace(/\s+/g, ' ')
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
  if (!/^https?:\/\//i.test(link)) return link;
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

const MONTHS = {
  jan: '01', january: '01', feb: '02', february: '02', mar: '03', march: '03',
  apr: '04', april: '04', may: '05', jun: '06', june: '06', jul: '07', july: '07',
  aug: '08', august: '08', sep: '09', sept: '09', september: '09',
  oct: '10', october: '10', nov: '11', november: '11', dec: '12', december: '12'
};

function extractDeadline(value) {
  if (value == null || value === '') return null;
  if (typeof value === 'number' && value > 20000) {
    return new Date(Date.UTC(1899, 11, 30) + value * 86400000).toISOString().slice(0, 10);
  }
  let s = String(value).replace(/\u00a0/g, ' ');
  s = s.replace(/Expires\s+Today/ig, ' ');
  s = s.replace(/(\d{4})([A-Za-z])/g, '$1 $2');
  s = s.split(/Essay Required|GET SCHOLARSHIP|APPLICATION TRACKER|Language Proficiency|Award Type|Award Amount|Activate Tracker|SCHOLARSHIP DETAILS|Expires Today/i)[0];
  s = s.replace(/(\d+)(?:st|nd|rd|th)/gi, '$1').replace(/\s+/g, ' ').trim();
  if (!s) return null;
  if (/not specified|varies|rolling|no deadline/i.test(s) && s.length < 40) return tidy(s);
  if (/^\d{5}(\.\d+)?$/.test(s)) {
    return new Date(Date.UTC(1899, 11, 30) + Number(s) * 86400000).toISOString().slice(0, 10);
  }
  let m = s.match(/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/);
  if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  m = s.match(/\b(\d{1,2})[/. -](\d{1,2})[/. -](\d{4})\b/);
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  const monthRe = 'Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?';
  m = s.match(new RegExp('\\b(' + monthRe + ')\\s+(\\d{1,2}),?\\s+(\\d{4})\\b', 'i'));
  if (m && MONTHS[m[1].toLowerCase()]) {
    return `${m[3]}-${MONTHS[m[1].toLowerCase()]}-${m[2].padStart(2, '0')}`;
  }
  m = s.match(new RegExp('\\b(\\d{1,2})\\s+(' + monthRe + '),?\\s+(\\d{4})\\b', 'i'));
  if (m && MONTHS[m[2].toLowerCase()]) {
    return `${m[3]}-${MONTHS[m[2].toLowerCase()]}-${m[1].padStart(2, '0')}`;
  }
  return tidy(s) && tidy(s).length < 40 ? tidy(s) : null;
}

function awardAmountBenefits(value) {
 const s = tidy(value);
 if (!s) return null;
 if (/not specified|varies|^n\/a$|none/i.test(s)) return null;
 if (s.length > 140) return null;
 return s;
}

function eligibleCoursesField(raw) {
 const courses = section(raw, /ELIGIBLE COURSES/i, [/HOW TO APPLY/i, /QUESTIONS PEOPLE/i, /EXPLORE MORE/i]);
 if (!courses) return null;
 if (/accountancy|adult and non formal/i.test(courses)) return null;
 const text = courses.replace(/ELIGIBLE COURSES/i, '').replace(/\+\s*\d+.*$/i, '').replace(/View All.*$/i, '').replace(/\s+/g, ' ').trim();
 if (!text) return null;
 const DISCIPLINE = /\b(?:Engineering|Law|Literature|Design|Mathematics|Linguistics|Counselling|Counseling|Technology|Science|Sharia|Physics|Chemistry|Biology|Medicine|Nursing|Economics|Finance|Business|Management|Architecture)\b/i;
 const words = text.split(' ');
 const names = [];
 let buf = [];
 const flush = () => { if (buf.length) names.push(buf.join(' ')); buf = []; };
 for (const w of words) {
   const startsNew = /^[A-Z]/.test(w) && !/^(?:and|of|&|\/)$/i.test(w);
   const bufText = buf.join(' ');
   if (buf.length && startsNew && DISCIPLINE.test(bufText) && bufText.split(' ').length >= 2) flush();
   buf.push(w);
   if (buf.length >= 6) flush();
 }
 flush();
 const clean = [...new Set(names.map((n) => n.trim()))].filter((n) => n.length >= 4 && n.length < 42 && !/View All|Eligible|How To|Accountancy|Adult And/i.test(n));
 if (!clean.length || clean.length > 12) return null;
 return clean.slice(0, 3).join('; ').slice(0, 80) || null;
}

function essayClause(value) {
 const s = tidy(value);
 if (!s) return null;
 if (/^yes\b/i.test(s)) return 'Essay required: Yes.';
 if (/^no\b/i.test(s)) return 'No essay required.';
 return null;
}

function clipArticle(fullRaw) {
  let raw = String(fullRaw || '').replace(/\s+/g, ' ').trim();
  const detailsStart = raw.search(/\bSCHOLARSHIP DETAILS\b/i);
  const summaryStart = raw.search(/\b(?:SUMMARY|Host Country)\b/i);
  let head = '';
  if (summaryStart >= 0) {
    const headEnd = detailsStart > summaryStart ? detailsStart : summaryStart + 900;
    head = raw.slice(summaryStart, headEnd).split(/GET SCHOLARSHIP ALERTS|APPLICATION TRACKER/i)[0];
  }
  let body = '';
  if (detailsStart >= 0) {
    body = raw.slice(detailsStart);
    const chrome = body.search(/QUESTIONS PEOPLE ARE ASKING|EXPLORE MORE|owner_header|MORE SCHOLARSHIPS ABROAD|MORE OPPORTUNITIES|FOLLOW US\b/i);
    if (chrome > 80) body = body.slice(0, chrome);
  } else {
    body = raw;
    const chrome = body.search(/GET SCHOLARSHIP ALERTS|APPLICATION TRACKER|QUESTIONS PEOPLE ARE ASKING|EXPLORE MORE|owner_header/i);
    if (chrome > 80) body = body.slice(0, chrome);
  }
  return `${head} ${body}`.replace(/\s+/g, ' ').trim().slice(0, 9000);
}

function section(raw, startRe, endRes) {
  const start = raw.search(startRe);
  if (start < 0) return '';
  const rest = raw.slice(start);
  let end = rest.length;
  for (const endRe of endRes) {
    const i = rest.search(endRe);
    if (i > 20 && i < end) end = i;
  }
  return rest.slice(0, end).trim();
}

function universityFromTitle(title) {
  const s = String(title || '');
  if (/ku\s*le[uv]en|leuven/i.test(s)) return 'KU Leuven';
  if (/\bUCL\b/.test(s) || /university college london/i.test(s)) return 'University College London';
  if (/tccm/i.test(s)) return 'Erasmus Mundus TCCM consortium';
  if (/chinese government scholarship/i.test(s)) return 'Chinese universities (CSC)';
  if (/kings?\s+college/i.test(s)) return "King's College London";
  if (/\bBI\s+Presidential/i.test(s)) return 'BI Norwegian Business School';
  if (/e-?just/i.test(s)) return 'Egypt-Japan University of Science and Technology';
  if (/texas\s*a\s*[&mM]/i.test(s)) return 'Texas A&M University';
  if (/daad/i.test(s) && /agecon|hohenheim/i.test(s)) return 'University of Hohenheim';
  if (/ecowas|waho/i.test(s)) return 'University of Ghana / ISED Senegal';
  if (/brunel/i.test(s)) return 'Brunel University London';
  if (/shanghai ocean/i.test(s)) return 'Shanghai Ocean University';
  if (/ihe delft/i.test(s)) return 'IHE Delft Institute for Water Education';
  if (/griffith/i.test(s)) return 'Griffith University';
  if (/erasmus mundus|emerald/i.test(s)) return 'Erasmus Mundus joint programme';
  if (/nnpc|totalenergies/i.test(s)) return 'TotalEnergies / participating universities';
  if (/illinois state/i.test(s)) return 'Illinois State University';
  if (/texas a/i.test(s)) return 'Texas A&M University';
  if (/gates cambridge/i.test(s)) return 'University of Cambridge';
  if (/\bcambridge\b/i.test(s) && !/massachusetts|harvard/i.test(s)) return 'University of Cambridge';
  if (/chevening/i.test(s)) return 'UK universities';
  if (/mastercard foundation|master card/i.test(s)) return 'Mastercard Foundation partner universities';
  if (/\brhodes\b/i.test(s)) return 'University of Oxford';
  const notStop = '(?!Scholarship|Fellowship|Studentship|Masters?|Master|Postgraduate|PhD|Doctoral|Undergraduate|Commonwealth|Shared|in|for)';
  let m = s.match(new RegExp('\\b(University of [A-Z][A-Za-z]+(?:\\s+' + notStop + '[A-Z][A-Za-z]+){0,3})'));
  if (m) return m[1];
  m = s.match(new RegExp('\\b((?:' + notStop + '[A-Z][A-Za-z.\'-]+\\s+){0,4}' + notStop + '[A-Z][A-Za-z.\'-]+ University)'));
  if (m && !/recognized/i.test(m[1])) return m[1];
  return null;
}

function universityFromBody(text) {
  const s = String(text || '');
  const m = s.match(/\b((?:University of [A-Z][A-Za-z]+(?:\s+[A-Z][A-Za-z]+){0,3})|(?:[A-Z][A-Za-z.'-]+(?:\s+[A-Z][A-Za-z.'-]+){0,3}\s+University))\b/);
  if (!m) return null;
  const g = m[1].trim();
  if (/^(A|An|The|To|This|Our|Details)\s/i.test(g)) return null;
  if (/recognized|shanghai ocean/i.test(g)) return null;
  if (g.length > 80) return null;
  return g;
}

function usableUniversity(value) {
  const s = tidy(value);
  if (!s) return null;
  if (/^(a|an|the|uk|to|winners|details)\s+/i.test(s)) return null;
  if (/recognized university|activate tracker|scholarship details|kraskura lab/i.test(s)) return null;
  if (s.length < 4 || s.length > 80) return null;
  if (!/university|universities|institute|college|school|foundation|waho|ised|leuven|programme|program|totalenergies|cambridge|oxford/i.test(s)) return null;
  return s;
}

function countryFromTitle(title) {
  const s = String(title || '');
  const rules = [
    [/\b(?:in|at)\s+(?:the\s+)?united states\b|\bin usa\b|\bin the usa\b/i, 'USA'],
    [/\b(?:in|at)\s+(?:the\s+)?united kingdom\b|\bin uk\b|\bin the uk\b|\buk 2027\b/i, 'UK'],
    [/\bin germany\b/i, 'Germany'],
    [/\bin belgium\b/i, 'Belgium'],
    [/\bin france\b/i, 'France'],
    [/\bin norway\b/i, 'Norway'],
    [/\bin china\b/i, 'China'],
    [/\bin japan\b/i, 'Japan'],
    [/\bin canada\b/i, 'Canada'],
    [/\bin ireland\b/i, 'Ireland'],
    [/\bin australia\b/i, 'Australia'],
    [/\bin ghana\b/i, 'Ghana'],
    [/\bin egypt\b/i, 'Egypt'],
    [/\bin netherlands\b|\bin the netherlands\b/i, 'Netherlands']
  ];
  for (const [re, name] of rules) {
    if (re.test(s)) return name;
  }
  return null;
}

function cleanCountry(value) {
  const s = tidy(value);
  if (!s) return null;
  if (/^[\d.\s]+/.test(s) && s.length < 20) return null;
  if (/be no o|https?:|category|eligible|afghanistan|aland islands/i.test(s)) return null;
  const first = s.split(/[,|/]/)[0].trim();
  if (/united states|^usa$|^u\.s\.a\.?$/i.test(first)) return 'USA';
  if (/united kingdom|^uk$|^england$|^britain$/i.test(first)) return 'UK';
  if (first.length > 40) return null;
  if (!/^[A-Z]/.test(first)) return null;
  return first;
}

function shortEligible(raw, grabbed) {
  const text = `${grabbed || ''} ${raw || ''}`;
  const card = text.match(/Nigeria\s*&\s*\d+\s*Countries/i);
  const req = section(raw, /SCHOLARSHIP REQUIREMENTS|ELIGIBILITY REQUIREMENTS|To be considered|To qualify|Applicants must/i, [
    /BENEFITS\b/i, /ELIGIBLE COURSES/i, /HOW TO APPLY/i, /REQUIRED DOCUMENTS/i, /WHERE WILL/i
  ]);
  let reqBit = null;
  const sent = req.match(/To (?:be considered|qualify|apply)[^.!]{10,220}/i)
    || req.match(/Applicants must[^.!]{10,220}/i)
    || req.match(/you must[^.!]{10,180}/i);
  if (sent) reqBit = tidy(sent[0]);
  const parts = [];
  if (card) parts.push(card[0]);
  else if (/nigeria/i.test(text) && ((text.match(/\b[A-Z][a-z]{2,}\b/g) || []).length > 12)) {
    parts.push('Includes Nigeria');
  }
  if (reqBit) parts.push(reqBit);
  let out = parts.join('. ');
  if (!out) {
    const g = tidy(grabbed);
    if (g && g.length < 160 && !/afghanistan|aland islands|view all/i.test(g)) out = g;
  }
  if (!out) return null;
  if (/GET SCHOLARSHIP|APPLICATION TRACKER|owner_header|WHATSAPP/i.test(out)) {
    out = (card ? card[0] : '') + (reqBit ? '. ' + reqBit : '');
  }
  out = tidy(out);
  if (out && out.length > 240) out = out.slice(0, 237) + '...';
  return out;
}

function documentsFrom(raw) {
  const block = section(raw, /HOW TO APPLY|REQUIRED DOCUMENTS|Documents Required|Application Documents/i, [
    /QUESTIONS PEOPLE/i, /EXPLORE MORE/i, /ELIGIBLE COURSES/i
  ]);
  const found = [];
  const checks = [
    [/cover letter/i, 'Cover letter'],
    [/\bCV\b|resume/i, 'CV/Resume'],
    [/transcript/i, 'Transcripts'],
    [/recommendation|reference/i, 'References'],
    [/passport|proof of nationality|national identity/i, 'Proof of nationality'],
    [/degree certificate|academic certificate|copies of the required academic/i, 'Academic certificates'],
    [/motivation letter/i, 'Motivation letter'],
    [/research proposal|concept note|dissertation project/i, 'Research proposal'],
    [/english|ielts|toefl/i, 'English proficiency proof']
  ];
  for (const [re, label] of checks) {
    if (re.test(block) && !found.includes(label)) found.push(label);
  }
  if (found.length) return found.join('; ');
  const clipped = tidy(block.replace(/HOW TO APPLY/i, ''));
  if (
    clipped &&
    clipped.length > 40 &&
    clipped.length < 280 &&
    !/GET SCHOLARSHIP|WHATSAPP|https?:\/\/|scholarshipregion\.com/i.test(clipped)
  ) {
    return clipped.slice(0, 240);
  }
  return null;
}

function fieldGuess(raw, title) {
  const t = `${title || ''} ${raw || ''}`;
  if (/embedded|biomedical|electrical|mechanical|computer science|artificial intelligence|\bAI\b|engineering/i.test(t) && /scholarship/i.test(t)) {
    if (/agricultural economics|agecon/i.test(t)) return 'Agricultural Economics';
    if (/public health/i.test(t)) return 'Public Health';
    if (/artificial intelligence|computer science/i.test(t)) return 'Computer Science / AI';
    if (/biomedical/i.test(t)) return 'Biomedical Engineering';
  }
  if (/agricultural economics|agecon/i.test(t)) return 'Agricultural Economics';
  if (/public health/i.test(t)) return 'Public Health';
  if (/fisheries|fish ecology|aquatic/i.test(t)) return 'Fisheries / Ecology';
  if (/law and technology|LLM/i.test(t)) return 'Law / Technology';
  const courses = section(raw, /ELIGIBLE COURSES/i, [/HOW TO APPLY/i, /QUESTIONS PEOPLE/i, /EXPLORE MORE/i]);
  if (/accountancy|adult and non formal|view all/i.test(courses)) return null;
  const names = courses.replace(/ELIGIBLE COURSES/i, '').match(/[A-Z][A-Za-z][A-Za-z/& ]{3,40}/g) || [];
  const clean = names.map((n) => n.trim()).filter((n) => n.length < 42 && !/View All|Eligible|How To|Accountancy|Adult And/i.test(n));
  if (clean.length && clean.length <= 8) return [...new Set(clean)].slice(0, 3).join('; ').slice(0, 80);
  return null;
}

function shortFundingType(value) {
  const original = tidy(value);
  if (!original) return null;
  const lower = original.toLowerCase();
  if (/full scholarship|fully funded/.test(lower)) return 'Full Scholarship';
  if (/tuition waiver/.test(lower)) return 'Tuition Waiver';
  if (/partial/.test(lower)) return 'Partial Scholarship';
  const trimmed = original.replace(/\s*No IELTS Required.*$/i, '').split('|')[0].trim();
  return trimmed || original;
}

function benefitsFromSection(raw) {
  const ben = section(raw, /\bBENEFITS\b/i, [/ELIGIBLE COURSES/i, /HOW TO APPLY/i, /REQUIRED DOCUMENTS/i, /SCHOLARSHIP REQUIREMENTS/i]);
  const money = String(ben || raw).match(/(?:USD|EUR|GBP|NGN)?\s*[\$€£]\s?[\d,]+(?:\.\d+)?(?:\s*(?:per year|\/yr|stipend|monthly|per month|grant))?/gi) || [];
  const bits = [];
  for (const m of money) {
    const t = tidy(m);
    if (t && !bits.includes(t)) bits.push(t);
  }
  if (/tuition/i.test(ben)) bits.push('Tuition');
  if (/health/i.test(ben)) bits.push('Healthcare');
  if (/travel|airfare/i.test(ben)) bits.push('Travel');
  if (/accommodation|housing/i.test(ben)) bits.push('Accommodation');
  if (bits.length) return bits.slice(0, 6).join('; ');
  const clipped = tidy(ben.replace(/^\s*BENEFITS\s*/i, ''));
  if (clipped && clipped.length > 20 && clipped.length < 220 && !isDump(clipped)) return clipped;
  return null;
}

function benefitsWithoutFundingType(value, fundingType) {
  let benefits = tidy(value);
  if (!benefits) return null;
  benefits = benefits.replace(/\s*No IELTS Required.*$/i, '').trim();
  const normalizedFunding = String(fundingType || '').toLowerCase().replace(/\s+/g, ' ').trim();
  const fundingLabels = new Set([
    normalizedFunding, 'full scholarship', 'fully funded', 'partial scholarship', 'partially funded', 'tuition waiver'
  ].filter(Boolean));
  const remaining = benefits
    .split(/\s*[;|]\s*/)
    .map((part) => part.trim())
    .filter((part) => {
      const normalizedPart = part.toLowerCase().replace(/[.!:]+$/, '').replace(/\s+/g, ' ').trim();
      return normalizedPart && !fundingLabels.has(normalizedPart) && !/get scholarship alerts|whatsapp/i.test(normalizedPart);
    });
  let out = remaining.length ? remaining.join('; ') : null;
  if (out && out.length > 220) out = out.slice(0, 217) + '...';
  return out;
}

function extractDegreeLevel(degree, category, programme) {
  const source = `${degree || ''} ${category || ''} ${programme || ''}`;
  const levels = [];
  if (/undergraduate/i.test(source)) levels.push('Undergraduate');
  if (/postgraduate/i.test(source)) levels.push('Postgraduate');
  if (/masters?/i.test(source)) levels.push('Masters');
  if (/phd|doctoral/i.test(source)) levels.push('PhD');
  if (levels.length) return [...new Set(levels)].join(', ');
  return tidy(degree);
}

function relevanceScore(item) {
  const text = `${item.Field || ''} ${item.EligibleCourses || ''} ${item.Programme || ''} ${item.pageExcerpt || ''} ${item['Eligibility Notes'] || ''}`.toLowerCase();
  const strong = /embedded|biomedical|electrical|mechanical|computer science|artificial intelligence|\bcs\b|energy|power systems|engineering|electronics/;
  const none = /literature|linguistics|theology|fine art|music|nursing only|law\b/.test(text) && !strong.test(text);
  if (none) return 0.2;
  if (/embedded systems|biomedical engineering|electrical engineering|computer science|artificial intelligence/.test(text)) return 0.9;
  if (strong.test(text)) return 0.75;
  if (/public health|medicine|agriculture|fisheries|economics/.test(text)) return 0.45;
  return 0.5;
}

function isDump(value) {
  const s = String(value || '');
  return /GET SCHOLARSHIP ALERTS|APPLICATION TRACKER|owner_header|WHATSAPP Receive|Afghanistan Åland|View All SCHOLARSHIP/i.test(s) || s.length > 400;
}

function parseArticle(fullRaw, listing) {
  const programme = cleanProgramme(listing.Programme) || listing.Programme || null;
  const programmeLink = {
    Programme: programme,
    Link: listing.Link || null,
    SourceStudyLevel: listing.SourceStudyLevel || null
  };
  const canonicalMatch = String(fullRaw || '').match(/https?:\/\/(?:www\.)?scholarsregion\.com\/scholarship\/[^\s\]"'<>]+/i);
  const canonicalDetailUrl = canonicalMatch ? canonicalMatch[0].replace(/[.,;]+$/, '') : listing.canonicalDetailUrl || null;

  const raw = clipArticle(fullRaw);
  const details = section(raw, /SCHOLARSHIP DETAILS|SUMMARY\b/i, [/ELIGIBLE COUNTRIES/i, /SCHOLARSHIP REQUIREMENTS/i, /GET SCHOLARSHIP/i]);
  const req = section(raw, /SCHOLARSHIP REQUIREMENTS|ELIGIBILITY REQUIREMENTS/i, [/BENEFITS\b/i, /ELIGIBLE COURSES/i, /HOW TO APPLY/i]);
  const ben = section(raw, /\bBENEFITS\b/i, [/ELIGIBLE COURSES/i, /HOW TO APPLY/i, /REQUIRED DOCUMENTS/i]);
  const how = section(raw, /HOW TO APPLY|REQUIRED DOCUMENTS/i, [/QUESTIONS PEOPLE/i, /EXPLORE MORE/i, /ELIGIBLE COURSES/i]);
  const courses = section(raw, /ELIGIBLE COURSES/i, [/HOW TO APPLY/i, /QUESTIONS PEOPLE/i]).slice(0, 280);

  const labels = ['Host Country', 'Host', 'Study Abroad', 'Category', 'Eligible Countries', 'Eligible Courses', 'Award Type', 'Award Amount', 'Deadline', 'Essay Required', 'Language Proficiency', 'Scholarship Alerts'];
  function grab(label) {
    const stop = labels.filter((item) => item !== label).map((item) => item.replace(/ /g, '\\s+')).join('|');
    const re = new RegExp(label.replace(/ /g, '\\s+') + '\\s*:?\\s*(.*?)(?=\\s(?:' + stop + '|SCHOLARSHIP DETAILS|SCHOLARSHIP REQUIREMENTS|GET SCHOLARSHIP|Essay Required)\\s*:?|$)', 'i');
    const match = raw.match(re);
    return match ? tidy(match[1]) : null;
  }

  const HostCountry = cleanCountry(grab('Host Country')) || listing.HostCountry || countryFromTitle(programme);
  const Host = grab('Host');
  const Category = grab('Category') || listing.Category || null;
  const EligibleCountries = grab('Eligible Countries');
  const AwardType = grab('Award Type');
  const AwardAmount = grab('Award Amount');
  const essayRaw = tidy(grab('Essay Required'));
  const EssayRequired = essayRaw && /^(yes|no)\b/i.test(essayRaw) ? essayRaw : null;
  const Reward = AwardType || listing['Funding Type'] || null;
  const Deadline = extractDeadline(grab('Deadline') || listing.Deadline || raw);

  const universityGuess = usableUniversity(universityFromTitle(programme))
    || usableUniversity(universityFromBody(details || raw.slice(0, 1200)))
    || usableUniversity(listing.UniversityGuess);

  const eligibilityRaw = shortEligible(raw, EligibleCountries);
  const pageExcerpt = [details.slice(0, 900), req.slice(0, 450), ben.slice(0, 300), how.slice(0, 300), courses]
    .map((part) => tidy(part))
    .filter(Boolean)
    .join('\n\n')
    .slice(0, 2200);

  return {
    ...listing,
    ...programmeLink,
    Host: Host || HostCountry || listing.Host,
    HostCountry,
    Category,
    'Funding Type': shortFundingType(Reward) || Reward,
    Deadline,
    'Eligibility Notes Raw': eligibilityRaw,
    UniversityGuess: universityGuess,
    DegreeLevelGuess: extractDegreeLevel(listing.DegreeLevelGuess, Category, programme),
    DocumentsSnippet: documentsFrom(raw) || listing.DocumentsSnippet || null,
    FieldGuess: fieldGuess(raw, programme),
 Field: eligibleCoursesField(raw),
    BenefitsGuess: [awardAmountBenefits(AwardAmount), benefitsFromSection(raw)].filter(Boolean).join('; ') || null,
    EligibleCourses: eligibleCoursesField(raw),
    EssayRequired: EssayRequired,
    canonicalDetailUrl,
    pageExcerpt: pageExcerpt || raw.slice(0, 1800)
  };
}

function sanitizeRow(item) {
  const programme = cleanProgramme(item.Programme);
  const funding = shortFundingType(item['Funding Type'] || item.Reward);
  const benefits = benefitsWithoutFundingType(item.Benefits || item.BenefitsGuess || item['Funding Type'], funding) || item.BenefitsGuess;
  let eligibility = tidy(item['Eligibility Notes']) || tidy(item['Eligibility Notes Raw']);
  const essay = essayClause(item.EssayRequired);
  if (essay && !/essay/i.test(eligibility || '')) eligibility = [eligibility, essay].filter(Boolean).join(' ');
  if (isDump(eligibility)) eligibility = tidy(item['Eligibility Notes Raw']);
  if (isDump(eligibility)) eligibility = shortEligible(item.pageExcerpt || '', null);
  if (eligibility && eligibility.length > 240) eligibility = eligibility.slice(0, 237) + '...';

  let documents = tidy(item['Documents Required']) || tidy(item.DocumentsSnippet);
  if (isDump(documents) || /https?:\/\/|scholarshipregion\.com/i.test(documents || '')) {
    documents = tidy(item.DocumentsSnippet);
  }
  if (documents && /https?:\/\/|scholarshipregion\.com/i.test(documents)) documents = null;
  if (documents && documents.length > 240) documents = documents.slice(0, 237) + '...';

  let field = tidy(item.Field) || tidy(item.EligibleCourses) || tidy(item.FieldGuess);
  if (isDump(field) || (field && field.length > 80) || /accountancy|adult and non formal/i.test(field || '')) {
    field = tidy(item.EligibleCourses) || tidy(item.FieldGuess);
  }
  if (field && (/accountancy|adult and non formal/i.test(field) || field.length > 80)) field = null;
  if (field && field.length > 80) field = field.slice(0, 77) + '...';

  const uni = universityFromTitle(programme)
    || usableUniversity(item.University)
    || usableUniversity(item.UniversityGuess);

  const country = cleanCountry(item.Country)
    || countryFromTitle(programme)
    || cleanCountry(item.HostCountry)
    || cleanCountry(item.Host);

  const deadline = extractDeadline(item.Deadline) || extractDeadline(item.pageExcerpt);
  const allowedStatuses = ['Not Started', 'Researching', 'Documents in Progress', 'Submitted', 'Interview Stage', 'Accepted', 'Rejected'];
  const status = allowedStatuses.includes(item.Status) ? item.Status : 'Not Started';
  const rawLink = item.Link || item['Link URL'] || null;
  const relevanceNum = Number(item.Relevance != null ? item.Relevance : item.CareerRelevance);
  let relevance = Number.isFinite(relevanceNum)
    ? Math.max(0, Math.min(1, Math.round(relevanceNum * 100) / 100))
    : null;
  if (relevance == null) relevance = relevanceScore({ ...item, Field: field, EligibleCourses: item.EligibleCourses, Programme: programme });

  return {
    Programme: programme,
    University: uni,
    Country: country,
    Field: field,
    'Funding Type': funding,
    Benefits: benefits,
    'Degree Level': extractDegreeLevel(item['Degree Level'] || item.DegreeLevelGuess, item.Category, programme),
    'Eligibility Notes': eligibility,
    'Documents Required': documents,
    Deadline: deadline,
    Status: status,
    'Date Applied': item['Date Applied'] ?? null,
    'Referees Contacted': item['Referees Contacted'] ?? null,
    Link: hyperlink(rawLink),
    'Link URL': plainLinkUrl(rawLink),
    Relevance: relevance,
    pageExcerpt: item.pageExcerpt,
    Host: item.Host,
    HostCountry: item.HostCountry,
    Category: item.Category,
    UniversityGuess: item.UniversityGuess,
    DegreeLevelGuess: item.DegreeLevelGuess,
    'Eligibility Notes Raw': item['Eligibility Notes Raw'],
    DocumentsSnippet: item.DocumentsSnippet,
    canonicalDetailUrl: item.canonicalDetailUrl,
    mastersEligible: item.mastersEligible,
    eligible: item.eligible
  };
}
