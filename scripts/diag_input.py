import json

with open(r'C:\Users\INNOV8HUB230625\.claude\projects\C--Users-INNOV8HUB230625-Documents-Projects-n8n-Automation-Scholarship-Tracker\b0f37403-18d9-488d-bc0c-c8db722f80c2\tool-results\mcp-n8n-get_workflow_execution-1795008941723-mwp0eg.txt', encoding='utf-8-sig') as f:
    run = json.loads(f.read())['data']['resultData']['runData']

for name in ['Extract Detail Content', 'Parse Summary Fields (Regex)', 'Check Eligibility Exclusions']:
    print('=' * 20, name, '=' * 20)
    items = run.get(name)
    if not items:
        print('DID NOT RUN')
        continue
    print('runs:', len(items))
    r = items[0]
    for out in r['data']['main']:
        for item in (out or [])[:1]:
            j = item.get('json', {}) if isinstance(item, dict) else {}
            for k, v in j.items():
                s = str(v)
                print(f'  [{k}] len={len(s)}')
                print(f'    {s[:500]!r}')
