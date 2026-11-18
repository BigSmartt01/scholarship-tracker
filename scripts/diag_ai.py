import json, re

with open(r'C:\Users\INNOV8HUB230625\.claude\projects\C--Users-INNOV8HUB230625-Documents-Projects-n8n-Automation-Scholarship-Tracker\b0f37403-18d9-488d-bc0c-c8db722f80c2\tool-results\mcp-n8n-get_workflow_execution-1795008941723-mwp0eg.txt', encoding='utf-8-sig') as f:
    run = json.loads(f.read())['data']['resultData']['runData']

msg = run['Message a model']
print('Message runs:', len(msg))
pat = re.compile(r'CareerRelevance.{0,5}:\s*([^,}\]\s]+)')
for i, r in enumerate(msg[:10]):
    for out in r['data']['main']:
        for item in (out or []):
            j = item.get('json', {}) if isinstance(item, dict) else {}
            content = j.get('content', j)
            text = ''
            if isinstance(content, list):
                for b in content:
                    if isinstance(b, dict) and b.get('type') == 'text':
                        text += b.get('text', '')
            elif isinstance(content, str):
                text = content
            else:
                text = json.dumps(content)[:300]
            m = pat.search(text)
            print(' run', i, 'CareerRelevance=', m.group(1) if m else 'ABSENT', '| len=', len(text))
            if i == 0:
                print('  head:', text[:300].replace('\n', ' '))
