import json, re

with open(r'C:\Users\INNOV8HUB230625\.claude\projects\C--Users-INNOV8HUB230625-Documents-Projects-n8n-Automation-Scholarship-Tracker\b0f37403-18d9-488d-bc0c-c8db722f80c2\tool-results\mcp-n8n-get_workflow_execution-1795008941723-mwp0eg.txt', encoding='utf-8-sig') as f:
    run = json.loads(f.read())['data']['resultData']['runData']

msg = run['Message a model']
pat = re.compile(r'"CareerRelevance"\s*:\s*([^,}\]]+)')
print('total Message runs:', len(msg))
hits = 0
for i, r in enumerate(msg):
    for out in r['data']['main']:
        for item in (out or []):
            j = item.get('json', {}) if isinstance(item, dict) else {}
            content = j.get('content', [])
            full = ' '.join(
                (b.get('text', '') or '') for b in content
                if isinstance(b, dict) and b.get('type') == 'text')
            m = pat.search(full)
            # also show what text blocks exist
            types = [b.get('type') for b in content if isinstance(b, dict)]
            if m:
                hits += 1
                if hits <= 5:
                    print(f' run{i}: CareerRelevance={m.group(1)} types={types}')
            elif i < 3:
                print(f' run{i}: ABSENT types={types} textlen={len(full)}')
                # print last 400 chars of text (answer usually at end)
                print('   tail:', full[-400:].replace('\n', ' '))
print('runs with CareerRelevance:', hits, '/', len(msg))
