import json

with open(r'C:\Users\INNOV8HUB230625\.claude\projects\C--Users-INNOV8HUB230625-Documents-Projects-n8n-Automation-Scholarship-Tracker\b0f37403-18d9-488d-bc0c-c8db722f80c2\tool-results\mcp-n8n-get_workflow_execution-1795008941723-mwp0eg.txt', encoding='utf-8-sig') as f:
    run = json.loads(f.read())['data']['resultData']['runData']

clean = run['Clean AI Output & Merge']
print('Clean runs:', len(clean))
# Full field dump of first 3 runs
for i, r in enumerate(clean[:3]):
    for out in r['data']['main']:
        for item in (out or []):
            j = item.get('json', {}) if isinstance(item, dict) else {}
            print(f'===== run{i} FULL:')
            for k, v in j.items():
                s = str(v)
                print(f'  {k} = {s[:100]!r}')
