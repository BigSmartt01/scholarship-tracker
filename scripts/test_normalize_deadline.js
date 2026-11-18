// Smoke test for the Normalize Deadline node code (Phase 2, spec Part A).
const cases = [
  ['March 1, 2027', '2027-03-01'],
  ['February 28, 2027', '2027-02-28'],
  ['2027-03-01', '2027-03-01'],
  ['Not Specified', 'Not Specified'],
  ['Varies by Program', 'Varies by Program'],
  ['05/11/2026', '2026-11-05'],
  [undefined, undefined],
  ['', ''],
];

function isoDate(value) {
if (value == null || value === '') return null;
if (typeof value === 'number' && value > 20000) { const d = new Date(Date.UTC(1899, 11, 30) + value * 86400000); return d.toISOString().slice(0, 10); }
const s = String(value).trim();
if (/^\d{5}(\.\d+)?$/.test(s)) { const d = new Date(Date.UTC(1899, 11, 30) + Number(s) * 86400000); return d.toISOString().slice(0, 10); }
let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
if (m) return `${m[1]}-${m[2].padStart(2,'0')}-${m[3].padStart(2,'0')}`;
m = s.match(/^(\d{1,2})[/. -](\d{1,2})[/. -](\d{4})$/);
if (m) return `${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`;
const d = new Date(s); return Number.isNaN(d.valueOf()) ? null : d.toISOString().slice(0, 10);
}

function normalize(item) {
  const iso = isoDate(item.Deadline);
  return Object.assign({}, item, { Deadline: iso || item.Deadline });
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
