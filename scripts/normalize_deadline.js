// Normalize Deadline node code (Phase 2, Part A). Reuses the exact isoDate()
// parser from Prepare Reminders so sheet and reminder behavior stay identical.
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
const item = $input.first().json;
const iso = isoDate(item.Deadline);
return [{ json: { ...item, Deadline: iso || item.Deadline } }];
