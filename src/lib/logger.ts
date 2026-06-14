/**
 * logger.ts — Structured diagnostic logger with a bounded ring buffer.
 *
 * Single entry point for all notable runtime behaviour (AGENTS.md
 * "Self-explaining runtime"). Every log call writes to the console **and**
 * a bounded in-memory ring buffer so the most recent activity can be copied
 * into a diagnostics bundle for an AI agent (see `getDiagnostics`).
 *
 * Design:
 *   - `createLogger(scope)` returns a scoped { debug, info, warn, error }.
 *     The scope replaces the old ad-hoc `[Prefix]` strings.
 *   - `debug` is console-silent in production (still buffered) to avoid
 *     spamming the console; info/warn/error always reach the console.
 *   - Uncaught `error` + `unhandledrejection` are captured via
 *     `installGlobalErrorHandlers()` so nothing fails silently.
 *   - `getDiagnostics()` returns a **redacted** snapshot. Redaction is
 *     mandatory even though the app has no auth/PII today — never copy
 *     secrets, tokens, cookies, raw storage, or PII.
 *
 * This module is UI-free and has no app dependencies, so it is safe to
 * import from anywhere (including pure `lib/` modules and tests).
 *
 * @module logger
 */

// =============================================================================
// Types
// =============================================================================

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

/** A single buffered log entry. */
export interface LogEntry {
  /** Epoch milliseconds when the entry was recorded. */
  t: number;
  level: LogLevel;
  /** Module scope, e.g. 'DualDeck'. */
  scope: string;
  message: string;
  /** Optional structured payload (redacted when copied). */
  data?: unknown;
}

/** Scoped logger returned by {@link createLogger}. */
export interface Logger {
  debug(message: string, data?: unknown): void;
  info(message: string, data?: unknown): void;
  warn(message: string, data?: unknown): void;
  error(message: string, data?: unknown): void;
}

/** Optional context merged into a diagnostics snapshot. */
export interface DiagnosticsContext {
  /** Current app view, e.g. 'upload' | 'player'. */
  view?: string;
  /** Any extra, non-sensitive key/values to include. */
  extra?: Record<string, unknown>;
}

/** Shape of a redacted diagnostics snapshot. */
export interface Diagnostics {
  app: string;
  version: string;
  generatedAt: string;
  view: string;
  environment: {
    userAgent: string;
    language: string;
    viewport: { width: number; height: number };
    devicePixelRatio: number;
    online: boolean;
  };
  recentLogs: LogEntry[];
  uncaughtErrors: LogEntry[];
  extra?: Record<string, unknown>;
}

// =============================================================================
// Configuration
// =============================================================================

/** Maximum log entries retained in the ring buffer (oldest evicted). */
const RING_CAPACITY = 250;
/** Maximum uncaught errors retained separately (they are high-signal). */
const MAX_UNCAUGHT = 25;
/** How many recent logs to include in a diagnostics snapshot. */
const DIAGNOSTICS_LOG_COUNT = 120;
/** App name surfaced in the diagnostics bundle. */
const APP_NAME = 'Marcação Mestre';

/** True in the Vite dev server / test runner; false in a production build. */
const IS_DEV = import.meta.env.DEV;

// =============================================================================
// Ring buffer state (module-private)
// =============================================================================

const ring: LogEntry[] = [];
const uncaught: LogEntry[] = [];

function pushEntry(entry: LogEntry): void {
  ring.push(entry);
  if (ring.length > RING_CAPACITY) ring.splice(0, ring.length - RING_CAPACITY);
  if (entry.level === 'error') {
    uncaught.push(entry);
    if (uncaught.length > MAX_UNCAUGHT) uncaught.splice(0, uncaught.length - MAX_UNCAUGHT);
  }
}

// =============================================================================
// Console routing
// =============================================================================

/* eslint-disable no-console */
// Dispatch dynamically (look the method up on `console` at call time) rather
// than binding once at module load. This respects runtime spies/overrides of
// `console.*` — important for testing and for any host that swaps the console.
const consoleFor: Record<LogLevel, (...args: unknown[]) => void> = {
  debug: (...args) => { (console.debug ?? console.log).call(console, ...args); },
  info: (...args) => { (console.info ?? console.log).call(console, ...args); },
  warn: (...args) => { console.warn(...args); },
  error: (...args) => { console.error(...args); },
};
/* eslint-enable no-console */

function emit(level: LogLevel, scope: string, message: string, data?: unknown): void {
  pushEntry({ t: Date.now(), level, scope, message, data });

  // Debug is buffered-only in production to keep the console clean.
  if (level === 'debug' && !IS_DEV) return;

  const tag = `[${scope}]`;
  if (data !== undefined) {
    consoleFor[level](tag, message, data);
  } else {
    consoleFor[level](tag, message);
  }
}

// =============================================================================
// Public API
// =============================================================================

