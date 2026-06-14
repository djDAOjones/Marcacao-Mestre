import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  saveSession,
  restoreSession,
  appendHistory,
  clearSession,
  type HistoryEntry,
} from './sessionPersistence';
import { getLogBuffer, clearLogBuffer } from './logger';
import { makeTrack, makeQueueItem } from '../test/factories';

// --- In-memory localStorage stub (node has none) -----------------------------
class MemoryStorage {
  private store = new Map<string, string>();
  getItem(key: string): string | null {
    return this.store.has(key) ? this.store.get(key)! : null;
  }
  setItem(key: string, value: string): void {
    this.store.set(key, String(value));
  }
  removeItem(key: string): void {
    this.store.delete(key);
  }
  clear(): void {
    this.store.clear();
  }
  key(index: number): string | null {
    return Array.from(this.store.keys())[index] ?? null;
  }
  get length(): number {
    return this.store.size;
  }
}

beforeEach(() => {
  vi.stubGlobal('localStorage', new MemoryStorage());
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const LIB = 'lib-1';

describe('saveSession / restoreSession round-trip', () => {
  it('persists and rehydrates the queue, current track, and history', () => {
    const a = makeTrack('a');
    const b = makeTrack('b');
    const queue = [makeQueueItem('q1', a), makeQueueItem('q2', b)];
    const history: HistoryEntry[] = [{ trackId: 'a', trackName: 'a', playedAt: 1 }];

    saveSession(LIB, queue, 'a', history);
    const restored = restoreSession(LIB, [a, b]);

    expect(restored).not.toBeNull();
    expect(restored!.queue.map(i => i.track.id)).toEqual(['a', 'b']);
    expect(restored!.queue[0].settings).toEqual({ transitionMode: 'mix', targetBpm: 120 });
    expect(restored!.currentTrackId).toBe('a');
    expect(restored!.history).toEqual(history);
  });

  it('drops queued items whose track no longer exists in the library', () => {
    const a = makeTrack('a');
    const b = makeTrack('b');
    saveSession(LIB, [makeQueueItem('q1', a), makeQueueItem('q2', b)], null, []);

    // Restore with only track `a` present.
    const restored = restoreSession(LIB, [a]);
    expect(restored!.queue.map(i => i.track.id)).toEqual(['a']);
  });

  it('returns null when nothing is saved for the library', () => {
    expect(restoreSession('unknown-lib', [])).toBeNull();
  });

  it('returns null and records a warning on corrupt JSON', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    clearLogBuffer();
    localStorage.setItem('mm-session-lib-1', '{not valid json');
    expect(restoreSession(LIB, [])).toBeNull();
    const warned = getLogBuffer().some(e => e.scope === 'Session' && e.level === 'warn');
    expect(warned).toBe(true);
  });
});

describe('clearSession', () => {
  it('removes a saved session', () => {
    const a = makeTrack('a');
    saveSession(LIB, [makeQueueItem('q1', a)], 'a', []);
    clearSession(LIB);
    expect(restoreSession(LIB, [a])).toBeNull();
  });
});

describe('appendHistory', () => {
  it('appends an entry immutably', () => {
    const original: HistoryEntry[] = [];
    const updated = appendHistory(original, makeTrack('a', 120, 'Track A'));
    expect(original).toHaveLength(0);
    expect(updated).toHaveLength(1);
    expect(updated[0]).toMatchObject({ trackId: 'a', trackName: 'Track A' });
  });

  it('trims history to the 200-entry maximum, dropping the oldest', () => {
    let history: HistoryEntry[] = Array.from({ length: 200 }, (_, i) => ({
      trackId: `t${i}`,
      trackName: `t${i}`,
      playedAt: i,
    }));
    history = appendHistory(history, makeTrack('newest'));
    expect(history).toHaveLength(200);
    expect(history[0].trackId).toBe('t1'); // 't0' evicted
    expect(history[history.length - 1].trackId).toBe('newest');
  });
});
