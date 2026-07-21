# Documentation index

**Status: Archived after WC2026** — see [EURO_2028_TRANSITION.md](./EURO_2028_TRANSITION.md) for offline runbook and Euro revival.

**Repository:** https://github.com/somervilleEdTec/World-Cup-Project  
**Branches:** **`main`** (production / closed site) · **`Debug`** (local only) — [BRANCHING.md](./BRANCHING.md)  
**Cloud Agents:** use **`Debug` only** — never `cursor/*` branches ([BRANCHING.md](./BRANCHING.md) § Cursor Cloud Agents)

---

## By branch

### `main` — production (archived / closed)

| Doc | Description |
|-----|-------------|
| [EURO_2028_TRANSITION.md](./EURO_2028_TRANSITION.md) | **Start here for archive** — offline runbook, data preserve, Euro 2028 checklist |
| [BRANCHING.md](./BRANCHING.md) | Merge Debug → main; what deploys live |
| [DEPLOY_CONTROL_PLANE.md](./DEPLOY_CONTROL_PLANE.md) | **Automated deploy** — merge to `main`, CI, VM pull timer, verify health |
| [OUTAGE_RECOVERY.md](./OUTAGE_RECOVERY.md) | **Site down / 530 / 1033** — tunnel triage and fast restore |
| [PRODUCTION.md](./PRODUCTION.md) | Live URL, VM, `.env`, auto-deploy, systemd, wipe DB |
| [DATA_PROTECTION.md](./DATA_PROTECTION.md) | **Prediction preservation** — blocked destructive ops, retrieval archive |
| [DATABASE_BACKUP.md](./DATABASE_BACKUP.md) | Operational backups + retrieval-only archive |
| [LAUNCH_RULES.md](./LAUNCH_RULES.md) | **Mandatory** live launch: wipe DB, admin-only organiser |
| [GO_LIVE.md](./GO_LIVE.md) | Smoke tests and in-tournament ops |

### `Debug` — development (default)

**Windows:** run all commands from `cd C:\Users\tomso\World-Cup-Project` (see [DEBUG.md](./DEBUG.md)).

| Doc | Description |
|-----|-------------|
| [DEBUG.md](./DEBUG.md) | **Start here** — local-only, Test1–20/guest, no live API |
| [BRANCHING.md](./BRANCHING.md) | Workflow; never push `main` without confirmation |
| [HANDOVER.md](./HANDOVER.md) | Architecture, API, file map, env vars |
| [KO_ENVIRONMENT.md](./KO_ENVIRONMENT.md) | `npm run seed:debug` and variants |
| [LOCKING.md](./LOCKING.md) | Prediction lock specification |
| [UI_HANDOVER.md](./UI_HANDOVER.md) | UI surfaces, Crowd Predictions (§8), bug log |
| [AGENT_PROMPT.md](./AGENT_PROMPT.md) | Copy-paste prompt for agent sessions |
| [TODO.md](./TODO.md) | Backlog and current focus |

---

## Product and compliance

| Doc | Description |
|-----|-------------|
| [FINAL_PLAN.md](./FINAL_PLAN.md) | WC2026-locked competition rules (historical; owner approval to change) |
| [COMPLIANCE.md](./COMPLIANCE.md) | Implementation vs FINAL_PLAN checklist |
| [EURO_2028_TRANSITION.md](./EURO_2028_TRANSITION.md) | Euro 2028 revival roadmap and closed-site ops |

---

## Archive

Historical handovers, launch notes, and superseded deploy guides: [archive/README.md](./archive/README.md)
