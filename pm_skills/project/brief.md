# Project Brief

<!-- Hot whole-file read. See AGENTS.md → "Memory size budgets" for limits. -->

## What are we building?

**Marcação Mestre** — a browser-based, beat-matched grid music player for
Capoeira classes and rodas. Instructors press large track buttons; the
dual-deck audio engine handles beat-aligned cueing, pitch-preserved tempo
matching, and automatic crossfades. The mental model is a _beat-aware music
switcher_, not a DAW or DJ deck: the user presses buttons, the system makes
it sound right.

## Who is it for?

Capoeira instructors / mestres and practitioners running live classes and
rodas. Novice-friendly, live-use; no DJ expertise assumed. Tablet-first.

## Platform and deployment

Client-side Progressive Web App (installable, offline after first load).
No backend — all audio and beat maps stored locally in the browser. Built
with Vite, deployed to GitHub Pages at `/Marcacao-Mestre/`. Target devices:
older tablets (iPad 5 / Android) and desktop browsers, landscape, 1024×768
minimum.

## Core features (v1)

- **Library upload** — a single ZIP (`manifest.json` + `.mp3` audio +
  `.mid` beat maps) extracted, parsed, and stored locally.
- **BPM-grouped track grid** — tracks arranged into tempo rows; single /
  double / triple click to queue, queue-next, or mix immediately.
- **Dual-deck transitions** — MIX (2-bar quantised crossfade with tempo
  slide) and CUT (bar-aligned switch); pitch always preserved.
- **Live controls** — tempo lock to a target BPM, duck, pause/rewind,
  auto-advance by ascending/descending tempo.
- **Queue + history panel**, session persistence across reload, PWA offline.

## Constraints

- Must run on an iPad 5's ~1 GB Safari budget with 30+ track libraries —
  audio blobs live in IndexedDB, never all in RAM.
- Pitch is always preserved during tempo changes (SoundTouchJS).
- Minimal controls, safe defaults, no expert DJ terminology.
- React + TypeScript + Vite + TailwindCSS; minimal runtime dependencies.

## Out of scope (for now)

Automatic beat detection (beat maps are pre-authored in Logic Pro),
key/harmonic matching, waveform display, more than two decks, expert DJ
controls (EQ, loops, cue points), and any backend / cloud storage.

## Open questions

- Carbon Design System (the pm-skills default) vs the existing `--cap-*`
  Capoeira palette — not yet reconciled. See `UI-STANDARDS.md`.
- No automated test runner yet (only ESLint).
- Two deploy paths exist (GitHub Actions and the `npm run deploy` gh-pages
  script); one should be made canonical.
