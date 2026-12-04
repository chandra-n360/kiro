# Kiro Usage Monitor

Local dashboard of your Kiro credit usage: credits per day, weekdays with no usage, and pace against an even spread of the monthly limit over weekdays.

## Run
1. Install [Node.js](https://nodejs.org) 18.17 or newer.
2. In this folder run `npm start` (or `node serve.js`).
3. Open http://localhost:4173

Every page reload re-reads your own Kiro files, so each person sees only their own data. Nothing is uploaded and the server only listens on your machine. `npm run collect` refreshes the data without the server.

## Data sources
- `~/.kiro/sessions/*/*/messages.jsonl`: per-turn credits with timestamps (daily totals).
- `q-client.log` files under the Kiro logs folder: official monthly total, limit and reset date.
  - Windows: `%APPDATA%\Kiro\logs`
  - macOS: `~/Library/Application Support/Kiro/logs`
  - Linux: `~/.config/Kiro/logs` (or `$XDG_CONFIG_HOME/Kiro/logs`)

Only credit amounts, timestamps and session folder IDs are read. Prompts, code and account details are not stored. Generated data is kept in `data/` (git-ignored) and merged on each run, so history survives Kiro deleting old logs.

## How the numbers work
- Even target = monthly limit / weekdays in the month. Weekends are shown and counted toward the total, but have no target.
- Days are grouped by your local time zone.
- "Official total" comes from Kiro's own usage call and can differ slightly from the sum of turns.

## Troubleshooting
- **Page says "No data yet":** start with `npm start`, not by opening `index.html` directly.
- **Official total shows n/a:** Kiro's logs were not found. Daily numbers still work.
- **Port in use:** set the `PORT` environment variable to another number.

---
<p align="center">Made with ❤️ from Navigate360</p>
