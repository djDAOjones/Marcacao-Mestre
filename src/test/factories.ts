/**
 * Test factories — small builders for the shared data model.
 * Used by the Vitest unit suites for the pure `lib/` modules.
 */

import type { BeatMap, Track, QueueItem } from '../types';

export function makeBeatMap(
  bpm = 120,
  opts: { numerator?: number; denominator?: number; ticksPerBeat?: number } = {},
): BeatMap {
  return {
    timeSignature: {
      numerator: opts.numerator ?? 4,
      denominator: opts.denominator ?? 4,
    },
    tempoEvents: [{ tick: 0, bpm, timeSeconds: 0 }],
    ticksPerBeat: opts.ticksPerBeat ?? 480,
  };
}

export function makeTrack(id: string, bpm = 120, name = id): Track {
  return { id, name, beatMap: makeBeatMap(bpm), duration: 180 };
}

export function makeQueueItem(id: string, track: Track): QueueItem {
  return {
    id,
    track,
    settings: { transitionMode: 'mix', targetBpm: 120 },
    queuedAt: 0,
  };
}
