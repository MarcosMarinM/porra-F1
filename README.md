# La carrera más surrealist · F1 Predictions

A Formula 1 predictions web application (PWA) built with **React**, **TypeScript**, **Vite**, **Tailwind CSS**, and **Firebase** on the free Spark plan, powered by official session timings, driver rosters, and results from [OpenF1](https://openf1.org/).

**Live app:** [porraf1.web.app](https://porraf1.web.app)

---

## Features

- **Google & email/password authentication + unique 3-letter driver codes:** Sign in with Google or register with email and password (including password reset), then claim a globally unique 3-letter uppercase code (`^[A-ZÑ]{3}$`) with a custom accent colour, enforced atomically at the database level via `pilot_codes/{code}`.
- **Multi-league system (private & public):**
  - **Private leagues** with invite codes/links (`?join=CODE`) and a configurable player cap (default 10).
  - **Public leagues** listed in the open directory with unlimited capacity.
  - **Per-league admin controls:** Toggle between *Parque cerrado* (rival picks stay hidden until the official session start) and open predictions, manage seats and members, toggle the 75% anti-copying rule (available exclusively on private leagues of up to 10 players), and delete leagues behind a multi-step confirmation modal.
- **Automatic server-side session locks:** Live 5-light F1 countdown gantry backed by Firestore Security Rules enforcing `request.time < sessionLocks[sessionId]` against OpenF1's official `date_start`.
- **Visual grid builder & multi-league submit:** Touch-friendly driver grid featuring official OpenF1 headshots and team colours, Top-5 ordering, dedicated Fastest Lap and Mazepin Award slots for races, live 75% similarity radar, and optional one-click submission to multiple or all of your leagues at once.
- **Global standings & multi-season Hall of Fame:**
  - **Global leaderboard** aggregating every league per season; if a player competes in multiple leagues, only their single best result counts.
  - **Multi-season support** (2023 onwards): defaults automatically to the current real calendar year, auto-loads upcoming seasons from OpenF1, and tracks an all-time *Palmarés* per league.
- **Telemetry, analytics & shareable PNGs:** Championship timing tower with GAP and expandable 7-level tie-breakers, GP-by-GP breakdown, 3-mode Evolution chart (points, position, gap to leader), Head-to-Head comparator, 12 fun awards with Top-3 podiums, prediction heatmap, and session history—all exportable as crisp 2× branded PNG cards via Web Share / download.
- **Multilingual interface:** Full native interface in **Castellano**, **Català**, **Estremeñu**, **English**, and **Italiano**, plus support for private Firestore translation overrides (`config/translations`) without exposing private copy in Git.
- **Race Control (Super-Admin):** On-demand OpenF1 synchronisation, manual FIA/Mazepin/Fastest Lap overrides, Google Sheets CSV import, and full JSON backups.

---

## Scoring & rules

Points are awarded automatically once official OpenF1 results are published:

| Session | Exact position (P1–P5) | Partial hit (in Top-5, wrong spot) | Extras |
| :--- | :---: | :---: | :--- |
| **Race** | 6 pts | 2 pts *(3 pts in 2023)* | +1 pt Fastest Lap *(2024+)* · +3 pts Mazepin Award |
| **Qualifying** | 3 pts | 1 pt | — |
| **Sprint** | 3 pts | 1 pt | — |
| **Sprint Qualifying** | 1 pt | 0 pts | — |

- **7-level tie-breaker:** 1) Full-house races (all 5 positions exact), 2) Race session wins, 3) Qualifying wins, 4) Sprint wins, 5) Sprint Qualifying wins, 6) Mazepin Award hits, 7) Fastest Lap hits (followed by *ex-aequo* if still tied).
- **75% anti-copying rule:** When enabled on a private league (≤10 players), predictions cannot match 6/7 slots in a Race or 4/5 slots in other sessions against another player's entry.

---

## Architecture (Firebase Spark free tier)

The platform runs entirely on the **0 € Firebase Spark plan** without Cloud Functions:

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Recharts, `html-to-image`, hosted on Firebase Hosting.
- **Database & security:** Cloud Firestore with strict schema, server-clock locking, unique pilot-code transactions, and league invariants in [`firestore.rules`](./firestore.rules).
  - Predictions are grouped as **one document per session per league** (`leagues/{leagueId}/session_bets/{sessionId}`), keeping daily Spark read counts minimal and enabling atomic similarity checks inside transactions.
  - Global standings store **one lightweight summary document per league and year** (`global_standings/{year}__{leagueId}`) containing only already-scored official rows—never exposing unstarted *Parque cerrado* entries.
- **Automated synchronisation:**
  - **Instant browser fetch:** When a session ends, clients fetch official results directly from OpenF1 via CORS so scores appear immediately.
  - **Scheduled GitHub Actions:** [`.github/workflows/sync-openf1.yml`](./.github/workflows/sync-openf1.yml) runs [`scripts/sync-openf1.mjs`](./scripts/sync-openf1.mjs) throughout race weekends to sync calendars, locks, driver headshots, official results, and global standings for both the current and upcoming seasons.

---

## Project structure

```text
├── src/
│   ├── components/         # UI views (PredictionBuilder, StandingsView, GlobalStandingsView,
│   │                       #   AnalyticsViews, PalmaresView, LeaguesPanel, AdminRaceControl, ...)
│   ├── domain/             # Pure scoring engine, tie-breakers, awards, i18n, constants, unit tests
│   ├── services/           # Firebase Auth/Firestore layer, OpenF1 client, local demo sandbox
│   └── utils/              # Branded PNG export & Web Share helper
├── scripts/                # Admin SDK scripts (OpenF1 batch sync, CSV migration, translations upload)
├── .github/workflows/      # Scheduled OpenF1 sync + CI / Firebase Hosting deployment
├── firestore.rules         # Server-side security rules, session locks & uniqueness invariants
├── firebase.json           # Hosting & Firestore configuration
└── legacy-shiny/           # Original R Shiny implementation preserved for reference
```

---

## Local development

Requires **Node.js 20+**.

```bash
npm install
npm run dev        # Starts Vite dev server (runs in interactive local Demo Mode without a .env file)
npm run typecheck  # TypeScript type checking
npm test           # Vitest unit suite (scoring, tie-breakers, 75% rule, global ranking, i18n)
npm run build      # Production build into dist/
```

To connect a local checkout to your own Firebase project, copy `.env.example` to `.env` and `.firebaserc.example` to `.firebaserc`, then fill in your Firebase Web SDK credentials.

---

## Deployment & automation

Detailed step-by-step setup instructions for Firebase Spark, Firestore rules, and GitHub Actions secrets are documented in [`FIREBASE_SETUP.md`](./FIREBASE_SETUP.md).

- **Manual deploy:**
  ```bash
  npm run build
  npx firebase deploy --only hosting,firestore:rules
  ```
- **Automatic CI/CD:** Pushing to `main` runs typechecking and unit tests via [`.github/workflows/deploy-hosting.yml`](./.github/workflows/deploy-hosting.yml), and automatically deploys to Firebase Hosting when `FIREBASE_SERVICE_ACCOUNT_JSON` and `VITE_FIREBASE_*` repository secrets are configured.

---

## Legacy R Shiny version

The original R Shiny + Google Sheets + SQLite application has been archived under [`legacy-shiny/`](./legacy-shiny) for historical reference.
