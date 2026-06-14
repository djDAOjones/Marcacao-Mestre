# Decision Log

<!-- Append new decisions at the top. Don't edit old entries. -->
<!-- Use this during the design phase of each task to record what you chose and why. -->
<!-- Hot sectional. Agents read the latest 10 entries by default. -->
<!-- Keep each entry tight: Decision / Rationale / Alternatives, not an essay.
     The live log is budgeted by WORDS as well as entry count (see AGENTS.md
     → "Memory size budgets"), so verbose entries trip a prune sooner. -->
<!-- This is the home of the WHY. The backlog/trajectory only point here;
     never paste an entry's prose into those files. -->
<!-- Append-only: when archiving, move entries verbatim. Never rewrite. -->

## 2026-06-14 — Code-quality hardening: logger, diagnostics, ESLint, Vitest (MM-1/2/3)

**Decision:** Shipped MM-2 (one structured logger, `src/lib/logger.ts`, with a
250-entry ring buffer, dynamic `console.*` dispatch, and global
`error`/`unhandledrejection` capture), MM-3 (a dev-only redacted "copy
diagnostics" button wired to the toast system), and MM-1 (Vitest + 53 unit
tests over the pure modules). Also added the `eslint.config.js` (flat config)
that the existing `lint` script already assumed, with `no-console: warn` so the
logger stays the only console sink.

**Rationale:** Satisfies the "self-explaining runtime" invariant. Routing every
`console.*` through one sink plus an `no-console` lint guard prevents
regression. Tests cover the riskiest pure logic (beat math, queue CRUD, MIDI
parse, tempo grouping, session persistence, logger redaction) with no DOM
dependency.

**Alternatives considered:** Third-party logging libs — rejected (zero runtime
dependency policy). jsdom test env — unnecessary; pure modules run in node.

**Link:** trajectory Phase 1.

## 2026-06-14 — Two runtime bug fixes + Vitest config kept separate

**Decision:** Fixed two latent bugs found during review: (1) the debounced
session-save effect depended on `transportState.queue`, a fresh array on every
~15fps poll, so the 500ms timer reset each tick and never fired — now keyed on a
stable queue signature + current-track id, with the live queue read through a
ref; (2) `TrackButton`'s `React.memo` was defeated by inline callbacks recreated
each render — `TrackGrid` now passes stable `useCallback` handlers that receive
the track. Kept a dedicated minimal `vitest.config.ts` separate from
`vite.config.ts`.

**Rationale:** Both bugs silently degraded behaviour (no session restore; every
button re-rendering each poll). The Vitest config must omit
`base: '/Marcacao-Mestre/'` and the React plugin — with them, vite-node hangs
fetching `/@vite/env` under this space-containing project path. A separate
minimal config is the fix.

**Alternatives considered:** Inline `test` block in `vite.config.ts` — caused the
hang. Per-line `eslint-disable` for the unused `_detail` param — instead
configured `no-unused-vars` to ignore `_`-prefixed names.

**Link:** trajectory Phase 1.

## 2026-06-14 — Installed pm-skills and initialised project memory

**Decision:** Adopt the pm-skills framework (v2.4.0) on the existing
Marcação Mestre codebase. Copied `pm_skills/` and the `AGENTS.md`,
`UI-STANDARDS.md`, `DEV-INFRASTRUCTURE.md` contracts to the root, and
populated every project-memory file by reading the existing code instead of
running the interactive interview.

**Rationale:** The app is already substantially built, so deriving memory
from source keeps it accurate. Captured the real architecture (singleton
`dualDeckEngine` + polling, IndexedDB blob cache, MIDI-driven beat maps) as
hard invariants.

**Notable gaps recorded (not changed during init):**

- The UI uses a `--cap-*` token system, not Carbon (the framework default).
  Logged as backlog MM-4 (sign-off) rather than forcing Carbon.
- No test runner, and no ESLint config file despite the `lint` script.
- Two deploy paths (GitHub Actions + `npm run deploy`); Actions is treated
  as canonical.

**Alternatives considered:** Running the `init.md` Q&A interview — skipped
because the codebase already answers most of it.
