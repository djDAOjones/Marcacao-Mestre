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
