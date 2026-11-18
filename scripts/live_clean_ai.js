const item = $input.first().json;

let prev = {};
try {
  prev = $('Still Eligible?').item.json || {};
} catch (e) {
  try {
    prev = $('Loop Over Items1').item.json || {};
  } catch (e2) {
    prev = {};
  }
}

function extractText(src) {
  const blocks = src.content || src.output?.[0]?.content || src.message?.content || [];
  if (Array.isArray(blocks)) {
    const textBlock =
      blocks.find((b) => b && b.type === 'text' && b.text) ||
      blocks.find((b) => b && typeof b.text === 'string');
    if (textBlock?.text) return textBlock.text;
  }
  if (typeof src.content === 'string') return src.content;
  return src.text || src.response || src.output || '';
}

const rawText = extractText(item);
const cleaned = String(rawText)
  .trim()
  .replace(/^```(?:json)?\s*/i, '')
  .replace(/```\s*$/i, '')
  .trim();

let parsed;
try {
  parsed = JSON.parse(cleaned);
} catch (e) {
  return [{ json: sanitizeRow(prev) }];
}

if (Array.isArray(parsed)) parsed = parsed[0] || {};

const merged = {
  ...prev,
  ...parsed,
  Programme: parsed.Programme || prev.Programme,
  University: parsed.University || prev.UniversityGuess,
  Country: parsed.Country || prev.HostCountry || prev.Host,
  Field: parsed.Field || prev.FieldGuess,
  'Funding Type': parsed['Funding Type'] || prev['Funding Type'],
  Benefits: parsed.Benefits || prev.BenefitsGuess || prev['Funding Type'],
  'Degree Level': parsed['Degree Level'] || prev.DegreeLevelGuess,
  'Eligibility Notes': parsed['Eligibility Notes'] || prev['Eligibility Notes Raw'],
  'Documents Required': parsed['Documents Required'] || prev.DocumentsSnippet,
  Deadline: parsed.Deadline || prev.Deadline,
  Link: parsed.Link || prev.Link,
  CareerRelevance: parsed.CareerRelevance
};

return [{ json: sanitizeRow(merged) }];
