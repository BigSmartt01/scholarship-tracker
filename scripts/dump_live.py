import json, re

with open(r'C:\Users\INNOV8HUB230625\.claude\projects\C--Users-INNOV8HUB230625-Documents-Projects-n8n-Automation-Scholarship-Tracker\b0f37403-18d9-488d-bc0c-c8db722f80c2\tool-results\call_01a1ee3810a070ad91a3cfcde4178f9f.txt',
          encoding='utf-8-sig') as f:
    raw = f.read()

m = re.match(r'^\d+\{', raw)
data = json.loads(raw[m.end() - 1:] if m else raw)
wf = data['workflow']
nodes = {n['name']: n for n in wf['nodes']}

print('nodeCount:', wf['nodeCount'])

msg = nodes['Message a model']
print('=== Message a model: full parameters JSON ===')
print(json.dumps(msg['parameters'], indent=1)[:6000])
