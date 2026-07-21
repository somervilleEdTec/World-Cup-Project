# World Cup Boys

**Status: Archived after FIFA World Cup 2026.** Predictions are preserved; the public site serves a closed page. Revival target: **Euro 2028** — see **[docs/EURO_2028_TRANSITION.md](docs/EURO_2028_TRANSITION.md)**.

**World Cup Predictions** — friends-and-family predictions for FIFA World Cup 2026.

**Site:** https://worldcup.dosums.uk — closed (`SITE_CLOSED=1`); auto-deploy of the prediction app is **disabled** after archive  
**Repository:** https://github.com/somervilleEdTec/World-Cup-Project (keep writable until Euro prep is parked; optional GitHub Archive later)

**Stats page (historical):** `/comparison` — Crowd Predictions and By Fixture (unreachable while closed).

---

## Branches

| Branch | Use |
|--------|-----|
| **`main`** | Production — push updates the live site (GitHub Actions) |
| **`Debug`** | Development on your PC — **never** deploys live |

**All work on `Debug`** — push to `main` only when explicitly confirmed.  
**Cloud Agents:** ignore `cursor/*` branch instructions; commit to **`Debug`** only.  
**Debug policy:** **[docs/DEBUG.md](docs/DEBUG.md)** · Workflow: **[docs/BRANCHING.md](docs/BRANCHING.md)**

---

## Quick start (`Debug` on your PC)

### Windows (PowerShell)

```powershell
cd C:\Users\tomso\World-Cup-Project
git checkout Debug
git pull origin Debug
Copy-Item .env.debug.example .env
npm run seed:debug                          # Test1–Test20 / guest, no picks, no results
.\scripts\Test-LocalSite.ps1 -Mode Serve    # http://localhost:8787/login
```

Run all commands **inside the repo** (not from Desktop). If the clone is elsewhere, `cd` to that folder instead.

Test logins (after `npm run seed:debug`): **Test1** … **Test20** / **`guest`** (password **`guest`**; change on first login if required). Organiser uses bootstrap admin — see [docs/DEBUG.md](docs/DEBUG.md).

### macOS / Linux

```bash
git checkout Debug
cp .env.debug.example .env
npm install
npm run seed:debug
npm run server    # :8787 — no live football-data when DEBUG_LOCAL=1
npm run jobs      # locks only in debug mode
```

---

## Release to production (GitHub control plane)

Merge **`Debug` → `main`** and push — the VM pull timer and **GitHub Actions** deploy within minutes and verify https://worldcup.dosums.uk/api/health. **No SSH required** for normal releases.

Guide: **[docs/DEPLOY_CONTROL_PLANE.md](docs/DEPLOY_CONTROL_PLANE.md)** · VM details: **[docs/PRODUCTION.md](docs/PRODUCTION.md)**

```powershell
cd C:\Users\tomso\World-Cup-Project
git checkout main
git merge Debug
git push origin main
curl https://worldcup.dosums.uk/api/health
```

---

## Environment

| Variable | Purpose |
|----------|---------|
| `DATABASE_URL` | PostgreSQL (optional); omit for SQLite `data.db` |
| `ADMIN_USERNAME` / `ADMIN_PASSWORD` | Bootstrap organiser account |
| `FOOTBALL_DATA_TOKEN` | football-data.org API (`FOOTBALL_API_KEY` accepted as alias) |
| `VITE_API_BASE_URL` | Frontend API origin (production: `https://worldcup.dosums.uk`) |
| `PORT` | API port (default `8787`) |

Copy `.env.example` to `.env`.

---

## Key docs

| Doc | Audience |
|-----|----------|
| [docs/EURO_2028_TRANSITION.md](docs/EURO_2028_TRANSITION.md) | **Archive / Euro 2028** — offline runbook + revival checklist |
| [docs/BRANCHING.md](docs/BRANCHING.md) | **`main`** / **`Debug`** workflow |
| [docs/HANDOVER.md](docs/HANDOVER.md) | Architecture and API |
| [docs/PRODUCTION.md](docs/PRODUCTION.md) | Live server and deploy |
| [docs/FINAL_PLAN.md](docs/FINAL_PLAN.md) | Competition rules (WC2026 historical) |
| [docs/AGENT_PROMPT.md](docs/AGENT_PROMPT.md) | Agent session prompt |

---

## Admin

```bash
sqlite3 data.db "UPDATE users SET is_admin = 1 WHERE display_name = 'YourName';"
```
