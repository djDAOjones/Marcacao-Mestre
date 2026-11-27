# File Map

<!-- Add entries as files are created. One line per file. -->
<!-- Format: path — role or responsibility -->
<!-- Update when files are created, renamed, or deleted. -->
<!-- Hot whole-file read. See AGENTS.md → "Memory size budgets" for limits. -->
<!-- Map roles, not history. Move batch notes and change history to decision-log.md. -->

## Entry point

- `index.html` — HTML shell; mounts `#root`.
- `src/main.tsx` — React root; renders `App` or `CueApp` per build variant,
  registers the service worker.
- `vite.config.ts` — build config + `VARIANTS` table (one codebase, several apps).
- `src/App.tsx` — root component; wires UI to `dualDeckEngine`, polls
  transport state, owns settings + session persistence wiring.

## Core modules

- `src/lib/dualDeckEngine.ts` — singleton audio orchestrator (init,
  scheduler, transitions, transport state, auto-advance).
- `src/lib/deck.ts` — single deck (×2) via SoundTouch `PitchShifter`.
- `src/lib/beatScheduler.ts` — pure beat/bar math from a `BeatMap`.
- `src/lib/queueManager.ts` — pure queue CRUD; no audio deps.
- `src/lib/midiParser.ts` — MIDI tempo track → `BeatMap`.
- `src/lib/zipLoader.ts` — ZIP extract + manifest/MIDI parse + store.
- `src/lib/audioBlobCache.ts` — IndexedDB raw MP3 blob store.
- `src/lib/db.ts` — Dexie schema (track + library metadata).
- `src/lib/sessionPersistence.ts` — queue + history in localStorage.
- `src/lib/tempoGrouping.ts` — group tracks into BPM rows.
- `src/lib/logger.ts` — single diagnostic sink: scoped loggers, 250-entry
  ring buffer, global error capture, redacted diagnostics snapshot.
- `src/types/index.ts` — shared data model.

## UI

- `src/components/ControlBar.tsx` — transport status + live controls.
- `src/components/TrackGrid.tsx` / `TrackButton.tsx` — BPM-grouped grid.
- `src/components/QueuePanel.tsx` — upcoming queue + play history.
- `src/components/TransportBar.tsx` — bottom progress / scrub bar.
- `src/components/LibraryUpload.tsx` — ZIP upload / drag-drop.
- `src/components/HelpModal.tsx` — first-visit help + controls guide.
- `src/components/Toast.tsx` — transient status/error notifications.
- `src/components/ResolutionWarning.tsx` — min-resolution / orientation notice.
- `src/components/DiagnosticsButton.tsx` — dev-only redacted copy-diagnostics control.
- `src/hooks/useMultiClick.ts` — single/double/triple click detection.
- `src/hooks/useTheme.ts` — light/dark theme toggle (per-variant storage key).

## Carnarvon Choir Concert Cues variant

- `src/cue/CueApp.tsx` — one-screen choir cue player UI (song buttons, Pause/Stop).
- `src/cue/useCuePlayer.ts` — single `<audio>` playback hook; no tempo/beat logic.
- `src/cue/trackCache.ts` — offline track store (Cache Storage → blob URLs).
- `src/cue/cueLogic.ts` — pure helpers (time format, up-next, key mapping).
- `src/cue/songs.ts` — the setlist + `TRACKS_VERSION`.
- `variants/carnarvon/public/` — choir manifest, `sw.js`, icon, `tracks/*.mp3`.

## Styles and tokens

- `src/index.css` — Tailwind layers + `--cap-*` design tokens (light/dark).
- `tailwind.config.js` — maps `--cap-*` vars to `cap.*` Tailwind colours.
- `postcss.config.js` — Tailwind + autoprefixer.

## Config and constants

- `version.json` — `major.minor.build`; injected via Vite `define`.
- `src/types/soundtouchjs.d.ts`, `src/vite-env.d.ts` — type shims.
- `public/manifest.json` — PWA manifest. `public/sw.js` — service worker.

## Tests

- `vitest.config.ts` — dedicated minimal Vitest config (node env, no `base`
  or React plugin — avoids a vite-node hang on this space-containing path).
- `src/test/factories.ts` — builders for `BeatMap` / `Track` / `QueueItem`.
- `src/lib/*.test.ts` — unit suites for the pure modules: `beatScheduler`,
  `queueManager`, `midiParser`, `tempoGrouping`, `sessionPersistence`, `logger`.

## Build and tooling

- `vite.config.ts` — Vite config (base `/Marcacao-Mestre/`, version inject).
- `eslint.config.js` — ESLint flat config (TS + react-hooks/refresh, `no-console`).
- `tsconfig.json` — TypeScript config.
- `restart-dev.sh` — kill + restart Vite dev server.
- `rebuild.sh` — clear caches, bump build number, build, restart.
- `deploy.sh` — build, commit, push (triggers GitHub Actions deploy).
- `.github/workflows/deploy.yml` — GitHub Pages deploy pipeline.
