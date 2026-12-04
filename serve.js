// Run: node serve.js  -> http://localhost:4173
// Re-runs collect.js every time the page requests data/data.js, so a reload always shows fresh numbers.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const PORT = Number(process.env.PORT) || 4173;
const HOST = '127.0.0.1';
const ALLOWED_HOSTS = [`localhost:${PORT}`, `127.0.0.1:${PORT}`];
const FILES = {
  'index.html': 'text/html',
  'data/data.js': 'text/javascript',
};
const MIN_COLLECT_INTERVAL_MS = 2000;
let lastCollect = 0;

function collect() {
  if (Date.now() - lastCollect < MIN_COLLECT_INTERVAL_MS) return;
  try {
    execFileSync(process.execPath, [path.join(__dirname, 'collect.js')], { stdio: 'inherit' });
  } catch (e) {
    console.error('collect failed:', e.message);
  }
  lastCollect = Date.now();
}

const server = http.createServer((req, res) => {
  // Reject unexpected Host headers (blocks DNS-rebinding attacks from other websites).
  if (!ALLOWED_HOSTS.includes(req.headers.host)) {
    res.writeHead(403);
    return res.end('forbidden');
  }
  const url = req.url.split('?')[0];
  const rel = url === '/' ? 'index.html' : url.slice(1);
  if (!Object.hasOwn(FILES, rel)) {
    res.writeHead(404);
    return res.end('not found');
  }
  if (rel === 'data/data.js') collect();
  let body;
  try {
    body = fs.readFileSync(path.join(__dirname, rel));
  } catch {
    res.writeHead(404);
    return res.end('not found');
  }
  res.writeHead(200, {
    'Content-Type': `${FILES[rel]}; charset=utf-8`,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(body);
});

server.on('error', (e) => {
  if (e.code === 'EADDRINUSE') console.error(`Port ${PORT} is already in use. Set the PORT environment variable to use another one.`);
  else console.error(e.message);
  process.exit(1);
});

server.listen(PORT, HOST, () => console.log(`Kiro monitor: http://localhost:${PORT}`));
