const EXCLUDED_PATTERNS = [
  /south african?\s*(citizens?|residents?|nationals?)\s*only/i,
  /kenyan?\s*(citizens?|residents?|nationals?)\s*only/i,
  /ghanaian?\s*(citizens?|residents?|nationals?)\s*only/i,
  /open only to\s+(south africans?|kenyans?|ghanaians?)/i,
  /must be a (south african|kenyan|ghanaian)\s*(citizen|national|resident)/i
];

const item = $input.first().json;
const checkText = `${item['Eligibility Notes Raw'] || ''} ${item.pageExcerpt || ''}`;
const isExcluded = EXCLUDED_PATTERNS.some((pattern) => pattern.test(checkText));
const mentionsNigeriaOrAll = /nigeria|all countries|all nationalities/i.test(checkText);

const programme = String(item.Programme || '');
const isListicle = /^\s*top\s+\d+/i.test(programme)
  || /\b(?:list of|roundup|complete list)\b/i.test(programme);
const titleHasMasters = /\bmasters?\b|\bmaster['\u2019]?s\b|\b(?:msc|mba|mphil|mres|llm|mph|med|meng)\b/i.test(programme);
const titlePhdOnly = /\b(?:phd|doctoral|doctorate)\b/i.test(programme) && !titleHasMasters;

const categoryText = `${item.Category || ''} ${item.Programme || ''} ${item.DegreeLevelGuess || ''}`;
const excerptHead = String(item.pageExcerpt || '').slice(0, 500);
const hasMastersLevel = /\bmasters?\b|\bmaster['\u2019]?s\b|\b(?:MA|MSc|MBA|MPhil|MRes|LLM|MPH|MEd|MASt|MSci|MEng)\b/i.test(`${categoryText} ${excerptHead}`);
const undergradOnly = /\bundergraduates?\b|\bbachelor(?:'s|s)?\b/i.test(categoryText) && !hasMastersLevel;
const phdOnly = titlePhdOnly || (/\bphd\b|\bdoctoral\b/i.test(categoryText) && !hasMastersLevel);
const mastersEligible = hasMastersLevel && !undergradOnly && !phdOnly && !isListicle;

return [{
  json: {
    ...item,
    mastersEligible,
    eligible: !(isExcluded && !mentionsNigeriaOrAll)
  }
}];
