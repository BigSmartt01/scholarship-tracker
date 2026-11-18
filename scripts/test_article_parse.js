const fs = require('fs');
const vm = require('vm');
const code = fs.readFileSync(__dirname + '/article_parse.js', 'utf8');
const sandbox = {};
vm.createContext(sandbox);
vm.runInContext(code, sandbox);
const { parseArticle, sanitizeRow, extractDeadline, universityFromTitle, countryFromTitle } = sandbox;

const towsonDump = `GET SCHOLARSHIP ALERTS ON WHATSAPP Receive instant updates. APPLICATION TRACKER Application OpenAccepting applications SCHOLARSHIP DETAILS The Kraskura Lab in the Fischer College of Natural Sciences at Towson University is leading an innovative new study. ELIGIBLE COUNTRIES Nigeria Afghanistan Åland Islands Albania Algeria +236 View All SCHOLARSHIP REQUIREMENTS The competitive candidate for this position will have strong skills in statistical modeling of ecological data. BENEFITS full tuition remission and a $23,400 stipend. ELIGIBLE COURSES Animal And Environmental Biology Biology Fisheries HOW TO APPLY submit a one-page cover letter, a CV or resume, and contact information for three professional references. QUESTIONS PEOPLE ARE ASKING EXPLORE MORE owner_header_image Shanghai Ocean University Scholarship`;

let fails = 0;
function check(name, got, expected) {
  const ok = expected instanceof RegExp ? expected.test(String(got)) : got === expected;
  if (!ok) fails++;
  console.log((ok ? 'PASS' : 'FAIL') + ' | ' + name + ' | got=' + JSON.stringify(got) + ' expected=' + JSON.stringify(expected));
}

check('deadline chrome', extractDeadline('Dec 15th, 2026 Essay Required No GET SCHOLARSHIP ALERTS ON WHATSAPP'), '2026-12-15');
check('deadline feb', extractDeadline('February 28, 2027'), '2027-02-28');
check('deadline glue expires', extractDeadline('Nov 18, 2026Expires Today'), '2026-11-18');
check('deadline january long', extractDeadline('January 15, 2027'), '2027-01-15');
check('deadline not specified', extractDeadline('Not Specified'), 'Not Specified');
check('uni towson title', universityFromTitle('Towson University Masters Scholarship in USA'), 'Towson University');
check('uni birmingham', universityFromTitle('University of Birmingham Commonwealth Shared Scholarship in UK 2027'), 'University of Birmingham');
check('uni ku leuven', universityFromTitle('Master Mind Ku Leven Scholarship in Belgium 2027'), 'KU Leuven');
check('country usa', countryFromTitle('Towson University Masters Scholarship in USA'), 'USA');
check('country uk', countryFromTitle('University of Birmingham Commonwealth Shared Scholarship in UK 2027'), 'UK');

const parsed = parseArticle(
  'Host Country: United States Category: Masters Reward: Fully Funded Deadline: Dec 15th, 2026 Essay Required No GET SCHOLARSHIP ALERTS ' + towsonDump,
  { Programme: 'Towson University Masters Scholarship in USA', Link: 'https://www.scholarshipregion.com/towson-university-masters-scholarship/' }
);
check('parse uni', parsed.UniversityGuess, 'Towson University');
check('parse country', parsed.HostCountry, 'USA');
check('parse deadline', parsed.Deadline, '2026-12-15');
check('parse eligibility short', (parsed['Eligibility Notes Raw'] || '').length < 250, true);
check('parse no dump', /GET SCHOLARSHIP|APPLICATION TRACKER|Åland/i.test(parsed['Eligibility Notes Raw'] || ''), false);
check('parse docs', /CV|Cover letter|References/i.test(parsed.DocumentsSnippet || ''), true);
check('parse excerpt no related', /Shanghai Ocean/i.test(parsed.pageExcerpt || ''), false);

const row = sanitizeRow({
  ...parsed,
  University: 'DETAILS The Kraskura Lab in the Fischer College',
  Country: '. 2. Be no o',
  'Eligibility Notes': towsonDump,
  Deadline: 'Dec 15th, 2026 Essay Required No GET SCHOLARSHIP ALERTS ON WHATSAPP',
  Status: 'Link Broken - Skipped',
  Field: null
});
check('sanitize uni', row.University, 'Towson University');
check('sanitize country', row.Country, 'USA');
check('sanitize deadline iso', row.Deadline, '2026-12-15');
check('sanitize status', row.Status, 'Not Started');
check('sanitize elig len', row['Eligibility Notes'] && row['Eligibility Notes'].length <= 240, true);
check('sanitize relevance', typeof row.Relevance === 'number', true);
check('sanitize link formula', /^=HYPERLINK\(/.test(row.Link || ''), true);

const mind = sanitizeRow({
  Programme: 'Master Mind Ku Leven Scholarship in Belgium 2027',
  University: 'Shanghai Ocean University',
  Link: 'https://www.scholarshipregion.com/master-mind-ku-leven-scholarship/'
});
check('ku leuven not shanghai', mind.University, 'KU Leuven');
check('belgium', mind.Country, 'Belgium');

const withBen = parseArticle(
  'Host Country: United States Deadline: Dec 15th, 2026 SCHOLARSHIP DETAILS Towson University. BENEFITS full tuition remission and a $23,400 stipend per year and health benefits. HOW TO APPLY submit a CV.',
  { Programme: 'Towson University Masters Scholarship in USA', Link: 'https://www.scholarshipregion.com/towson-university-masters-scholarship/' }
);
check('benefits money', /23,400/.test(withBen.BenefitsGuess || ''), true);
const sanBen = sandbox.sanitizeRow(withBen);
check('sanitize benefits', /23,400/.test(sanBen.Benefits || ''), true);

check('uni emerald', universityFromTitle('EMerald Erasmus Mundus Joint Master'), 'Erasmus Mundus joint programme');
check('uni gates', universityFromTitle('Gates Cambridge Scholarship'), 'University of Cambridge');
check('uni ihe', universityFromTitle('IHE Delft Water and Sustainable Development Scholarship'), 'IHE Delft Institute for Water Education');
check('uni ucl math', universityFromTitle('University College London Mathematics Scholarship in UK 2027'), 'University College London');
check('uni tccm', universityFromTitle('2027 TCCM Masters Scholarship in Spain, France, Netherlands, Italy'), 'Erasmus Mundus TCCM consortium');
check('sanitize glue deadline', sandbox.sanitizeRow({ Programme: 'Texas A&M University Scholarship 2027 in USA', Deadline: 'Nov 18, 2026Expires Today' }).Deadline, '2026-11-18');

const dirtyDocs = sanitizeRow({
  Programme: 'University of Birmingham Commonwealth Shared Scholarship in UK 2027',
  'Documents Required': 'https://www.scholarshipregion.com/birmingham-commonwealth-shared-scholarship/ Masters Scholarships',
  DocumentsSnippet: 'Cover letter; CV/Resume; Transcripts'
});
check('docs drop related url', /https?:\/\//.test(dirtyDocs['Documents Required'] || ''), false);
check('docs keep snippet', /CV/.test(dirtyDocs['Documents Required'] || ''), true);

const catalogField = sanitizeRow({
  Programme: 'Towson University Masters Scholarship in USA',
  Field: 'Accountancy; Adult And Non Formal Education; Agriculture'
});
check('field drop catalog', catalogField.Field == null, true);

console.log(fails === 0 ? 'ALL PASS' : fails + ' FAILURES');
process.exit(fails === 0 ? 0 : 1);
