/**
 * Setlist for Carnarvon Choir Concert Cues — the songs, in running order.
 *
 * Audio files live in `variants/carnarvon/public/tracks/` and are served at
 * `<base>/tracks/<file>`. To change a song: replace the file, update this
 * list, and bump TRACKS_VERSION so devices that already saved the old audio
 * for offline use download the new one.
 */

export interface Song {
  /** Number shown on the button (also the keyboard shortcut). */
  number: number;
  title: string;
  /** File name inside the variant's public/tracks folder. */
  file: string;
}

/** Bump when any track file changes, to refresh every device's offline copy. */
export const TRACKS_VERSION = 2; // 2: leading silence trimmed (2026-11-27)

export const SONGS: Song[] = [
  { number: 1, title: 'It Was On A Starry Night', file: '1-it-was-on-a-starry-night.mp3' },
  { number: 2, title: 'Love Shone Down', file: '2-love-shone-down.mp3' },
  { number: 3, title: 'Rudolph the Red-Nosed Reindeer', file: '3-rudolph-the-red-nosed-reindeer.mp3' },
  { number: 4, title: 'Walking in the Air', file: '4-walking-in-the-air.mp3' },
];
