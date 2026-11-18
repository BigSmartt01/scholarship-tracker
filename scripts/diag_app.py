import json

with open(r'C:\Users\INNOV8HUB230625\.claude\projects\C--Users-INNOV8HUB230625-Documents-Projects-n8n-Automation-Scholarship-Tracker\b0f37403-18d9-488d-bc0c-c8db722f80c2\tool-results\mcp-n8n-get_workflow_execution-1795008941723-mwp0eg.txt', encoding='utf-8-sig') as f:
    run = json.loads(f.read())['data']['resultData']['runData']

# Execution 39 (latest, smaller): check Append inputs there instead
print('=== exec38 Append run count:', len(run['Append to Tracker']))
