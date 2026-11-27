import { describe, it, expect } from 'vitest';
import { formatTime, nextUpIndex, songIndexForKey } from './cueLogic';

describe('formatTime', () => {
  it('formats minutes and padded seconds', () => {
    expect(formatTime(0)).toBe('0:00');
    expect(formatTime(148.08)).toBe('2:28');
    expect(formatTime(250.9)).toBe('4:10');
  });

  it('treats invalid values as zero', () => {
    expect(formatTime(NaN)).toBe('0:00');
    expect(formatTime(Infinity)).toBe('0:00');
    expect(formatTime(-3)).toBe('0:00');
  });
});

describe('nextUpIndex', () => {
  it('highlights the first song before anything has played', () => {
    expect(nextUpIndex(null, 4)).toBe(0);
  });

  it('highlights the song after the last one played', () => {
    expect(nextUpIndex(0, 4)).toBe(1);
    expect(nextUpIndex(2, 4)).toBe(3);
  });

  it('highlights nothing after the final song', () => {
    expect(nextUpIndex(3, 4)).toBeNull();
  });

  it('handles an empty setlist', () => {
    expect(nextUpIndex(null, 0)).toBeNull();
  });
});

describe('songIndexForKey', () => {
  it('maps number keys to song indexes', () => {
    expect(songIndexForKey('1', 4)).toBe(0);
    expect(songIndexForKey('4', 4)).toBe(3);
  });

  it('ignores keys beyond the setlist and non-number keys', () => {
    expect(songIndexForKey('5', 4)).toBeNull();
    expect(songIndexForKey('0', 4)).toBeNull();
    expect(songIndexForKey(' ', 4)).toBeNull();
    expect(songIndexForKey('a', 4)).toBeNull();
  });
});
