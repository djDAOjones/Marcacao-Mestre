/**
 * Pure helpers for the choir cue player (no DOM, unit-tested).
 */

export type PlayState = 'stopped' | 'playing' | 'paused';

/** Format seconds as m:ss. */
export function formatTime(seconds: number): string {
  if (!isFinite(seconds) || seconds < 0) return '0:00';
  const whole = Math.floor(seconds);
  const m = Math.floor(whole / 60);
  const s = whole % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

/**
 * Which song to highlight as "Up next" while nothing is playing:
 * the one after the last song played, or the first song before the show
 * starts. Null once the last song has been played.
 */
export function nextUpIndex(lastPlayedIndex: number | null, songCount: number): number | null {
  if (songCount <= 0) return null;
  if (lastPlayedIndex === null) return 0;
  const next = lastPlayedIndex + 1;
  return next < songCount ? next : null;
}

/** Maps a key press to a song index for number-key shortcuts (1 → 0), or null. */
export function songIndexForKey(key: string, songCount: number): number | null {
  if (!/^[1-9]$/.test(key)) return null;
  const index = Number(key) - 1;
  return index < songCount ? index : null;
}
