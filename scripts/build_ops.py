import json

with open('scripts/push_payload.json', encoding='utf-8') as f:
    p = json.load(f)

DOC_ID = "1kcvjyGnvpDDgvnTSDPb8uyd_cW8vm5J1JH6fyxjiRqA"
SHEET = {"__rl": True, "value": "gid=0", "mode": "list",
         "cachedResultName": "Sheet1",
         "cachedResultUrl": "https://docs.google.com/spreadsheets/d/" + DOC_ID + "/edit#gid=0"}

ops = [
    # Phase 2: new Normalize Deadline node between the three feeders and Append
    {"type": "addNode", "node": {
        "name": "Normalize Deadline",
        "type": "n8n-nodes-base.code",
        "typeVersion": 2,
        "position": [4992, 800],
        "parameters": {"jsCode": p["normalize_code"]}}},
    {"type": "removeConnection", "source": "Clean AI Output & Merge", "target": "Append to Tracker"},
    {"type": "removeConnection", "source": "Mark Unreachable", "target": "Append to Tracker"},
    {"type": "removeConnection", "source": "Mark Not Eligible", "target": "Append to Tracker"},
    {"type": "addConnection", "source": "Clean AI Output & Merge", "target": "Normalize Deadline"},
    {"type": "addConnection", "source": "Mark Unreachable", "target": "Normalize Deadline"},
    {"type": "addConnection", "source": "Mark Not Eligible", "target": "Normalize Deadline"},
    {"type": "addConnection", "source": "Normalize Deadline", "target": "Append to Tracker"},
    # Phase 3: Message a model prompt (message values replacement, keep modelId+options)
    {"type": "updateNodeParameters", "nodeName": "Message a model", "parameters": {
        "modelId": {"__rl": True, "value": "claude-haiku-4.5", "mode": "id"},
        "messages": {"values": [
            {"content": p["new_system"], "role": "assistant"},
            {"content": p["new_user"]}]},
        "options": {}}},
    # Phase 3: Clean AI Output & Merge parse (full jsCode replacement)
    {"type": "updateNodeParameters", "nodeName": "Clean AI Output & Merge",
     "parameters": {"jsCode": p["clean_ai_code"]}},
    # Phase 3: Append to Tracker Relevance mapping (full parameters incl. sheet config)
    {"type": "updateNodeParameters", "nodeName": "Append to Tracker", "parameters": {
        "operation": "append",
        "documentId": {"__rl": True, "value": DOC_ID, "mode": "id"},
        "sheetName": SHEET,
        "columns": {
            "mappingMode": "defineBelow",
            "value": {
                "Programme": "={{ $json.Programme }}",
                "University": "={{ $json.University }}",
                "Country": "={{ $json.Country }}",
                "Field": "={{ $json.Field }}",
                "Funding Type": "={{ $json[\"Funding Type\"] }}",
                "Benefits": "={{ $json.Benefits }}",
                "Degree Level": "={{ $json['Degree Level']}}",
                "Documents Required": "={{ $json[\"Documents Required\"] }}",
                "Eligibility Notes": "={{ $json[\"Eligibility Notes\"] }}",
                "Deadline": "={{ $json.Deadline }}",
                "Status": "={{ ['Not Started', 'Researching', 'Documents in Progress', 'Submitted', 'Interview Stage', 'Accepted', 'Rejected'].includes($json.Status) ? $json.Status : 'Not Started' }}",
                "Date Applied": "={{ $json[\"Date Applied\"] }}",
                "Referees Contacted": "={{ $json[\"Referees Contacted\"] }}",
                "Priority": "={{ ['High', 'Medium', 'Low'].includes($json.Priority) ? $json.Priority : '' }}",
                "Link": "={{ $json.Link }}",
                "Link URL": "={{ $json[\"Link URL\"] }}",
                "Relevance": "={{ $json.Relevance }}"},
            "matchingColumns": [],
            "schema": [
                {"id": "Programme", "displayName": "Programme", "required": False, "defaultMatch": False, "display": True, "type": "string", "canBeUsedToMatch": True},
                {"id": "University", "displayName": "University", "required": False, "defaultMatch": False, "display": True, "type": "string", "canBeUsedToMatch": True},
                {"id": "Country", "displayName": "Country", "required": False, "defaultMatch": False, "display": True, "type": "string", "canBeUsedToMatch": True},
                {"id": "Field", "displayName": "Field", "required": False, "defaultMatch": False, "display": True, "type": "string", "canBeUsedToMatch": True},
                {"id": "Funding Type", "displayName": "Funding Type", "required": False, "defaultMatch": False, "display": True, "type": "string", "canBeUsedToMatch": True},
                {"id": "Benefits", "displayName": "Benefits", "required": False, "defaultMatch": False, "display": True, "type": "string", "canBeUsedToMatch": True},
                {"id": "Degree Level", "displayName": "Degree Level", "required": False, "defaultMatch": False, "display": True, "type": "string", "canBeUsedToMatch": True},
                {"id": "Eligibility Notes", "displayName": "Eligibility Notes", "required": False, "defaultMatch": False, "display": True, "type": "string", "canBeUsedToMatch": True},
                {"id": "Documents Required", "displayName": "Documents Required", "required": False, "defaultMatch": False, "display": True, "type": "string", "canBeUsedToMatch": True},
                {"id": "Deadline", "displayName": "Deadline", "required": False, "defaultMatch": False, "display": True, "type": "string", "canBeUsedToMatch": True},
                {"id": "Status", "displayName": "Status", "required": False, "defaultMatch": False, "display": True, "type": "string", "canBeUsedToMatch": True},
                {"id": "Date Applied", "displayName": "Date Applied", "required": False, "defaultMatch": False, "display": True, "type": "string", "canBeUsedToMatch": True},
                {"id": "Referees Contacted", "displayName": "Referees Contacted", "required": False, "defaultMatch": False, "display": True, "type": "string", "canBeUsedToMatch": True},
                {"id": "Priority", "displayName": "Priority", "required": False, "defaultMatch": False, "display": True, "type": "string", "canBeUsedToMatch": True},
                {"id": "Link", "displayName": "Link", "required": False, "defaultMatch": False, "display": True, "type": "string", "canBeUsedToMatch": True},
                {"id": "Link URL", "displayName": "Link URL", "required": False, "defaultMatch": False, "display": True, "type": "string", "canBeUsedToMatch": False},
                {"id": "Relevance", "displayName": "Relevance", "required": False, "defaultMatch": False, "display": True, "type": "string", "canBeUsedToMatch": False}]},
        "options": {}}},
]

with open('scripts/push_ops.json', 'w', encoding='utf-8') as f:
    json.dump(ops, f)
print('ops:', len(ops))
for o in ops:
    print(' -', o['type'], o.get('nodeName') or (o.get('node') or {}).get('name') or (o.get('source') + ' -> ' + o.get('target')))
