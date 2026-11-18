import json

with open(r'C:\Users\INNOV8HUB230625\.claude\projects\C--Users-INNOV8HUB230625-Documents-Projects-n8n-Automation-Scholarship-Tracker\b0f37403-18d9-488d-bc0c-c8db722f80c2\tool-results\mcp-n8n-get_workflow_execution-1795008941723-mwp0eg.txt', encoding='utf-8-sig') as f:
    run = json.loads(f.read())['data']['resultData']['runData']

# 1. Census: all 29 Normalize deadlines
norm = run['Normalize Deadline']
iso, raw, empty = 0, [], 0
for r in norm:
    for out in r['data']['main']:
        for item in (out or []):
            j = item.get('json', {}) if isinstance(item, dict) else {}
            dl = j.get('Deadline')
            if not dl:
                empty += 1
            elif isinstance(dl, str) and len(dl) == 10 and dl[4] == '-' and dl[7] == '-':
                iso += 1
            else:
                raw.append(dl)
print('Normalize census: ISO=', iso, 'empty=', empty, 'raw=', raw)

# 2. run13: the one good parse
msg = run['Message a model']
clean = run['Clean AI Output & Merge']
for i, r in enumerate(msg):
    for out in r['data']['main']:
        for item in (out or []):
            j = item.get('json', {}) if isinstance(item, dict) else {}
            content = j.get('content', [])
            texts = [b.get('text', '') for b in content if isinstance(b, dict) and b.get('type') == 'text']
            full = ' '.join(texts)
            if 'CareerRelevance' in full:
                print(f'--- Message run{i} HAS answer text, len={len(full)}')
                print('    tail:', full[-300:].replace('\n', ' '))
# run13 clean output
cr = clean[13] if len(clean) > 13 else None
if cr:
    for out in cr['data']['main']:
        for item in (out or []):
            j = item.get('json', {}) if isinstance(item, dict) else {}
            print('--- Clean run13 Relevance:', j.get('Relevance'), '| Country:', j.get('Country'),
                  '| Field:', j.get('Field'), '| Benefits:', str(j.get('Benefits'))[:60],
                  '| Docs:', str(j.get('Documents Required'))[:60], '| Univ:', j.get('University'))
