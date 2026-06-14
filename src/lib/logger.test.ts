import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  createLogger,
  getLogBuffer,
  clearLogBuffer,
  getDiagnostics,
  formatDiagnostics,
} from './logger';

beforeEach(() => {
  clearLogBuffer();
  // Silence the console sink so test output stays clean.
  vi.spyOn(console, 'debug').mockImplementation(() => {});
  vi.spyOn(console, 'info').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('ring buffer', () => {
  it('records entries with scope, level, and message', () => {
    const log = createLogger('Test');
    log.info('hello', { n: 1 });
    const buffer = getLogBuffer();
    expect(buffer).toHaveLength(1);
    expect(buffer[0]).toMatchObject({ scope: 'Test', level: 'info', message: 'hello' });
    expect(buffer[0].data).toEqual({ n: 1 });
  });

  it('evicts the oldest entries beyond capacity', () => {
    const log = createLogger('Test');
    for (let i = 0; i < 400; i++) log.debug(`entry-${i}`);
    const buffer = getLogBuffer();
    expect(buffer.length).toBeLessThanOrEqual(250);
    // Most recent entry is preserved.
    expect(buffer[buffer.length - 1].message).toBe('entry-399');
    // Oldest entries were dropped.
    expect(buffer.some(e => e.message === 'entry-0')).toBe(false);
  });
});

describe('getDiagnostics', () => {
  it('captures the current view and recent logs', () => {
    const log = createLogger('Test');
    log.warn('something happened');
    const diag = getDiagnostics({ view: 'player' });
    expect(diag.view).toBe('player');
    expect(diag.app).toBe('Marcação Mestre');
    expect(diag.recentLogs.some(e => e.message === 'something happened')).toBe(true);
  });

  it('collects errors into uncaughtErrors', () => {
    const log = createLogger('Test');
    log.error('boom');
    const diag = getDiagnostics();
    expect(diag.uncaughtErrors.some(e => e.message === 'boom')).toBe(true);
  });

  it('redacts emails, tokens, and long hex from copied output', () => {
    const log = createLogger('Test');
    log.info('user a@example.com token=supersecretvalue', {
      hash: '0123456789abcdef0123456789abcdef',
    });
    const diag = getDiagnostics();
    const entry = diag.recentLogs.find(e => e.message.includes('user'))!;
    expect(entry.message).not.toContain('a@example.com');
    expect(entry.message).toContain('[redacted-email]');
    expect(entry.message).toContain('token=[redacted]');
    expect(JSON.stringify(entry.data)).toContain('[redacted-hex]');
  });

  it('formatDiagnostics returns valid JSON', () => {
    createLogger('Test').info('x');
    expect(() => JSON.parse(formatDiagnostics())).not.toThrow();
  });
});
