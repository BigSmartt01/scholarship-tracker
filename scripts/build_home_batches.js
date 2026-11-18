// Builds the remaining home-port batches from disk files (byte-exact, LF).
// Run: node scripts/build_home_batches.js
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const scripts = path.join(root, 'scripts');
const read = (name) => fs.readFileSync(path.join(scripts, name), 'utf8').replace(/\r\n/g, '\n');
const shared = read('article_parse.js');
const pack = (name) => shared + '\n\n' + read(name);

const WID = '7F3B6BbU69BbQyBg';
const SHEET_CRED = { googleSheetsOAuth2Api: { id: 'L5fCRi9sL44LPgms', name: 'Google Sheets account' } };
const DOC = { __rl: true, value: '1kcvjyGnvpDDgvnTSDPb8uyd_cW8vm5J1JH6fyxjiRqA', mode: 'id' };
const TAB = { __rl: true, value: 'gid=0', mode: 'list', cachedResultName: 'Sheet1' };

function save(name, versionName, versionDescription, operations) {
  const p = path.join(scripts, name);
  fs.writeFileSync(p, JSON.stringify({ workflowId: WID, versionName, versionDescription, skillsUsed: [], operations }, null, 1));
  console.log('wrote', name, 'ops:', operations.length, 'bytes:', fs.statSync(p).size);
}

const repo = JSON.parse(fs.readFileSync(path.join(root, 'workflows', 'Scholarship Tracker.json'), 'utf8'));
const repoNode = (n) => repo.nodes.find((x) => x.name === n);
const canonicalNodes = ['Canonical Page?', 'Fetch Canonical Page', 'Extract Canonical Content', 'Merge Canonical Fields']
  .map(repoNode)
  .map((n) => {
    const { id, ...rest } = n;
    if (n.name === 'Merge Canonical Fields') rest.parameters = { jsCode: pack('merge_canonical.js') };
    if (n.name === 'Fetch Canonical Page') {
      rest.retryOnFail = true;
      rest.maxTries = 2;
      rest.waitBetweenTries = 1500;
      rest.alwaysOutputData = true;
      rest.onError = 'continueRegularOutput';
    }
    return { type: 'addNode', node: rest };
  });

// Batch A: Normalize node + rewiring of the three feeders + canonical chain
save(
  'portA_params.json',
  'Home port 6: Normalize node + canonical chain',
  'Add Normalize Deadline (shared parse) and the canonical follow chain; rewire feeders and Parse output.',
  [
    { type: 'addNode', node: { name: 'Normalize Deadline', type: 'n8n-nodes-base.code', typeVersion: 2, position: [5216, 240], parameters: { jsCode: pack('normalize_deadline.js') } } },
    ...canonicalNodes.map((op, i) => {
      const pos = [[4080, 192], [4304, 192], [4528, 192], [4752, 192]][i];
      return { type: 'addNode', node: { ...op.node, position: pos } };
    }),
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
  ]
);

// Batch B: test clear path
const clear = (name, range) => ({
  type: 'addNode',
  node: {
    name, type: 'n8n-nodes-base.googleSheets', typeVersion: 4.5, position: [144, 96],
    parameters: { resource: 'sheet', operation: 'clear', documentId: DOC, sheetName: TAB, clear: 'specificRange', range },
    credentials: SHEET_CRED,
  },
});
const clearPos = { 'Clear Data A-M': [144, 96], 'Clear Data O-R T': [368, 96], 'Clear Relevance T': [592, 96], 'Clear Spill Blockers': [816, 96] };
save(
  'portB_params.json',
  'Home port 7: test clear path',
  'Add test-only sheet clear nodes between Config and Fetch Listing Page.',
  [
    clear('Clear Data A-M', 'A2:M500'),
    clear('Clear Data O-R T', 'O2:R500'),
    clear('Clear Relevance T', 'T2:T500'),
    clear('Clear Spill Blockers', 'N3:S500'),
    { type: 'removeConnection', source: 'Config', target: 'Fetch Listing Page' },
    { type: 'addConnection', source: 'Config', target: 'Clear Data A-M' },
    { type: 'addConnection', source: 'Clear Data A-M', target: 'Clear Data O-R T' },
    { type: 'addConnection', source: 'Clear Data O-R T', target: 'Clear Relevance T' },
    { type: 'addConnection', source: 'Clear Relevance T', target: 'Clear Spill Blockers' },
    { type: 'addConnection', source: 'Clear Spill Blockers', target: 'Fetch Listing Page' },
  ].map((op) => {
    if (op.type === 'addNode' && clearPos[op.node.name]) op.node.position = clearPos[op.node.name];
    return op;
  })
);
