// Byte-exact MCP sender: node scripts/mcp_send.js <tool> <paramsJsonPath> [outPath]
// Reads the bearer token from the global Claude config, POSTs JSON-RPC to the
// n8n MCP endpoint, unwraps the SSE data line, prints a short summary and
// optionally saves the full result text to outPath.
// Server key: 'n8n-contabo' (single self-hosted instance). N8N_MCP_BEARER env
// var is a fallback. The endpoint URL comes from the same server entry.
const fs = require('fs');
const path = require('path');

async function main() {
 const [, , tool, paramsPath, outPath] = process.argv;
 if (!tool || !paramsPath) {
 console.error('usage: node scripts/mcp_send.js <tool> <paramsJsonPath> [outPath]');
 process.exit(2);
 }
 const globalConfig = JSON.parse(
 fs.readFileSync(path.join(process.env.USERPROFILE, '.claude.json'), 'utf8')
 );
 const servers = globalConfig?.mcpServers || {};
 const serverName = 'n8n-contabo';
 const server = servers[serverName] || {};
 const endpoint = server.url;
 const token = server.headers?.Authorization || server.headers?.authorization || process.env.N8N_MCP_BEARER;
 if (!endpoint || !token) throw new Error('n8n-contabo MCP endpoint or bearer token not found in global config or N8N_MCP_BEARER');
 const params = JSON.parse(fs.readFileSync(paramsPath, 'utf8'));

 const res = await fetch(endpoint, {
 method: 'POST',
 headers: {
 Authorization: token,
 'Content-Type': 'application/json',
 Accept: 'application/json, text/event-stream',
 },
 body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: tool, arguments: params } }),
 });
 const file = outPath || path.join(fs.mkdtempSync(path.join(require('os').tmpdir(), 'mcp-')), 'resp.txt');
 const ws = fs.createWriteStream(file);
 const reader = res.body.getReader();
 const dec = new TextDecoder();
 let buf = '';
 let doneLine = null;
 while (true) {
 const { done, value } = await reader.read();
 if (value) {
 ws.write(value);
 buf += dec.decode(value, { stream: true });
 const idx = buf.indexOf('\n');
 if (idx >= 0 && !doneLine) {
 const line = buf.slice(0, idx);
 if (line.startsWith('data: ')) doneLine = line.slice(6);
 }
 }
 if (done) break;
 }
 ws.end();
 await new Promise((r) => ws.on('finish', r));
 if (!doneLine) {
 // Fall back: re-read saved file for the data line
 const saved = fs.readFileSync(file, 'utf8');
 const line = saved.split('\n').find((l) => l.startsWith('data: '));
 if (!line) throw new Error('no SSE data line in response, status=' + res.status + ' saved=' + file);
 doneLine = line.slice(6);
 }
 const payload = JSON.parse(doneLine);
 if (payload.error) {
 console.error('MCP ERROR: ' + JSON.stringify(payload.error).slice(0, 2000));
 process.exit(1);
 }
 const content = payload.result?.content || [];
 const combined = content.map((c) => c.text || JSON.stringify(c)).join('\n');
 if (outPath) fs.writeFileSync(outPath, combined);
 console.log(combined.slice(0, 3000));
}
main().catch((e) => {
 console.error('FATAL: ' + (e.stack || e.message));
 process.exit(1);
});
