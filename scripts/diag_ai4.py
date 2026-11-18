import json

with open(r'C:\Users\INNOV8HUB230625\.claude\projects\C--Users-INNOV8HUB230625-Documents-Projects-n8n-Automation-Scholarship-Tracker\b0f37403-18d9-488d-bc0c-c8db722f80c2\tool-results\mcp-n8n-get_workflow_execution-1795008941723-mwp0eg.txt', encoding='utf-8-sig') as f:
    run = json.loads(f.read())['data']['resultData']['runData']

msg = run['Message a model']
for i, r in enumerate(msg):
    for out in r['data']['main']:
        for item in (out or []):
            j = item.get('json', {}) if isinstance(item, dict) else {}
            content = j.get('content', [])
            texts = [(b.get('type'), (b.get('text', '') or '')[:120].replace('\n', ' '))
                     for b in content if isinstance(b, dict)]
            print(f'run{i}:', texts)
            if i >= 4:
                raise SystemExit
