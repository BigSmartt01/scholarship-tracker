const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const scripts = path.join(root, 'scripts');
const shared = fs.readFileSync(path.join(scripts, 'article_parse.js'), 'utf8');
const pack = (name) => shared + '\n\n' + fs.readFileSync(path.join(scripts, name), 'utf8');

const repo = JSON.parse(fs.readFileSync(path.join(root, 'workflows', 'Scholarship Tracker.json'), 'utf8'));
const repoNode = (name) => repo.nodes.find((n) => n.name === name);
const repoMsg = repoNode('Message a model').parameters.messages;
const repoAppend = JSON.parse(JSON.stringify(repoNode('Append to Tracker').parameters));
delete repoAppend.columns.value.Priority;
repoAppend.columns.schema = repoAppend.columns.schema.filter((c) => c.id !== 'Priority');

const opsBatch1 = [
  { type: 'updateNodeParameters', nodeName: 'Parse Summary Fields (Regex)', parameters: { jsCode: pack('parse_summary.js') } },
  { type: 'updateNodeParameters', nodeName: 'Check Eligibility Exclusions', parameters: { jsCode: fs.readFileSync(path.join(scripts, 'eligibility.js'), 'utf8') } },
  { type: 'updateNodeParameters', nodeName: 'Build & Validate Link List', parameters: { jsCode: fs.readFileSync(path.join(scripts, 'build_validate_live.js'), 'utf8') } },
  { type: 'updateNodeParameters', nodeName: 'Clean AI Output & Merge', parameters: { jsCode: pack('live_clean_ai.js') } },
  {
    type: 'updateNodeParameters', nodeName: 'Message a model',
    parameters: {
      modelId: { __rl: true, value: 'claude-haiku-4.5', mode: 'id' },
      messages: repoMsg,
      options: {},
    },
  },
  { type: 'updateNodeParameters', nodeName: 'Append to Tracker', parameters: repoAppend },
  { type: 'setNodeSettings', nodeName: 'Fetch Detail Page', settings: { retryOnFail: true, maxTries: 3, waitBetweenTries: 2000 } },
  { type: 'setNodeParameter', nodeName: 'Fetch Detail Page', path: '/options/timeout', value: 25000 },
  ...['Send Gmail Reminder', 'Label Sent Reminder', 'Mark Reminder Sent', 'Create Calendar Event', 'Update Calendar Event', 'Save Calendar Event ID']
    .map((nodeName) => ({ type: 'setNodeDisabled', nodeName, disabled: true })),
];

const SHEET_CRED = { googleSheetsOAuth2Api: { id: 'L5fCRi9sL44LPgms', name: 'Google Sheets account' } };
const DOC = { __rl: true, value: '1kcvjyGnvpDDgvnTSDPb8uyd_cW8vm5J1JH6fyxjiRqA', mode: 'id' };
const TAB = { __rl: true, value: 'gid=0', mode: 'list', cachedResultName: 'Sheet1' };
const clearNode = (name, position, range) => ({
  type: 'addNode',
  node: {
    name, type: 'n8n-nodes-base.googleSheets', typeVersion: 4.5, position,
    parameters: { resource: 'sheet', operation: 'clear', documentId: DOC, sheetName: TAB, clear: 'specificRange', range },
    credentials: SHEET_CRED,
  },
});

