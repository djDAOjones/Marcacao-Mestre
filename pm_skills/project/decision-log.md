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
