const fs = require('fs');
const path = require('path');
// Snapshot the live home workflow (7F3B6BbU69BbQyBg) into the repo without
// touching n8n. Usage: node scripts/snapshot_home.js [liveJsonPath]
const root = path.resolve(__dirname, '..');
const livePath = process.argv[2] || (process.env.TEMP + '/wfhome_live.json');
const raw = fs.readFileSync(livePath, 'utf8');
const d = JSON.parse(raw);
const wf = d.workflow || d;

const dropMetaKeys = ['id', 'active', 'isArchived', 'versionId', 'activeVersionId',
  'triggerCount', 'nodeCount', 'createdAt', 'updatedAt', 'parentFolderId',
  'scopes', 'canExecute'];
const out = {};
for (const k of ['name', 'nodes', 'connections', 'settings', 'pinData', 'meta']) {
  if (wf[k] !== undefined) out[k] = wf[k];
}
if (Array.isArray(wf.tags)) out.tags = wf.tags.map((t) => t.name || t);
for (const node of out.nodes || []) delete node.id;

const dest = path.join(root, 'workflows', 'Scholarship Tracker (Home).json');
fs.writeFileSync(dest, JSON.stringify(out, null, 2).replace(/\n/g, '\r\n') + '\r\n');
console.log('wrote', dest, 'nodes:', (out.nodes || []).length,
  'bytes:', fs.statSync(dest).size);
