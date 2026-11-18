// Byte-exact MCP sender: node scripts/mcp_send.js <tool> <paramsJsonPath> [outPath]
// Reads the bearer token from the global Claude config, POSTs JSON-RPC to the
// n8n MCP endpoint, unwraps the SSE data line, prints a short summary and
// optionally saves the full result text to outPath.
const fs = require('fs');
const path = require('path');

const MCP_URL = 'https://lawana-genial-scarlette.ngrok-free.dev/mcp-server/http';

async function main() {
  const [, , tool, paramsPath, outPath] = process.argv;
  if (!tool || !paramsPath) {
    console.error('usage: node scripts/mcp_send.js <tool> <paramsJsonPath> [outPath]');
    process.exit(2);
  }
  const globalConfig = JSON.parse(
    fs.readFileSync(path.join(process.env.USERPROFILE, '.claude.json'), 'utf8')
  );
  const token = globalConfig?.mcpServers?.['n8n-docker']?.headers?.Authorization;
  if (!token) throw new Error('n8n-docker bearer token not found in global config');
  const params = JSON.parse(fs.readFileSync(paramsPath, 'utf8'));

  const res = await fetch(MCP_URL, {
    method: 'POST',
    headers: {
      Authorization: token,
      'Content-Type': 'application/json',
      Accept: 'application/json, text/event-stream',
    },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: tool, arguments: params } }),
  });
  const text = await res.text();
  const line = text.split('\n').find((l) => l.startsWith('data: '));
  if (!line) throw new Error('no SSE data line in response, status=' + res.status);
  const payload = JSON.parse(line.slice(6));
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
