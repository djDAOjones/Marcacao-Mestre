import { describe, it, expect } from 'vitest';
import {
  getBeatPositionAtTime,
  getNextDownbeat,
  getTimeUntilNextDownbeat,
  getBarDurationAtBpm,
  getNativeBpm,
} from './beatScheduler';
import { makeBeatMap } from '../test/factories';

describe('getNativeBpm', () => {
  it('returns the first tempo event BPM', () => {
    expect(getNativeBpm(makeBeatMap(128))).toBe(128);
  });

  it('defaults to 120 when there are no tempo events', () => {
    const map = makeBeatMap();
    map.tempoEvents = [];
    expect(getNativeBpm(map)).toBe(120);
  });
});

describe('getBarDurationAtBpm', () => {
  it('computes one 4/4 bar at 120 BPM as 2 seconds', () => {
    expect(getBarDurationAtBpm(makeBeatMap(120), 120)).toBe(2);
  });

  it('uses the time-signature numerator (3/4 at 120 BPM = 1.5s)', () => {
    expect(getBarDurationAtBpm(makeBeatMap(120, { numerator: 3 }), 120)).toBe(1.5);
  });

  it('scales with BPM', () => {
    expect(getBarDurationAtBpm(makeBeatMap(140), 140)).toBeCloseTo(4 * (60 / 140), 6);
  });
});

describe('getBeatPositionAtTime (120 BPM, 4/4)', () => {
  const map = makeBeatMap(120);

  it('is bar 1, beat 1 at t=0', () => {
    expect(getBeatPositionAtTime(map, 0)).toMatchObject({ bar: 1, beat: 1, fraction: 0 });
  });

  it('advances to beat 2 after one beat (0.5s)', () => {
    expect(getBeatPositionAtTime(map, 0.5)).toMatchObject({ bar: 1, beat: 2 });
  });

  it('reports a half-beat fraction mid-beat', () => {
    const pos = getBeatPositionAtTime(map, 0.75);
    expect(pos.bar).toBe(1);
    expect(pos.beat).toBe(2);
    expect(pos.fraction).toBeCloseTo(0.5, 6);
  });

  it('rolls over to bar 2 after one bar (2s)', () => {
    expect(getBeatPositionAtTime(map, 2)).toMatchObject({ bar: 2, beat: 1 });
  });

  it('honours an explicit effectiveBpm override', () => {
    // At 60 BPM a beat is 1s, so t=1 → beat 2.
    expect(getBeatPositionAtTime(map, 1, 60)).toMatchObject({ bar: 1, beat: 2 });
  });
});

describe('getNextDownbeat (120 BPM, 4/4 → 2s bars)', () => {
  const map = makeBeatMap(120);

  it('returns the first bar line after t=0', () => {
    expect(getNextDownbeat(map, 0)).toEqual({ timeSeconds: 2, bar: 2 });
  });

  it('quantises a mid-bar time up to the next bar line', () => {
    expect(getNextDownbeat(map, 1.5).timeSeconds).toBe(2);
  });

  it('moves to the following bar exactly on a bar line', () => {
    expect(getNextDownbeat(map, 2).timeSeconds).toBe(4);
  });
});

describe('getTimeUntilNextDownbeat', () => {
  it('returns the remaining seconds to the next bar line', () => {
    expect(getTimeUntilNextDownbeat(makeBeatMap(120), 1.5)).toBeCloseTo(0.5, 6);
  });
});
