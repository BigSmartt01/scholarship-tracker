const base = $('Parse Summary Fields (Regex)').item.json || {};
const text = $json.text;
if (!text || $json.error) return [{ json: base }];

function tidyStar(value) {
  if (value == null) return null;
  const s = String(value)
    .replace(/\u00a0/g, ' ')
    .replace(/\s*\[[^\]]*\]/g, ' ')
    .replace(/\s*\*+\s*/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return s || null;
}

function parseArticle(fullRaw, listing) {
  const programmeLink = {
    Programme: listing.Programme || null,
    Link: listing.Link || null,
    SourceStudyLevel: listing.SourceStudyLevel || null
  };

  let raw = String(fullRaw || '').replace(/\s+/g, ' ').trim();
  const startMatch = raw.search(/\bSUMMARY\b/i);
  const endMatch = raw.search(/SCHOLARSHIP REMINDER|MORE SCHOLARSHIPS ABROAD|MORE OPPORTUNITIES|FOLLOW US\b|JOIN ANY OF THESE WHATSAPP/i);
  if (startMatch >= 0) {
    raw = raw.slice(startMatch);
    const articleEnd = endMatch > startMatch ? endMatch - startMatch : raw.length;
    raw = raw.slice(0, articleEnd);
  }
  raw = raw.slice(0, 8000);

  const labels = ['Host Country', 'Host', 'Study Abroad', 'Category', 'Eligible Countries', 'Reward', 'Deadline', 'Scholarship Alerts'];
  function grab(label) {
    const stop = labels.filter((item) => item !== label).map((item) => item.replace(/ /g, '\\s+')).join('|');
    const re = new RegExp(label.replace(/ /g, '\\s+') + '\\s*:?\\s*(.*?)(?=\\s(?:' + stop + ')\\s*:|$)', 'i');
    const match = raw.match(re);
    return match ? tidyStar(match[1]) : null;
  }

  const HostCountry = grab('Host Country') || listing.HostCountry || null;
  const Host = grab('Host');
  const Category = grab('Category') || listing.Category || null;
  const EligibleCountries = grab('Eligible Countries');
  const Reward = grab('Reward') || listing['Funding Type'] || null;
  const Deadline = grab('Deadline') || listing.Deadline || null;

  let universityGuess = listing.UniversityGuess || null;
  const uniDirect = raw.match(/\b([A-Z][A-Za-z.'-]+(?:\s+(?:of|and|the|in|for|[A-Z][A-Za-z.'-]+)){0,6}\s+(?:University|Institute|College|School))\b/);
  if (uniDirect) {
    const guess = uniDirect[1].trim();
    if (!/^(a|an|the|uk|to)\s/i.test(guess) && !/recognized university/i.test(guess) && guess.length < 80) universityGuess = guess;
  }

  const degreeSource = `${programmeLink.Programme || ''} ${Category || ''} ${raw}`;
  const degreeMatch = degreeSource.match(/\b(Undergraduates?|Bachelor(?:'s|s)?|BSc|BA|LLB|Masters?|Postgraduate|PhD|Doctoral)\b/i);
  const documentsMatch = raw.match(/(?:Required Documents|Documents Required|Application Documents)\s*:?\s*([\s\S]{0,900}?)(?=\s+(?:Eligibility|Application Deadline|How to Apply|Scholarship Benefits|Benefits|Reward|Deadline|Scholarship Overview)\s*:|$)/i);
  const requirements = raw.match(/(?:SCHOLARSHIP REQUIREMENTS|ELIGIBILITY REQUIREMENTS|To (?:apply|be considered)[^.!]{0,240})/i);
  const eligibilityRaw = [EligibleCountries, requirements ? tidyStar(requirements[0]).slice(0, 240) : null]
    .filter(Boolean)
    .join(' | ') || listing['Eligibility Notes Raw'] || null;

  return {
    ...listing,
    ...programmeLink,
    Host: Host || HostCountry || listing.Host,
    HostCountry,
    Category,
    'Funding Type': Reward,
    Deadline,
    'Eligibility Notes Raw': eligibilityRaw || listing['Eligibility Notes Raw'] || null,
    UniversityGuess: universityGuess,
    DegreeLevelGuess: degreeMatch ? degreeMatch[1] : listing.DegreeLevelGuess || programmeLink.SourceStudyLevel || null,
    DocumentsSnippet: documentsMatch ? documentsMatch[0].slice(0, 600) : listing.DocumentsSnippet || null,
    pageExcerpt: raw.slice(0, 2500) || listing.pageExcerpt
  };
}

return [{ json: parseArticle(text, base) }];
