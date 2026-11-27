# Dev Infrastructure

<!-- NOTE: This file is a template. It contains CUSTOMISE placeholders
     that must be populated before it can serve as an authoritative reference.
     Complete the kickstart process (init.md Step 8) to fill them in.
     If this project has no build step, dev server, or package manager,
     this file can be removed from the boilerplate. -->

This file defines the permanent rules for how the project is built,
run, tested, versioned, and shipped. `AGENTS.md` references this file.
Read it before any task that involves the build system, dev server,
scripts, configuration, or deployment.

---

## Package management

- **Package manager:** npm (`package-lock.json` committed).
- **Node:** the GitHub Actions build uses Node 20; use Node 20+ locally.
- **Install:** `npm install` (CI uses `npm ci`).
- **Dependency policy:** minimal runtime deps; new runtime dependencies need
  explicit approval. See `pm_skills/project/architecture.md` → "Dependency
  policy" for the current allowed set.

---

## Canonical scripts

| Script | Command | Purpose |
| --- | --- | --- |
| `dev` | `vite` | Start the dev server (HMR). |
| `build` | `tsc -b && vite build` | Type-check, then build to `dist/`. |
| `dev:carnarvon` | `vite --mode carnarvon` | Dev server for the Carnarvon Choir Concert Cues variant. |
| `build:carnarvon` | `tsc -b && vite build --mode carnarvon` | Build the choir variant to `dist/carnarvon/`. |
| `build:all` | `npm run build && vite build --mode carnarvon` | Build both apps (what CI deploys). Order matters: the main build empties `dist/`. |
| `preview:carnarvon` | `vite preview --mode carnarvon` | Serve the choir build at `/Marcacao-Mestre/carnarvon/`. |
| `lint` | `eslint .` | Lint — but no ESLint config exists yet, so it currently errors / does nothing useful. |
| `preview` | `vite preview` | Serve the production build locally. |
| `deploy` | `npm run build:all && gh-pages -d dist` | Legacy gh-pages publish (GitHub Actions is canonical — see Deployment). |

Shell helpers (not npm scripts): `restart-dev.sh`, `rebuild.sh`, `deploy.sh`.

---

## Dev server

- **Start:** `npm run dev` (or `./restart-dev.sh` to kill a stale instance
  first).
- **Canonical URL:** `http://localhost:5173/Marcacao-Mestre/` — note the
  `/Marcacao-Mestre/` base path from `vite.config.ts`; the bare root will
  not serve the app.
- **Serves:** the React app from `src/` plus `public/` assets. Dev responses
  set `Cache-Control: no-store`.

---

## Runtime lifecycle

This is a client-side app with a single runtime component: the Vite dev
server. There are no background daemons, extra ports, env files, or
server-side persistent data.

**Command surface:**

| Verb | Command | Notes |
| --- | --- | --- |
| dev | `npm run dev` | Start the dev server. |
| reboot | `./restart-dev.sh` | Kill any `vite` process, wait, restart. |
| rebuild | `./rebuild.sh` | Clear Vite/TS/dist caches, bump build number, build, restart. |
| build | `npm run build` | Production build to `dist/`. |
| preview | `npm run preview` | Serve the built `dist/`. |

- **Canonical URL / port:** `http://localhost:5173/Marcacao-Mestre/`.
- **Readiness:** ready when the upload screen (or, with a library loaded,
  the track grid) renders at that URL and the version chip shows
  bottom-right.
- **Generated outputs cleaned by `rebuild.sh`:** `node_modules/.vite`,
  `dist/`, and `tsconfig.tsbuildinfo` only. It never touches `src/`.
- **Persistent data lives in the browser** (IndexedDB + localStorage), not
  on disk. To reset it, clear site data in the browser — no script does this.
- **Recovery playbook:** stale server / odd HMR → `./restart-dev.sh`; bad
  build or cache → `./rebuild.sh`; corrupt local library → clear browser
  site data and re-upload the ZIP.
- **Exposure:** local only by default. To expose on the LAN use
  `npm run dev -- --host` deliberately; there is no tunnel/operator mode.
- **Caveat:** `restart-dev.sh` and `rebuild.sh` use `pkill -f vite`, which
  kills _all_ Vite processes for the user, not just this project's. Close
  other Vite apps first, or stop the server manually.

---

## Maintainer diagnostics

**Current state (gap).** The app uses scattered `console.log` calls
(prefixed e.g. `[App]`, `[PWA]`) with no structured logger, ring buffer,
global error capture, or copy-diagnostics affordance. This does not yet meet
the AGENTS.md "Self-explaining runtime" rule.

**Target (backlog MM-2 / MM-3), Tier 1:**

- A single `logger` (debug / info / warn / error) that writes to the console
  **and** a bounded in-memory ring buffer (last N entries, oldest evicted).
- `window` `error` + `unhandledrejection` hooks funnel into the logger so
  nothing fails silently.