/**
 * Create a scoped logger. The scope is shown as `[scope]` in the console
 * and stored on every buffered entry.
 *
 * @example
 *   const log = createLogger('DualDeck');
 *   log.debug('Mix scheduled', { inSeconds: 4.2 });
 */
export function createLogger(scope: string): Logger {
  return {
    debug: (message, data) => emit('debug', scope, message, data),
    info: (message, data) => emit('info', scope, message, data),
    warn: (message, data) => emit('warn', scope, message, data),
    error: (message, data) => emit('error', scope, message, data),
  };
}

/** Return a shallow copy of the current ring buffer (oldest first). */
export function getLogBuffer(): LogEntry[] {
  return ring.slice();
}

/** Clear the ring buffer and captured errors (used by tests). */
export function clearLogBuffer(): void {
  ring.length = 0;
  uncaught.length = 0;
}

// =============================================================================
// Redaction
// =============================================================================

/** Patterns that look like secrets/PII and must never leave the app. */
const REDACTORS: Array<[RegExp, string]> = [
  // JWT-like tokens (three base64url segments)
  [/\b[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g, '[redacted-jwt]'],
  // Bearer / token / key / secret / password = value
  [/\b(bearer|token|secret|password|passwd|api[_-]?key|auth)\b\s*[:=]\s*\S+/gi, '$1=[redacted]'],
  // Email addresses
  [/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, '[redacted-email]'],
  // Long hex strings (≥ 24 chars) — likely keys/hashes
  [/\b[0-9a-fA-F]{24,}\b/g, '[redacted-hex]'],
];

/** Apply redactors to a string. */
function redactString(input: string): string {
  let out = input;
  for (const [pattern, replacement] of REDACTORS) out = out.replace(pattern, replacement);
  return out;
}

/** Redact a single log entry (message + serialised data). */
function redactEntry(entry: LogEntry): LogEntry {
  const redacted: LogEntry = {
    t: entry.t,
    level: entry.level,
    scope: entry.scope,
    message: redactString(entry.message),
  };
  if (entry.data !== undefined) {
    try {
      redacted.data = JSON.parse(redactString(JSON.stringify(entry.data)));
    } catch {
      redacted.data = '[unserialisable]';
    }
  }
  return redacted;
}

// =============================================================================
// Diagnostics snapshot
// =============================================================================

/**
 * Build a redacted diagnostics snapshot for handing to an AI agent.
 * Contains app version, current view, recent logs, uncaught errors, and
 * non-sensitive environment hints. Never includes storage, cookies, or PII.
 */
export function getDiagnostics(context: DiagnosticsContext = {}): Diagnostics {
  const env =
    typeof window !== 'undefined' && typeof navigator !== 'undefined'
      ? {
          userAgent: navigator.userAgent,
          language: navigator.language,
          viewport: { width: window.innerWidth, height: window.innerHeight },
          devicePixelRatio: window.devicePixelRatio ?? 1,
          online: navigator.onLine,
        }
      : {
          userAgent: 'n/a',
          language: 'n/a',
          viewport: { width: 0, height: 0 },
          devicePixelRatio: 1,
          online: false,
        };

  return {
    app: APP_NAME,
    version: import.meta.env.VITE_APP_VERSION ?? 'unknown',
    generatedAt: new Date().toISOString(),
    view: context.view ?? 'unknown',
    environment: env,
    recentLogs: ring.slice(-DIAGNOSTICS_LOG_COUNT).map(redactEntry),
    uncaughtErrors: uncaught.map(redactEntry),
    ...(context.extra ? { extra: context.extra } : {}),
  };
}

/** Pretty-printed JSON diagnostics suitable for the clipboard. */
export function formatDiagnostics(context: DiagnosticsContext = {}): string {
  return JSON.stringify(getDiagnostics(context), null, 2);
}

// =============================================================================
// Global error capture
// =============================================================================

let globalHandlersInstalled = false;

/**
 * Install `window.error` + `unhandledrejection` hooks that funnel uncaught
 * failures into the logger. Idempotent — safe to call once at startup.
 */
export function installGlobalErrorHandlers(): void {
  if (globalHandlersInstalled || typeof window === 'undefined') return;
  globalHandlersInstalled = true;

  const log = createLogger('window');

  window.addEventListener('error', (event: ErrorEvent) => {
    log.error(`Uncaught error: ${event.message}`, {
      source: event.filename,
      line: event.lineno,
      column: event.colno,
      stack: event.error instanceof Error ? event.error.stack : undefined,
    });
  });

  window.addEventListener('unhandledrejection', (event: PromiseRejectionEvent) => {
    const reason = event.reason;
    const message = reason instanceof Error ? reason.message : String(reason);
    log.error(`Unhandled promise rejection: ${message}`, {
      stack: reason instanceof Error ? reason.stack : undefined,
    });
  });
}
