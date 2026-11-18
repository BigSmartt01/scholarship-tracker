const inputItems = $input.all();
const seen = new Set();
const results = [];
const counts = { inputItems: inputItems.length, pairs: 0, noTitleOrLink: 0, undergraduate: 0, phdOnly: 0, listicle: 0, invalidUrl: 0, wrongHost: 0, blockedPath: 0, noFundingTerm: 0, storyOrNoise: 0, duplicate: 0, accepted: 0 };
const BLOCKED_PATHS = ['/category/', '/tag/', '/author/', '/page/', '/wp-content/', '/about-us', '/contact-us', '/advertise', '/find-scholarships', '/scholarship-region-whatsapp-groups'];
const OPPORTUNITY_TITLE = /\b(?:scholarships?|fellowships?|bursar(?:y|ies)|studentships?|grants?|financial aid|tuition (?:waiver|discount|funding)|assistantships?)\b/i;
const UNDERGRADUATE_TITLE = /\bundergraduates?\b|\bbachelor(?:'s|s)?\b|\bBSc\b|\bBA\b|\bLLB\b/i;
const LISTICLE_TITLE = /^\s*top\s+\d+/i;
const PHD_ONLY_TITLE = /\b(?:phd|doctoral|doctorate)\b/i;
const MASTERS_IN_TITLE = /\bmasters?\b|\bmaster['\u2019]?s\b|\b(?:msc|mba|mphil|mres|llm|mph|med|meng)\b/i;
const STORY_OR_NOISE = [/^\s*meet\b/i, /^\s*young\s+(?:lady|man|scholar)\b.*\b(?:won|wins|earned|secured|graduated)\b/i, /^\s*how\b.*\b(?:graduated|earned|secured|outperformed)\b/i, /\b(?:overall best student|best student|CGPA|GPA|graduated as|secured \d+ PhD offers)\b/i, /\b(?:google free gemini|free gemini|gemini pro|free google)\b/i];
function recordsFrom(item) {
  let data = item && item.json !== undefined ? item.json : item;
  if (typeof data === 'string') { try { data = JSON.parse(data); } catch { return []; } }
  if (Array.isArray(data)) return data.flatMap((x) => recordsFrom({json:x}));
  if (!data || typeof data !== 'object') return [];
  const titles = data.title ?? data.titles ?? data.Title;
  const links = data.link ?? data.links ?? data.Link;
  if (Array.isArray(titles) && Array.isArray(links)) return Array.from({length: Math.min(titles.length, links.length)}, (_, i) => ({title: titles[i], link: links[i]}));
  if (typeof titles === 'string' && typeof links === 'string') return [{title: titles, link: links}];
  for (const key of ['data','body','items','results','value']) if (data[key] !== undefined) { const nested = recordsFrom({json:data[key]}); if (nested.length) return nested; }
  return [];
}
function canonicalKey(value) { return String(value).trim().toLowerCase().replace(/[?#].*$/, '').replace(/\/+$/, ''); }
for (const item of inputItems) {
  for (const record of recordsFrom(item)) {
    counts.pairs++;
    const title = String(record.title ?? '').replace(/\s+/g,' ').trim();
    let link = String(record.link ?? '').trim();
    if (!title || !link) { counts.noTitleOrLink++; continue; }
    if (UNDERGRADUATE_TITLE.test(title)) { counts.undergraduate++; continue; }
    if (PHD_ONLY_TITLE.test(title) && !MASTERS_IN_TITLE.test(title)) { counts.phdOnly++; continue; }
    if (LISTICLE_TITLE.test(title) || /\b(?:list of|roundup|complete list)\b/i.test(title)) { counts.listicle++; continue; }
    if (link.startsWith('/')) link = 'https://www.scholarshipregion.com' + link;
    const urlMatch = link.match(/^https?:\/\/([^/?#]+)(\/[^?#]*)?(?:[?#].*)?$/i);
    if (!urlMatch) { counts.invalidUrl++; continue; }
    const hostname = urlMatch[1].toLowerCase().replace(/:\d+$/, '');
    const pathname = urlMatch[2] || '/';
    if (hostname !== 'scholarshipregion.com' && hostname !== 'www.scholarshipregion.com') { counts.wrongHost++; continue; }
    link = link.replace(/^http:/i, 'https:');
    if (BLOCKED_PATHS.some((path) => pathname.toLowerCase().includes(path))) { counts.blockedPath++; continue; }
    if (!OPPORTUNITY_TITLE.test(title)) { counts.noFundingTerm++; continue; }
    if (STORY_OR_NOISE.some((pattern) => pattern.test(title))) { counts.storyOrNoise++; continue; }
    const key = canonicalKey(link);
    if (seen.has(key)) { counts.duplicate++; continue; }
    seen.add(key); counts.accepted++;
    results.push({json:{Programme:title, Link:link, SourceStudyLevel:'Masters', Status:null}});
  }
}
if (results.length === 0) throw new Error(`Build & Validate Link List found no candidates. Input shape/counts: ${JSON.stringify(counts)}. Check Extract Titles & Links field names and the Masters/title filters.`);
return results;