import json
from pathlib import Path

root = Path(__file__).resolve().parent.parent
scripts = root / "scripts"
shared = (scripts / "article_parse.js").read_text(encoding="utf-8")

def pack(name: str) -> str:
    return shared + "\n\n" + (scripts / name).read_text(encoding="utf-8")

system = (
    "You are a precise scholarship data extractor. Input has already been filtered to Masters-level opportunities. "
    "You receive compact fields and a short clipped excerpt. Fill missing fields using information explicitly present. Never invent data. "
    "Never copy page chrome (WhatsApp alerts, application tracker, related posts, 250-country lists). "
    "Eligibility Notes must be at most two short sentences. Documents Required must be a short list (CV, cover letter, transcripts). "
    "University must be a real institution name. Country is the host country, not the applicant nationality list. "
    "Funding Type is a short label. Put costs in Benefits. "
    "CareerRelevance is required and must never be omitted: a number from 0 to 1 for embedded systems, biomedical engineering, energy or power systems, or engineering broadly (including CS, electrical, mechanical). "
    "Score 1.0 strong match, 0.5 open-to-all-fields or unclear, 0.0 no plausible connection. Return valid JSON only."
)

user = (
    "=Already extracted:\n"
    "{{ JSON.stringify({ Programme: $json.Programme, Link: $json.Link, Host: $json.Host, HostCountry: $json.HostCountry, Category: $json.Category, 'Funding Type': $json['Funding Type'], Deadline: $json.Deadline, UniversityGuess: $json.UniversityGuess, DegreeLevelGuess: $json.DegreeLevelGuess, EligibilityNotesRaw: $json['Eligibility Notes Raw'], FieldGuess: $json.FieldGuess, DocumentsSnippet: $json.DocumentsSnippet }) }}\n\n"
    "Short page excerpt:\n{{ $json.pageExcerpt }}\n\n"
    "Return a single JSON object with exactly these fields: CareerRelevance, Programme, University, Country, Field, Funding Type, Benefits, Degree Level, Eligibility Notes, Documents Required, Deadline, Status, Date Applied, Referees Contacted, Priority, Link.\n"
    "CareerRelevance must be a number. Status, Date Applied, Referees Contacted, Priority must always be null."
)

sheet_id = "1kcvjyGnvpDDgvnTSDPb8uyd_cW8vm5J1JH6fyxjiRqA"
sheet_tab = {
    "__rl": True,
    "mode": "list",
    "value": "gid=0",
    "cachedResultName": "Sheet1",
}
doc = {"__rl": True, "mode": "id", "value": sheet_id}

ops = {
    "workflowId": "WSy4c0P5V8oubbuk",
    "versionName": "Scrape fix v2: benefits, drop listicles, clear spill",
    "versionDescription": "Push latest clip/sanitize parse, drop Top-N listicles and PhD-only titles, fill benefits from the BENEFITS section, and clear N3:S500 so Priority and Days Left formulas can spill.",
    "operations": [
        {"type": "updateNodeParameters", "nodeName": "Parse Summary Fields (Regex)", "parameters": {"jsCode": pack("parse_summary.js")}},
        {"type": "updateNodeParameters", "nodeName": "Merge Canonical Fields", "parameters": {"jsCode": pack("merge_canonical.js")}},
        {"type": "updateNodeParameters", "nodeName": "Clean AI Output & Merge", "parameters": {"jsCode": pack("live_clean_ai.js")}},
        {"type": "updateNodeParameters", "nodeName": "Normalize Deadline", "parameters": {"jsCode": pack("normalize_deadline.js")}},
        {"type": "updateNodeParameters", "nodeName": "Check Eligibility Exclusions", "parameters": {"jsCode": (scripts / "eligibility.js").read_text(encoding="utf-8")}},
        {"type": "updateNodeParameters", "nodeName": "Build & Validate Link List", "parameters": {"jsCode": (scripts / "build_validate_live.js").read_text(encoding="utf-8")}},
        {
            "type": "updateNodeParameters",
            "nodeName": "Message a model",
            "parameters": {"messages": {"values": [{"role": "system", "content": system}, {"content": user}]}},
        },
        {
            "type": "setNodeSettings",
            "nodeName": "Fetch Detail Page",
            "settings": {"retryOnFail": True, "maxTries": 3, "waitBetweenTries": 2000},
        },
        {
            "type": "setNodeParameter",
            "nodeName": "Fetch Detail Page",
            "path": "/options/timeout",
            "value": 25000,
        },
        {
            "type": "addNode",
            "node": {
                "name": "Clear Spill Blockers",
                "type": "n8n-nodes-base.googleSheets",
                "typeVersion": 4.5,
                "position": [336, 560],
                "parameters": {
                    "resource": "sheet",
                    "operation": "clear",
                    "documentId": doc,
                    "sheetName": sheet_tab,
                    "clear": "specificRange",
                    "range": "N3:S500",
                },
                "credentials": {
                    "googleSheetsOAuth2Api": {"id": "Ia6UgjmsVTnLUQCP", "name": "Google Sheets account"}
                },
            },
        },
        {"type": "removeConnection", "source": "Clear Relevance T", "target": "Fetch Listing Page"},
        {"type": "addConnection", "source": "Clear Relevance T", "target": "Clear Spill Blockers"},
        {"type": "addConnection", "source": "Clear Spill Blockers", "target": "Fetch Listing Page"},
    ],
}

out = scripts / "scrape_fix_ops.json"
out.write_text(json.dumps(ops, ensure_ascii=False), encoding="utf-8")
mcp = {
    "tool_name": "n8n-docker__update_workflow",
    "tool_input": ops,
}
mcp_path = scripts / "scrape_fix_mcp.json"
mcp_path.write_text(json.dumps(mcp, ensure_ascii=False), encoding="utf-8")
print("wrote", out, "bytes", out.stat().st_size)
print("wrote", mcp_path, "bytes", mcp_path.stat().st_size)
