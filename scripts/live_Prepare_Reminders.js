const now = new Date();
const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Lagos', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
const thresholds = new Set([30, 14, 7, 3, 1]);
function isoDate(value) {
  if (value == null || value === '') return null;
  if (typeof value === 'number' && value > 20000) { const d = new Date(Date.UTC(1899, 11, 30) + value * 86400000); return d.toISOString().slice(0, 10); }
  let s = String(value).trim();
  if (/^\d{5}(\.\d+)?$/.test(s)) { const d = new Date(Date.UTC(1899, 11, 30) + Number(s) * 86400000); return d.toISOString().slice(0, 10); }
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return `${m[1]}-${m[2].padStart(2,'0')}-${m[3].padStart(2,'0')}`;
  m = s.match(/^(\d{1,2})[/. -](\d{1,2})[/. -](\d{4})$/);
  if (m) return `${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`;
  s = s.replace(/(\d+)(?:st|nd|rd|th)/gi, '$1');
  const d = new Date(s); return Number.isNaN(d.valueOf()) ? null : d.toISOString().slice(0, 10);
}
function plainLink(value) {
  const s = String(value == null ? '' : value).trim();
  if (!s) return '';
  const formula = s.match(/^=?\s*HYPERLINK\s*\(\s*(?:"((?:[^"]|"")*)"|'((?:[^']|'')*)')/i);
  if (formula) {
    const raw = formula[1] != null ? formula[1].replace(/""/g, '"') : formula[2].replace(/''/g, "'");
    return raw.trim();
  }
  if (/^https?:\/\//i.test(s)) return s;
  if (/^www\./i.test(s)) return 'https://' + s;
  const embedded = s.match(/https?:\/\/[^\s"'<>]+/i);
  return embedded ? embedded[0] : '';
}
return $input.all().flatMap(({ json }) => {
  const status = String(json.Status || '').trim().toLowerCase();
  if (status === 'accepted' || status === 'rejected') return [];
  const deadlineIso = isoDate(json.Deadline);
  if (!deadlineIso) return [];
  const dayDiff = Math.round((Date.parse(deadlineIso + 'T00:00:00Z') - Date.parse(today + 'T00:00:00Z')) / 86400000);
  const lastSent = isoDate(json['Last Reminder']);
  const eventId = String(json['Event ID'] || '').trim();
  const linkUrlCell = json['Link URL'] != null && String(json['Link URL']).trim() !== ''
    ? String(json['Link URL']).trim()
    : plainLink(json.Link);
  const applyUrl = linkUrlCell;
  const description = [
    'Scholarship: ' + String(json.Programme || '').trim(),
    'Deadline: ' + String(json.Deadline || '').trim(),
    'Status: ' + String(json.Status || 'Not Started').trim(),
    applyUrl ? 'Apply here: ' + applyUrl : 'Open your tracker for the application link.'
  ].join('\n');
  return [{
    json: {
      ...json,
      rawLink: json.Link,
      Link: applyUrl || String(json.Link || '').trim(),
      applyUrl: applyUrl || String(json.Link || '').trim(),
      calendarDescription: description,
      deadlineIso,
      deadlineEndIso: new Date(Date.parse(deadlineIso + 'T00:00:00Z') + 86400000).toISOString().slice(0, 10),
      todayIso: today,
      daysUntilDeadline: dayDiff,
      sendEmail: thresholds.has(dayDiff) && lastSent !== today,
      calendarAction: eventId ? 'update' : 'create',
      calendarEventId: eventId
    }
  }];
});