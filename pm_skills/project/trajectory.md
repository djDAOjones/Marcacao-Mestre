# Trajectory

<!-- Shipped-work narrative. The story of what changed over time, in chunks. -->
<!-- Warm tier. Agents do NOT auto-read this every task. Read it on demand:
     during roadmap-refactor.md, release.md, or when reconstructing what
     already shipped. See AGENTS.md -> "Before every task". -->
<!-- Compress on ship. One line per item: the outcome, not the implementation.
     The WHY lives in decision-log.md; the per-file roles live in file-map.md.
     Never paste a decision-log entry in here. A pointer is enough. -->
<!-- Keep every shipped ID individually greppable: start each line with the
     item ID. When one line covers a group of related sub-items, spell out
     each ID (e.g. WL-19a, WL-19b, ... WL-19h) rather than a range, so an
     ID-level reconcile can find them all. -->
<!-- Structure: newest phase/milestone at the top. Group items by the phase or
     milestone they belong to, with a one-line Outcome per phase. -->
<!-- Budget: see AGENTS.md -> "Memory size budgets". Over budget -> prune-memory.md
     moves the oldest phases to archive/trajectory/trajectory-NNNN-<range>.md and
     adds a row to archive/INDEX.md. Archives are append-only; never rewrite. -->

## Phase 1 — Code-quality hardening (2026-06-14)

Outcome: first agent-driven improvement pass on the v0.1.x baseline — added
the missing test/lint safety net and the self-explaining-runtime plumbing, plus
two latent bug fixes. All green: 53 tests, 0 lint errors, production build.

- MM-1 — Vitest + 53 unit tests over the pure modules (`beatScheduler`,
  `queueManager`, `midiParser`, `tempoGrouping`, `sessionPersistence`,
  `logger`); dedicated `vitest.config.ts`.
- MM-2 — single structured logger (`src/lib/logger.ts`): scoped loggers,
  250-entry ring buffer, global error/rejection capture; all `console.*`
  routed through it and guarded by an `no-console` lint rule.
- MM-3 — dev-only redacted "copy diagnostics" button wired to the toast system.
- Tooling — added the `eslint.config.js` the `lint` script already assumed.
- Bugfix — session save now actually persists (debounce no longer reset by the
  15fps poll); `TrackButton` `React.memo` restored (stable grid callbacks).
- Cleanup — removed dead exports in `midiParser`, a no-op effect in
  `QueuePanel`, and a stale ref-in-cleanup warning.

See decision-log 2026-06-14 (two entries) for the why.

## Phase 0 — Pre-pm-skills baseline (v0.1.17, 2026-06-14)

The app was already built before pm-skills was installed. Shipped surface at
adoption (reconstructed from the App Spec + code, not individually ID'd):

- Library upload (ZIP → manifest + MIDI parse → IndexedDB), BPM-grouped
  track grid, single/double/triple-click cueing.
- Dual-deck engine: MIX (2-bar quantised crossfade + tempo slide) and CUT
  (bar-aligned), pitch preserved via SoundTouch.
- Tempo lock, duck, pause/rewind, auto-advance by tempo; queue + history
  panel; bottom transport/scrub bar; light/dark theme.
- PWA (service worker, manifest, install), session persistence, tablet
  layout + resolution warning.

Outcome: a working, deployed Capoeira DJ PWA at v0.1.17, with pm-skills
memory initialised on top of it. See decision-log 2026-06-14.
