import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import tseslint from 'typescript-eslint';

/**
 * ESLint flat config (ESLint 9 + typescript-eslint 8).
 *
 * Scopes:
 *   - App + test source (`src/**` TypeScript): typescript-eslint recommended,
 *     react-hooks rules, and the react-refresh guard.
 *   - Node-context config files (vite/vitest/tailwind/postcss/eslint): Node
 *     globals so `__dirname`/`process` are not flagged.
 *   - Service workers (`public/sw.js` and each app variant's sw.js under
 *     `variants/`): service-worker + browser globals.
 */
export default tseslint.config(
  { ignores: ['dist', 'node_modules', 'pm_skills'] },

  // ── App + test source (TypeScript / TSX) ──────────────────────────────────
  {
    files: ['**/*.{ts,tsx}'],
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    languageOptions: {
      ecmaVersion: 2022,
      globals: { ...globals.browser },
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': [
        'warn',
        { allowConstantExport: true },
      ],
      // Keep all logging behind the single logger sink (src/lib/logger.ts,
      // which disables this rule locally). Scattered console.* is flagged.
      'no-console': 'warn',
      // Allow intentionally-unused identifiers when prefixed with `_`.
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          caughtErrorsIgnorePattern: '^_',
        },
      ],
    },
  },

  // ── Node-context config files ─────────────────────────────────────────────
  {
    files: ['*.config.{js,ts}', 'vite.config.ts', 'vitest.config.ts'],
    extends: [js.configs.recommended],
    languageOptions: {
      globals: { ...globals.node },
    },
  },

  // ── Service worker (browser worker context, plain JS) ─────────────────────
  {
    files: ['public/sw.js', 'variants/*/public/sw.js'],
    extends: [js.configs.recommended],
    languageOptions: {
      globals: { ...globals.serviceworker, ...globals.browser },
    },
  },
);
