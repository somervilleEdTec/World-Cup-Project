# Euro 2028 transition — World Cup Boys archive & revival

**Status:** WC2026 pool archived. Site closed via `SITE_CLOSED=1`. Repo stays writable (do **not** GitHub-archive yet unless Euro prep is also parked).  
**Last updated:** 2026-07-21

There is **no trained ML model** in this repo. “The model” means:

1. Tournament / scoring / prediction **product model** (groups, bracket, locks, leaderboard)
2. FIFA-rank **implied-odds heuristic** in [`src/lib/impliedOdds.ts`](../src/lib/impliedOdds.ts) (“Beat the Bookies”)

---

## Offline runbook (owner — VM)

Do this **after** merging `Debug` → `main` once so the closed-page code is on production.

### 1. Final data preserve

```bash
ssh ubuntu@84.8.146.237
cd /home/ubuntu/World-Cup-Project
git pull --ff-only origin main
npm run db:archive
npm run db:backup
```

Copy off the VM to a durable store:

- `prediction-archive-retrieval-only/`
- `backups/`
- `data.db` (optional full restore kit)
- `.env` (secrets — store privately)

See [DATA_PROTECTION.md](./DATA_PROTECTION.md).

### 2. Enable closed site

On the VM `.env`:

```env
SITE_CLOSED=1
```

Then:

```bash
sudo systemctl restart worldcup
sudo systemctl disable --now worldcup-jobs.service
```

Keep `cloudflared` running so `https://worldcup.dosums.uk` serves the goodbye page.  
`/api/health` still returns `{ ok: true, siteClosed: true }` for monitoring.

### 3. Disable auto-deploy

So a stray push cannot revive the prediction UI:

```bash
sudo systemctl disable --now worldcup-deploy.timer worldcup-deploy.service 2>/dev/null || true
```

Also disable or pause the GitHub Actions workflow **Deploy main (production)** (or rotate/remove deploy secrets).

### 4. Verify

```bash
curl -s https://worldcup.dosums.uk/api/health
# expect ok:true and siteClosed:true

curl -sI https://worldcup.dosums.uk/login | head -n 5
# expect HTML closed page, not the SPA login
```

### Optional later

- Stop the Oracle VM and host the closed page on Cloudflare Pages / a static origin
- GitHub **Settings → Archive repository** once you no longer need writable Euro prep

---

## What to reuse for Euro 2028

| Keep | Notes |
|------|--------|
| Auth, sessions, users | Admin creates players; no public signup |
| Predictions DB schema | Draft/commit, locks, bonus meta |
| Lock / commit patterns | [`src/lib/pickLocks.ts`](../src/lib/pickLocks.ts), predictions service |
| Leaderboard / comparison / stats shell | Retarget fixtures and stages |
| Deploy, backup, archive ops | Scripts and data protection unchanged in spirit |
| Implied-odds core | Swap rank snapshot; retune copy (“FIFA/UEFA-implied”) |

---

## What must be replaced (format rewrite)

Euro 2028 is expected to differ sharply from WC2026 (**48 teams / 12 groups A–L / R32 + third-place map / 104 fixtures / football-data `WC`**). Confirm the official UEFA format when published; assume a typical **24-team / 6-group / KO from R16** shape until then.

| Area | Primary paths |
|------|----------------|
| Teams / groups | [`src/data/tournament.ts`](../src/data/tournament.ts) |
| Schedule / orientations | `src/data/*Kickoffs.ts`, `official*Orientations.ts` |
| Bracket / R32 / third-place | [`src/lib/bracketEngine.ts`](../src/lib/bracketEngine.ts), [`src/data/thirdPlaceMappings.ts`](../src/data/thirdPlaceMappings.ts) — drop WC third-place → R32 map |
| Stages / pick gates | [`src/types.ts`](../src/types.ts) (`R32`), `ALL_GROUP_IDS` / 72-pick assumptions in pickLocks + predictions service |
| Live sync | [`src/services/footballDataService.ts`](../src/services/footballDataService.ts) — `WORLD_CUP_CODE = 'WC'` → Euro competition code when published |
| Rankings / bookies | [`src/data/fifaWorldRankingTournamentStart2026.ts`](../src/data/fifaWorldRankingTournamentStart2026.ts) + implied-odds consumers |
| Discipline / fair play | `worldCupDiscipline2026.ts`, Transfermarkt scrape scripts |
| Branding / ops names | UI copy, package name, systemd `worldcup.*`, domain (keep or rename) |
| Product rules | [`FINAL_PLAN.md`](./FINAL_PLAN.md) is **WC2026-locked** — write a new Euro rules doc before changing scoring |

---

## Revival sequence (when UEFA schedule is firm)

1. Tag frozen WC2026: `git tag archive/wc2026-final <sha-on-main>` and push the tag
2. Unfreeze deploy only when ready; work on **`Debug`** first ([BRANCHING.md](./BRANCHING.md))
3. New tournament data pack + bracket for confirmed Euro shape
4. Point football-data sync at the Euro competition; regenerate kickoffs / orientations
5. Fresh ranking snapshot at tournament start; update Beat the Bookies labels
6. Fresh league DB — `scripts/wipe-live-database.sh` archives first ([LAUNCH_RULES.md](./LAUNCH_RULES.md))
7. Rebrand (owner choice: keep “World Cup Boys” or rename)
8. Clear `SITE_CLOSED`, re-enable `worldcup-jobs` + deploy timer, run go-live smoke tests ([GO_LIVE.md](./GO_LIVE.md))

---

## Related

- [PRODUCTION.md](./PRODUCTION.md) — VM, tunnel, systemd  
- [DATA_PROTECTION.md](./DATA_PROTECTION.md) — prediction archives  
- [FINAL_PLAN.md](./FINAL_PLAN.md) — WC2026 competition rules (historical)  
- [README.md](../README.md) — archive banner  
