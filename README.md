# Kiro Usage Monitor

Local dashboard of your Kiro credit usage: credits per day, weekdays with no usage, and pace against an even spread of the monthly limit over weekdays.

## Run
1. Install Node.js 18+.
2. `node serve.js`
3. Open http://localhost:4173

Every page reload re-reads your own Kiro files, so each person sees only their own data. Nothing is uploaded. `node collect.js` refreshes the data without the server.

## Data sources
- `~/.kiro/sessions/*/*/messages.jsonl`: per-turn credits with timestamps (daily totals).
- `q-client.log` files under the Kiro logs folder: official monthly total, limit and reset date.
  - Windows: `%APPDATA%\Kiro\logs`
  - macOS: `~/Library/Application Support/Kiro/logs`
  - Linux: `~/.config/Kiro/logs` (or `$XDG_CONFIG_HOME/Kiro/logs`)

Generated data is kept in `data/` (git-ignored) and merged on each run, so history survives Kiro deleting old logs.

---
Made with ❤️ from Navigate360
