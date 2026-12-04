// Collects Kiro credit usage from local files and writes data/usage.json + data/data.js.
// Run: node collect.js   (then open index.html)
//
// Sources:
//  1. ~/.kiro/sessions/*/sess_*/messages.jsonl  -> one "usage_summary" line per prompt turn (credits + timestamp)
//  2. <Kiro user-data dir>/logs/**/q-client.log -> GetUsageLimitsCommand snapshots (official monthly total, limit, reset)
// Results are merged into data/usage.json so history survives Kiro deleting old sessions/logs.

const fs = require('fs');
const path = require('path');
const os = require('os');

const SESSIONS = path.join(os.homedir(), '.kiro', 'sessions');
// Kiro is a VS Code fork, so its logs live in the per-OS user-data dir.
const USER_DATA =
  process.platform === 'win32' ? path.join(process.env.APPDATA || '', 'Kiro')
  : process.platform === 'darwin' ? path.join(os.homedir(), 'Library', 'Application Support', 'Kiro')
  : path.join(process.env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config'), 'Kiro');
const LOGS = path.join(USER_DATA, 'logs');
const OUT_DIR = path.join(__dirname, 'data');
const STORE = path.join(OUT_DIR, 'usage.json');

function* walk(dir) {
  let entries;
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
  for (const e of entries) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else yield p;
  }
}

const store = fs.existsSync(STORE)
  ? JSON.parse(fs.readFileSync(STORE, 'utf8'))
  : { turns: {}, snapshots: {} };

// 1. Per-turn credits
let newTurns = 0;
for (const file of walk(SESSIONS)) {
  if (path.basename(file) !== 'messages.jsonl') continue;
  const session = path.basename(path.dirname(file));
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    if (!line.includes('"usage_summary"')) continue;
    let o;
    try { o = JSON.parse(line); } catch { continue; }
    const p = o.payload;
    if (!p || p.type !== 'usage_summary') continue;
    const credits = (p.promptTurnSummaries || []).reduce((s, x) => s + (x.usage || 0), 0);
    if (!store.turns[o.id]) newTurns++;
    store.turns[o.id] = { t: o.timestamp, c: credits, s: session };
  }
}

// 2. Official snapshots
let newSnaps = 0;
const re = /^(\d{4}-\d\d-\d\d \d\d:\d\d:\d\d\.\d+) \[info\] (\{"clientName":"CodeWhispererRuntimeClient","commandName":"GetUsageLimitsCommand".*)$/;
for (const file of walk(LOGS)) {
  if (path.basename(file) !== 'q-client.log') continue;
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    if (!line.includes('GetUsageLimitsCommand')) continue;
    const m = re.exec(line.trim());
    if (!m) continue;
    let o;
    try { o = JSON.parse(m[2]); } catch { continue; }
    const u = (o.output?.usageBreakdownList || []).find(x => x.resourceType === 'CREDIT');
    if (!u) continue;
    const t = new Date(m[1].replace(' ', 'T')).toISOString(); // log time is local time
    if (!store.snapshots[t]) newSnaps++;
    store.snapshots[t] = {
      used: u.currentUsageWithPrecision,
      limit: u.usageLimitWithPrecision,
      reset: u.nextDateReset,
      overageRate: u.overageRate,
    };
  }
}

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.writeFileSync(STORE, JSON.stringify(store));
const payload = {
  generatedAt: new Date().toISOString(),
  user: os.userInfo().username,
  turns: Object.values(store.turns).sort((a, b) => a.t.localeCompare(b.t)),
  snapshots: Object.entries(store.snapshots)
    .map(([t, v]) => ({ t, ...v }))
    .sort((a, b) => a.t.localeCompare(b.t)),
};
fs.writeFileSync(path.join(OUT_DIR, 'data.js'), 'window.KIRO_DATA = ' + JSON.stringify(payload) + ';\n');
console.log(`turns: ${payload.turns.length} (+${newTurns}), snapshots: ${payload.snapshots.length} (+${newSnaps})`);
