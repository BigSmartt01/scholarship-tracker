import json
from pathlib import Path

root = Path(__file__).resolve().parent.parent
scripts = root / "scripts"


def js(name: str) -> str:
    return (scripts / name).read_text(encoding="utf-8")


dump = json.loads(Path(r"C:\Users\INNOV8HUB230625\AppData\Local\Temp\st_nodes.json").read_text(encoding="utf-8"))
append = dump["Append to Tracker"]["parameters"]
value = dict(append["columns"]["value"])
value.pop("Priority", None)
append["columns"]["value"] = value

system = (
    "You are a precise scholarship data extractor. Input has already been filtered to Masters-level opportunities. "
    "You receive compact fields from the article Summary and a focused documents excerpt. Fill missing fields using "
    "information explicitly present in this input. Never invent data. You MAY replace truncated, generic, or concatenated "
    "values when the excerpt is clearer (examples: UniversityGuess like \"a Canadian university\", Funding Type that lists "
    "benefits, Eligibility Notes that is only a country list). Treat DegreeLevelGuess as authoritative when present. "
    "Funding Type must be a short label (Full Scholarship, Partial Scholarship, Tuition Waiver, or another concise explicit label). "
    "Put covered costs into Benefits. Benefits must contain concrete costs or support only; do not repeat the Funding Type label there. "
    "Country must come from Host Country when present. Eligibility Notes must be 1-2 sentences covering nationality plus other "
    "explicit requirements, not only the Eligible Countries label. University must be a real institution name, never a generic phrase. "
    "Return valid JSON only, no markdown or explanation. Also return CareerRelevance: a number from 0 to 1 scoring how relevant this "
    "opportunity is to a career in embedded systems, biomedical engineering, energy or power systems, or engineering broadly "
    "(including CS, electrical, mechanical). Score 1.0 for a strong direct match, 0.5 for open-to-all-fields or unclear, 0.0 for a "
    "field with no plausible connection to any of these. Base it only on what is explicitly in the input, never guess from the university name alone."
)

user = (
    "=Already extracted:\n"
    "{{ JSON.stringify({ Programme: $json.Programme, Link: $json.Link, Host: $json.Host, HostCountry: $json.HostCountry, Category: $json.Category, 'Funding Type': $json['Funding Type'], Deadline: $json.Deadline, UniversityGuess: $json.UniversityGuess, DegreeLevelGuess: $json.DegreeLevelGuess, EligibilityNotesRaw: $json['Eligibility Notes Raw'] }) }}\n\n"
    "Short page excerpt:\n{{ $json.pageExcerpt }}\n\n"
    "Documents snippet (if any):\n{{ $json.DocumentsSnippet }}\n\n"
    "Return a single JSON object with exactly these fields: Programme, University, Country, Field, Funding Type, Benefits, Degree Level, Eligibility Notes, Documents Required, Deadline, Status, Date Applied, Referees Contacted, Priority, Link, CareerRelevance.\n"
    "Status, Date Applied, Referees Contacted, Priority must always be null."
)

ops = [
    {"type": "updateNodeParameters", "nodeName": "Parse Summary Fields (Regex)", "parameters": {"jsCode": js("parse_summary.js")}},
    {"type": "updateNodeParameters", "nodeName": "Clean AI Output & Merge", "parameters": {"jsCode": js("live_clean_ai.js")}},
    {"type": "updateNodeParameters", "nodeName": "Normalize Deadline", "parameters": {"jsCode": js("normalize_deadline.js")}},
    {"type": "updateNodeParameters", "nodeName": "Check Eligibility Exclusions", "parameters": {"jsCode": js("eligibility.js")}},
    {
        "type": "updateNodeParameters",
        "nodeName": "Message a model",
        "parameters": {"messages": {"values": [{"role": "system", "content": system}, {"content": user}]}},
    },
    {"type": "updateNodeParameters", "nodeName": "Append to Tracker", "parameters": {"columns": append["columns"]}},
    {
        "type": "addNode",
        "node": {
            "name": "Canonical Page?",
            "type": "n8n-nodes-base.if",
            "typeVersion": 2.4,
            "position": [4048, 720],
            "parameters": {
                "conditions": {
                    "options": {"caseSensitive": True, "leftValue": "", "typeValidation": "loose", "version": 2},
                    "conditions": [
                        {
                            "id": "canonical-url-present",
                            "leftValue": "={{ Boolean($json.canonicalDetailUrl) }}",
                            "rightValue": True,
                            "operator": {"type": "boolean", "operation": "true", "singleValue": True},
                        }
                    ],
                    "combinator": "and",
                },
                "options": {},
            },
        },
    },
    {
        "type": "addNode",
        "node": {
            "name": "Fetch Canonical Page",
            "type": "n8n-nodes-base.httpRequest",
            "typeVersion": 4.5,
            "position": [4048, 560],
            "parameters": {"url": "={{ $json.canonicalDetailUrl }}", "options": {"timeout": 15000}},
        },
    },
    {
        "type": "addNode",
        "node": {
            "name": "Extract Canonical Content",
            "type": "n8n-nodes-base.html",
            "typeVersion": 1.2,
            "position": [4240, 560],
            "parameters": {
                "operation": "extractHtmlContent",
                "extractionValues": {"values": [{"key": "text", "cssSelector": "body"}]},
                "options": {},
            },
        },
    },
    {
        "type": "addNode",
        "node": {
            "name": "Merge Canonical Fields",
            "type": "n8n-nodes-base.code",
            "typeVersion": 2,
            "position": [4432, 560],
            "parameters": {"jsCode": js("merge_canonical.js")},
        },
    },
    {
        "type": "setNodeSettings",
        "nodeName": "Fetch Canonical Page",
        "settings": {
            "retryOnFail": True,
            "maxTries": 2,
            "waitBetweenTries": 1500,
            "alwaysOutputData": True,
            "onError": "continueRegularOutput",
        },
    },
    {"type": "removeConnection", "source": "Parse Summary Fields (Regex)", "target": "Check Eligibility Exclusions"},
    {"type": "addConnection", "source": "Parse Summary Fields (Regex)", "target": "Canonical Page?"},
    {"type": "addConnection", "source": "Canonical Page?", "target": "Fetch Canonical Page", "sourceIndex": 0},
    {"type": "addConnection", "source": "Canonical Page?", "target": "Check Eligibility Exclusions", "sourceIndex": 1},
    {"type": "addConnection", "source": "Fetch Canonical Page", "target": "Extract Canonical Content"},
    {"type": "addConnection", "source": "Extract Canonical Content", "target": "Merge Canonical Fields"},
    {"type": "addConnection", "source": "Merge Canonical Fields", "target": "Check Eligibility Exclusions"},
]

payload = {
    "tool_name": "n8n-docker__update_workflow",
    "tool_input": {
        "workflowId": "WSy4c0P5V8oubbuk",
        "versionName": "Follow scholarsregion pages; restore field extraction",
        "versionDescription": "Fix empty University/Country/Benefits by following the new-site canonical URL, repairing Host Country regex, stopping Priority overwrites of sheet formulas, and normalizing month-name deadlines without timezone shift.",
        "operations": ops,
    },
}

out = Path(r"C:\Users\INNOV8HUB230625\AppData\Local\Temp\st_update.json")
out.write_text(json.dumps(payload), encoding="utf-8")
print("ops", len(ops), "bytes", out.stat().st_size)
