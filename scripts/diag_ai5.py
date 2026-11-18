import json

with open(r'C:\Users\INNOV8HUB230625\.claude\projects\C--Users-INNOV8HUB230625-Documents-Projects-n8n-Automation-Scholarship-Tracker\b0f37403-18d9-488d-bc0c-c8db722f80c2\tool-results\mcp-n8n-get_workflow_execution-1795008941723-mwp0eg.txt', encoding='utf-8-sig') as f:
    run = json.loads(f.read())['data']['resultData']['runData']

r0 = run['Message a model'][0]
for out in r0['data']['main']:
    for item in (out or []):
        j = item.get('json', {})
        c = j.get('content', [])
        print('num blocks:', len(c))
        for b in c:
            print(' block type:', b.get('type'))
            for k, v in b.items():
                if k in ('type', 'thinking'):
                    continue
                s = str(v)
                print(f'   key={k} len={len(s)} head={s[:200]!r}')
        break
    break
