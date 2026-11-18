// Smoke test for deadline sanitizing used by Normalize Deadline.
const fs = require('fs');
const vm = require('vm');
const code = fs.readFileSync(__dirname + '/article_parse.js', 'utf8');
const sandbox = {};
vm.createContext(sandbox);
vm.runInContext(code, sandbox);

const cases = [
  ['March 1, 2027', '2027-03-01'],
  ['February 28, 2027', '2027-02-28'],
  ['2027-03-01', '2027-03-01'],
  ['Not Specified', 'Not Specified'],
  ['Varies by Program', 'Varies by Program'],
  ['05/11/2026', '2026-11-05'],
  ['Dec 15th, 2026 Essay Required No GET SCHOLARSHIP ALERTS', '2026-12-15'],
  [undefined, null],
  ['', null],
];

function normalize(item) {
  return sandbox.sanitizeRow(item);
}

let fails = 0;
for (const [input, expected] of cases) {
  const got = normalize({ Programme: 'P', Deadline: input }).Deadline;
  const ok = got === expected;
  if (!ok) fails++;
  console.log((ok ? 'PASS' : 'FAIL') + ' | ' + JSON.stringify(input) + ' -> ' + JSON.stringify(got) + ' (expected ' + JSON.stringify(expected) + ')');
}
console.log(fails === 0 ? 'ALL PASS' : fails + ' FAILURES');
process.exit(fails === 0 ? 0 : 1);