- A **dev-only** "copy diagnostics" control (UI-STANDARDS → "Diagnostics
  affordance") copies a redacted bundle: app version/build, current view,
  recent log entries, uncaught errors, user agent + viewport, timestamp.
- **Redaction is mandatory** — never log or copy secrets, tokens, cookies,
  raw storage, or PII. (No auth/PII exists today, but the rule stands.)
- **Gating:** dev-only by default; any production exposure needs an explicit
  flag plus a redaction review.
- Optional: Vite `server.forwardConsole` to surface browser runtime events
  in the dev-server console for the coding agent.

---

## Build system

- **Bundler:** Vite 6 (Rollup under the hood).
- **Entry:** `index.html` → `src/main.tsx`.
- **Output:** `dist/` — **read-only**, regenerated by `npm run build`. Never
  hand-edit.
- **Base path:** `/Marcacao-Mestre/` (set in `vite.config.ts`) so assets
  resolve under the GitHub Pages subpath.
- **Static files:** `public/` is copied verbatim (manifest, service worker,
  icons).
- **Type-check:** `tsc -b` runs before the Vite build (`npm run build`).

---

## Version management

- **Source of truth:** `version.json` (`{ major, minor, build }`).
- **Injection:** `vite.config.ts` reads it and defines
  `import.meta.env.VITE_APP_VERSION` (`major.minor.build`), shown in the
  bottom-right version chip.
- **Bump rule:** `rebuild.sh` increments `build` automatically. Bump `major`
  / `minor` by editing `version.json` deliberately.

---

## App variants

One codebase builds more than one app, picked by Vite's `--mode`:

| Variant | Mode | Web path | Public folder | Root component |
| --- | --- | --- | --- | --- |
| Marcação Mestre | (default) | `/Marcacao-Mestre/` | `public/` | `src/App.tsx` |
| Carnarvon Choir Concert Cues | `carnarvon` | `/Marcacao-Mestre/carnarvon/` | `variants/carnarvon/public/` | `src/cue/CueApp.tsx` |

- The `VARIANTS` table in `vite.config.ts` sets each variant's base path,
  public folder, output folder and HTML title; `index.html` uses `%APP_*%`
  placeholders filled from it. `import.meta.env.VITE_APP_VARIANT` tells
  `src/main.tsx` which root component to render.
- Each variant has its own `manifest.json`, `sw.js` and icon in its public
  folder. Both apps share one web origin, so storage names must differ
  (choir: `carnarvon-theme`, `carnarvon-tracks-v*`, `carnarvon-shell-v*`).
- Choir tracks: `variants/carnarvon/public/tracks/`, listed in
  `src/cue/songs.ts`. Changing a track → bump `TRACKS_VERSION` there.

---

## Deployment

- **Target:** GitHub Pages — `https://djdaojones.github.io/Marcacao-Mestre/`
  (choir variant at `…/Marcacao-Mestre/carnarvon/`).
- **Canonical pipeline:** a push to `main` triggers
  `.github/workflows/deploy.yml` (Node 20 → `npm ci` → `npm run build:all` →
  upload `dist/` → deploy). `./deploy.sh "message"` builds, commits, and
  pushes to trigger it.
- **Legacy/alternative:** `npm run deploy` publishes `dist/` via `gh-pages`.
  Do not mix the two; prefer the Actions pipeline (backlog: consolidate).
- **Verify after deploy:** load the Pages URL, confirm the version chip
  matches the shipped build, upload a library, and play a track.

---

## Utility scripts

- `restart-dev.sh` — kill any `vite` process and restart the dev server.
- `rebuild.sh` — clear caches, bump the build number, build, restart dev.
- `deploy.sh "msg"` — build, then `git add/commit/push` to trigger the Pages
  deploy.

Note: both restart scripts use `pkill -f vite` (kills all Vite processes for
the user).

---

## Configuration strategy

- **Design tokens / colours:** `src/index.css` (`--cap-*`) +
  `tailwind.config.js`.
- **App defaults:** `DEFAULT_SETTINGS` in `src/App.tsx` (transition mode,
  target BPM, mix bars, duck, auto-advance).
- **Build / runtime config:** `vite.config.ts` (base path, version inject,
  dev headers, `@` alias).
- **PWA config:** `public/manifest.json`.
- **Version:** `version.json`.
- User-facing settings live in the ControlBar UI and persist via localStorage
  — see the persistence checklist in `AGENTS.md`.

---

## Editor config

No `.editorconfig` at the project root yet. A starter is available at
`pm_skills/scaffold/.editorconfig` — copy it to the root to enforce indent,
encoding, and final-newline rules. Code style today: 2-space indent, single
quotes, semicolons (see `pm_skills/project/conventions.md`).

---

## Files agents must not hand-edit

- `dist/` — build output (regenerated by Vite).
- `node_modules/` — installed packages.
- `package-lock.json` — managed by npm.
- `tsconfig.tsbuildinfo` — TypeScript build cache.
- `version.json` — bumped by `rebuild.sh` (edit deliberately for major/minor).
- `Archive*.zip`, `public/Archive.zip` — large gitignored music archives.
