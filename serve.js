// Run: node serve.js  -> http://localhost:4173
// Re-runs collect.js every time the page requests data/data.js, so a reload always shows fresh numbers.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const PORT = process.env.PORT || 4173;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };

http.createServer((req, res) => {
  const url = req.url.split('?')[0];
  const rel = url === '/' ? 'index.html' : url.slice(1);
  if (!['index.html', 'data/data.js'].includes(rel)) { res.writeHead(404); return res.end('not found'); }
  if (rel === 'data/data.js') {
    try { execFileSync(process.execPath, [path.join(__dirname, 'collect.js')], { stdio: 'inherit' }); }
    catch (e) { console.error('collect failed', e.message); }
  }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(rel)] + '; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(fs.readFileSync(path.join(__dirname, rel)));
}).listen(PORT, '127.0.0.1', () => console.log(`Kiro monitor: http://localhost:${PORT}`));
