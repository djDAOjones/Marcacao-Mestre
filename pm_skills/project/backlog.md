# Backlog

<!-- Generated during project initialization. Edit freely. -->
<!-- OPEN WORK ONLY. Status: [ ] todo  [~] in progress  [-] cut. -->
<!-- Shipped work does NOT stay here. On ship: add one line to
     trajectory.md (the outcome) + an entry to decision-log.md (the why),
     then remove the item from this file. There is no Completed section. -->
<!-- Hot sectional. Agents read the Active section only by default. -->
<!-- See AGENTS.md → "Memory size budgets" for limits; run
     roadmap-refactor.md when the queue drifts into dated rounds. -->

## Active

<!-- The app is already built (v0.1.x baseline; see trajectory.md). The
     items below are open work: framework alignment + known spec gaps. -->

### Current milestone — stabilise & align with pm-skills

- [ ] **MM-1 Stand up a test runner** [spike]
  Intent: add Vitest and cover the pure modules first.
  Done when: `npm test` runs and tests `beatScheduler` downbeat math,
  `queueManager` CRUD, and `midiParser` happy/empty/error.
- [ ] **MM-2 Structured diagnostic logger**
  Intent: replace scattered `console.log` with one logger + bounded ring
  buffer + global `error`/`unhandledrejection` capture.
  Done when: notable runtime events route through it; uncaught errors land
  in the buffer. (AGENTS.md → "Self-explaining runtime".)
- [ ] **MM-3 Dev-only copy-diagnostics affordance**
  Intent: a redacted "copy diagnostics" control per UI-STANDARDS.
  Done when: a dev-only button copies a redacted bundle (version, view,
  recent logs, errors) with copy feedback.
- [ ] Consolidate deploy — remove or document the redundant `npm run deploy`
  (gh-pages) path vs the GitHub Actions workflow.

### Next milestone — UX & robustness

- [ ] **MM-4 Reconcile the design system** [sign-off]
  Intent: decide Carbon adoption vs keeping the `--cap-*` palette.
  Done when: `UI-STANDARDS.md` describes the real, agreed token system.
- [ ] Queue drag-to-reorder on touch, with a keyboard/tap alternative.
- [ ] IndexedDB storage-quota check with a user warning near the limit.
- [ ] Verify PWA offline + service-worker update flow on a real tablet.

### Icebox

- Rubberband WASM stretch engine (desktop, higher quality) — App Spec v2.
- Edit per-queue-item transition settings in the queue panel.
- Multiple libraries: manage / switch without re-upload.

<!-- Deferred but worth keeping (post-triage). Needs a decision to
     reactivate. Promote into Current/Next when committed. -->

<!-- Ticket grammar: quick items stay one line. Non-trivial or sign-off
     items add two lines so intent survives compression:
       - **ID Short title** [flags]
         Intent: the outcome wanted.
         Done when: the acceptance condition.
     Add optional Scope:/Risks: lines only for sign-off items. -->
