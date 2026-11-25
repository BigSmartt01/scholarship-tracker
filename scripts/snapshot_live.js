const fs = require('fs');
const path = require('path');
// Snapshot the live Contabo workflow into the repo without touching n8n.
// Usage: node scripts/snapshot_live.js [liveJsonPath]
// Keeps repo placeholder credential IDs: live credential objects are
// replaced with the IDs already present in the repo file (same node name).
const root = path.resolve(__dirname, '..');
const livePath = process.argv[2] || (process.env.TEMP + '/live_after_fix.json');
const raw = fs.readFileSync(livePath, 'utf8');
const d = JSON.parse(raw);
const wf = d.workflow || d;

const repoPath = path.join(root, 'workflows', 'Scholarship Tracker.json');
const repo = JSON.parse(fs.readFileSync(repoPath, 'utf8'));
const repoCreds = {};
for (const n of repo.nodes || []) {
  if (n.credentials) repoCreds[n.name] = n.credentials;
}

const out = {};
for (const k of ['name', 'nodes', 'connections', 'settings', 'pinData', 'meta']) {
  if (wf[k] !== undefined) out[k] = wf[k];
}
if (Array.isArray(wf.tags)) out.tags = wf.tags.map((t) => t.name || t);
for (const node of out.nodes || []) {
  delete node.id;
  if (node.credentials) {
    if (repoCreds[node.name]) node.credentials = repoCreds[node.name];
    else delete node.credentials;
  } else if (repoCreds[node.name]) {
    node.credentials = repoCreds[node.name];
  }
}

fs.writeFileSync(repoPath, JSON.stringify(out, null, 2).replace(/\n/g, '\r\n') + '\r\n');
console.log('wrote', repoPath, 'nodes:', (out.nodes || []).length,
  'bytes:', fs.statSync(repoPath).size);
