import json, re

with open(r'C:\Users\INNOV8HUB230625\.claude\projects\C--Users-INNOV8HUB230625-Documents-Projects-n8n-Automation-Scholarship-Tracker\b0f37403-18d9-488d-bc0c-c8db722f80c2\tool-results\call_01a1ee3810a070ad91a3cfcde4178f9f.txt',
          encoding='utf-8-sig') as f:
    raw = f.read()

m = re.match(r'^\d+\{', raw)
data = json.loads(raw[m.end() - 1:] if m else raw)
wf = data['workflow']
nodes = {n['name']: n for n in wf['nodes']}
conns = wf['connections']

cam = nodes['Clean AI Output & Merge']
print('=== Clean AI Output & Merge: jsCode length ===')
print(len(cam['parameters']['jsCode']))
with open('scripts/live_clean_ai.js', 'w', encoding='utf-8', newline='\n') as f:
    f.write(cam['parameters']['jsCode'])

app = nodes['Append to Tracker']
print('=== Append: value keys ===')
print(list(app['parameters']['columns']['value'].keys()))
print('=== Append: schema ids ===')
print([s['id'] for s in app['parameters']['columns']['schema']])

for name in ['Clean AI Output & Merge', 'Mark Unreachable', 'Mark Not Eligible', 'Append to Tracker']:
    print(f'--- conns {name} ---')
    print(json.dumps(conns.get(name)))
