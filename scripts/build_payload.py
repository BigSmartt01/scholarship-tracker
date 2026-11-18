import json

# Assemble the exact new parameter objects for the live update.
with open('scripts/new_clean_ai.js', encoding='utf-8') as f:
    clean_ai_code = f.read()
with open('scripts/normalize_deadline.js', encoding='utf-8') as f:
    normalize_code = f.read()

# Message a model: live text + CareerRelevance additions (spec verbatim)
system_add = " Also return CareerRelevance: a number from 0 to 1 scoring how relevant this opportunity is to a career in embedded systems, biomedical engineering, energy or power systems, or engineering broadly (including CS, electrical, mechanical). Score 1.0 for a strong direct match, 0.5 for open-to-all-fields or unclear, 0.0 for a field with no plausible connection to any of these. Base it only on what's explicitly in the input, never guess from the university name alone."

live_system = "You are a precise scholarship data extractor. Input has already been filtered to Masters-level opportunities. You receive compact fields from the article Summary and a focused documents excerpt. Fill only missing fields using information explicitly present in this input. Never invent data. Keep all existing non-null values unchanged. Treat DegreeLevelGuess as authoritative when present. Funding Type must be a short label (Full Scholarship, Partial Scholarship, Tuition Waiver, or another concise explicit label). Put covered costs into Benefits. Benefits must contain concrete costs or support only; do not repeat the Funding Type label there. Return valid JSON only, no markdown or explanation."
live_user = "=Already extracted:\n{{ JSON.stringify({ Programme: $json.Programme, Link: $json.Link, Host: $json.Host, Category: $json.Category, 'Funding Type': $json['Funding Type'], Deadline: $json.Deadline, UniversityGuess: $json.UniversityGuess, DegreeLevelGuess: $json.DegreeLevelGuess }) }}\n\nShort page excerpt:\n{{ $json.pageExcerpt }}\n\nDocuments snippet (if any):\n{{ $json.DocumentsSnippet }}\n\nReturn a single JSON object with exactly these fields: Programme, University, Country, Field, Funding Type, Benefits, Degree Level, Eligibility Notes, Documents Required, Deadline, Status, Date Applied, Referees Contacted, Priority, Link.\nStatus, Date Applied, Referees Contacted, Priority must always be null."

new_system = live_system + system_add
new_user = live_user.replace(
    "Programme, University, Country, Field, Funding Type, Benefits, Degree Level, Eligibility Notes, Documents Required, Deadline, Status, Date Applied, Referees Contacted, Priority, Link.",
    "Programme, University, Country, Field, Funding Type, Benefits, Degree Level, Eligibility Notes, Documents Required, Deadline, Status, Date Applied, Referees Contacted, Priority, Link, CareerRelevance.")

payload = {
    "clean_ai_tail_check": clean_ai_code[-200:],
    "normalize_head_check": normalize_code[:120],
    "new_system_tail": new_system[-200:],
    "new_user_tail": new_user[-250:],
}
print(json.dumps(payload, indent=1)[:1500])
print('lengths:', len(clean_ai_code), len(normalize_code), len(new_system), len(new_user))

with open('scripts/push_payload.json', 'w', encoding='utf-8') as f:
    json.dump({"clean_ai_code": clean_ai_code, "normalize_code": normalize_code,
               "new_system": new_system, "new_user": new_user}, f)
print('payload written')
