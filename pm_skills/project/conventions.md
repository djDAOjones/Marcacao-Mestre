# Conventions

<!-- Fill this in before or during your first implementation task. -->
<!-- Skip at init if you're not sure yet — capture conventions as they emerge. -->
<!-- Hot whole-file read. See AGENTS.md → "Memory size budgets" for limits. -->

## Code style

- TypeScript throughout. 2-space indent, single quotes, semicolons.
- Functional React components with hooks; no class components.
- `import type { … }` for type-only imports (verbatim module syntax).
- Use the `@/` alias for `src/` imports where it improves clarity.
- No formatter configured (no Prettier). Match surrounding style by hand.
- A `lint` script exists (`eslint .`) but there is **no ESLint config file**
  yet, so it currently does nothing useful — see backlog before relying on it.

## Naming

- Components: PascalCase `.tsx` (one component per file, named export).
- Hooks: `useX.ts` (camelCase, `use` prefix).
- Library/logic modules: camelCase `.ts` (`dualDeckEngine`, `beatScheduler`).
- Shared types live in `src/types/index.ts`.

## Commit messages

Conventional-style prefixes already in use: `feat:`, `ui:`, `perf:`,
`docs:`, `chore:`. Keep the subject short and imperative.

## Documentation

- `lib/` modules carry a file-level JSDoc block (purpose + architecture
  notes) and JSDoc on exported functions/classes. Keep this pattern.
- Document non-obvious audio/timing maths and the _why_ behind workarounds
  (e.g. manual position tracking in `deck.ts`, the 15 fps poll in `App.tsx`).
- Components are lighter on JSDoc; add it where props or behaviour are
  non-obvious.

## Testing

No test runner yet (backlog `MM-1`). Recommended: Vitest for the pure
modules, which are the highest-value invariants to protect:

- `beatScheduler` — downbeat / beat-position / native-BPM maths.
- `queueManager` — add / remove / reorder / shift CRUD.
- `midiParser` — tempo-track parse (happy, empty, malformed).
- `tempoGrouping` — BPM-row bucketing.
- `sessionPersistence` — queue/history save → restore round-trip.

Audio playback itself (Web Audio + SoundTouch) needs the manual gate on a
real browser/tablet; do not fake it for confidence.

## Patterns to follow

- Keep `lib/` logic UI-free; keep `beatScheduler` and `queueManager` pure.
- Route all queue/transport mutations through `dualDeckEngine` methods.
- Read transport state by polling the engine; never duplicate it in state.
- Load audio blobs from `audioBlobCache` on demand; decode one at a time.

## Patterns to avoid

- Holding all MP3 blobs in memory (breaks the iPad 5 budget).
- Changing playback rate without SoundTouch (pitch must be preserved).
- Un-quantised starts — transitions must align to a downbeat/bar.
- A second source of truth for transport/queue state outside the engine.
- Inferring tempo from audio instead of the parsed MIDI `BeatMap`.

## Tooling

- Bundler / dev server: Vite 6.
- Test runner: none yet (Vitest recommended).
- Linter: ESLint 9 + typescript-eslint declared, but no config file present.
- Formatter: none (no Prettier; no `.editorconfig` at root yet —
  `pm_skills/scaffold/.editorconfig` is available to copy).

For detailed build/dev/deploy rules, see `DEV-INFRASTRUCTURE.md`.