const opsBatch2 = [
  {
    type: 'addNode',
    node: { name: 'Normalize Deadline', type: 'n8n-nodes-base.code', typeVersion: 2, position: [5216, 432], parameters: { jsCode: pack('normalize_deadline.js') } },
  },
  {
    type: 'addNode',
    node: {
      name: 'Canonical Page?', type: 'n8n-nodes-base.if', typeVersion: 2.4, position: [3856, 192],
      parameters: { conditions: { options: { caseSensitive: true, leftValue: '', typeValidation: 'loose', version: 2 }, conditions: [{ id: 'canonical-url-present', leftValue: '={{ Boolean($json.canonicalDetailUrl) }}', rightValue: true, operator: { type: 'boolean', operation: 'true', singleValue: true } }], combinator: 'and' }, options: {} },
    },
  },
  {
    type: 'addNode',
    node: { name: 'Fetch Canonical Page', type: 'n8n-nodes-base.httpRequest', typeVersion: 4.5, position: [4080, 192], parameters: { url: '={{ $json.canonicalDetailUrl }}', options: { timeout: 15000 } } },
  },
  {
    type: 'addNode',
    node: { name: 'Extract Canonical Content', type: 'n8n-nodes-base.html', typeVersion: 1.2, position: [4304, 192], parameters: { operation: 'extractHtmlContent', extractionValues: { values: [{ key: 'text', cssSelector: 'body' }] }, options: {} } },
  },
  {
    type: 'addNode',
    node: { name: 'Merge Canonical Fields', type: 'n8n-nodes-base.code', typeVersion: 2, position: [4528, 192], parameters: { jsCode: pack('merge_canonical.js') } },
  },
  { type: 'setNodeSettings', nodeName: 'Fetch Canonical Page', settings: { retryOnFail: true, maxTries: 2, waitBetweenTries: 1500, alwaysOutputData: true, onError: 'continueRegularOutput' } },
  { type: 'removeConnection', source: 'Parse Summary Fields (Regex)', target: 'Check Eligibility Exclusions' },
  { type: 'removeConnection', source: 'Clean AI Output & Merge', target: 'Append to Tracker' },
  { type: 'removeConnection', source: 'Mark Unreachable', target: 'Append to Tracker' },
  { type: 'removeConnection', source: 'Mark Not Eligible', target: 'Append to Tracker' },
  { type: 'addConnection', source: 'Parse Summary Fields (Regex)', target: 'Canonical Page?' },
  { type: 'addConnection', source: 'Canonical Page?', target: 'Fetch Canonical Page', sourceIndex: 0 },
  { type: 'addConnection', source: 'Canonical Page?', target: 'Check Eligibility Exclusions', sourceIndex: 1 },
  { type: 'addConnection', source: 'Fetch Canonical Page', target: 'Extract Canonical Content' },
  { type: 'addConnection', source: 'Extract Canonical Content', target: 'Merge Canonical Fields' },
  { type: 'addConnection', source: 'Merge Canonical Fields', target: 'Check Eligibility Exclusions' },
  { type: 'addConnection', source: 'Clean AI Output & Merge', target: 'Normalize Deadline' },
  { type: 'addConnection', source: 'Mark Unreachable', target: 'Normalize Deadline' },
  { type: 'addConnection', source: 'Mark Not Eligible', target: 'Normalize Deadline' },
  { type: 'addConnection', source: 'Normalize Deadline', target: 'Append to Tracker' },
];

const opsBatch3 = [
  clearNode('Clear Data A-M', [144, 96], 'A2:M500'),
  clearNode('Clear Data O-R T', [368, 96], 'O2:R500'),
  clearNode('Clear Relevance T', [592, 96], 'T2:T500'),
  clearNode('Clear Spill Blockers', [816, 96], 'N3:S500'),
  { type: 'removeConnection', source: 'Config', target: 'Fetch Listing Page' },
  { type: 'addConnection', source: 'Config', target: 'Clear Data A-M' },
  { type: 'addConnection', source: 'Clear Data A-M', target: 'Clear Data O-R T' },
  { type: 'addConnection', source: 'Clear Data O-R T', target: 'Clear Relevance T' },
  { type: 'addConnection', source: 'Clear Relevance T', target: 'Clear Spill Blockers' },
  { type: 'addConnection', source: 'Clear Spill Blockers', target: 'Fetch Listing Page' },
];

const out = (name, ops) => {
  const p = path.join(scripts, name);
  fs.writeFileSync(p, JSON.stringify({ workflowId: '7F3B6BbU69BbQyBg', operations: ops }, null, 1));
  console.log('wrote', p, 'ops:', ops.length, 'bytes:', fs.statSync(p).size);
};
out('home_port_batch1.json', opsBatch1);
out('home_port_batch2.json', opsBatch2);
out('home_port_batch3.json', opsBatch3);
