// Smoke test for new_clean_ai.js parse/clamp logic (Phase 3).
// Stubs n8n globals, feeds synthetic AI responses.
const fs = require('fs');
const code = fs.readFileSync('scripts/new_clean_ai.js', 'utf8');

function run(aiJson, prevOverrides) {
  const prev = Object.assign({ Programme: 'Prev Prog', Link: 'https://prev.example/x' }, prevOverrides || {});
  global.$input = { first: () => ({ json: aiJson }) };
  global.$ = (name) => {
    if (name === 'Still Eligible?') return { item: { json: prev } };
    if (name === 'Loop Over Items1') return { item: { json: {} } };
    throw new Error('unexpected node ref: ' + name);
  };
  const out = new Function('$input', '$', code + '\nreturn "no-return";')(global.$input, global.$);
  return out;
}

const cases = [
  ['valid 0.87', { text: JSON.stringify({ Programme: 'Eng Scholarship', CareerRelevance: 0.87 }) }, 'Relevance', 0.87],
  ['clamp high 1.5 -> 1', { text: JSON.stringify({ Programme: 'X', CareerRelevance: 1.5 }) }, 'Relevance', 1],
  ['clamp low -0.2 -> 0', { text: JSON.stringify({ Programme: 'X', CareerRelevance: -0.2 }) }, 'Relevance', 0],
  ['round 0.876 -> 0.88', { text: JSON.stringify({ Programme: 'X', CareerRelevance: 0.876 }) }, 'Relevance', 0.88],
  ['garbage string -> null', { text: JSON.stringify({ Programme: 'X', CareerRelevance: 'high' }) }, 'Relevance', null],
  ['missing -> null', { text: JSON.stringify({ Programme: 'X' }) }, 'Relevance', null],
  ['fallback invalid JSON', { text: 'not json at all' }, 'Relevance', null],
  ['fallback keeps Programme', { text: 'not json at all' }, 'Programme', 'Prev Prog'],
];

let fails = 0;
for (const [name, aiJson, field, expected] of cases) {
  const out = run(aiJson);
  const got = out[0].json[field];
  const ok = got === expected;
  if (!ok) fails++;
  console.log((ok ? 'PASS' : 'FAIL') + ' | ' + name + ' | got=' + JSON.stringify(got) + ' expected=' + JSON.stringify(expected));
}
console.log(fails === 0 ? 'ALL PASS' : fails + ' FAILURES');
process.exit(fails === 0 ? 0 : 1);
