import { defineConfig } from 'vitest/config';

/**
 * Dedicated Vitest config — intentionally separate from vite.config.ts.
 *
 * The app's Vite config sets `base: '/Marcacao-Mestre/'` and the React plugin,
 * which break vite-node's internal module URL resolution under a project path
 * containing spaces (the worker hangs fetching `/@vite/env`). Keeping a minimal,
 * base-less config for tests avoids that. The pure `lib/` modules under test
 * need no DOM, so the default node environment is used.
 */
export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
