import { describe, it, expect } from 'vitest';
import { groupTracksByTempo, getTrackBpm } from './tempoGrouping';
import { makeTrack } from '../test/factories';

describe('groupTracksByTempo', () => {
  it('returns an empty array for no tracks', () => {
    expect(groupTracksByTempo([])).toEqual([]);
  });

  it('collapses tracks with the same BPM into a single row', () => {
    const rows = groupTracksByTempo([makeTrack('a', 120), makeTrack('b', 120)], 5);
    expect(rows).toHaveLength(1);
    expect(rows[0].label).toBe('120 BPM');
    expect(rows[0].tracks).toHaveLength(2);
  });

  it('splits a spread of BPMs into roughly equal rows', () => {
    const tracks = [80, 90, 100, 110, 120, 130].map((bpm, i) => makeTrack(`t${i}`, bpm));
    const rows = groupTracksByTempo(tracks, 3);
    expect(rows).toHaveLength(3);
    expect(rows.map(r => r.tracks.length)).toEqual([2, 2, 2]);
    expect(rows[0].label).toBe('80–90 BPM');
    expect(rows[2].label).toBe('120–130 BPM');
  });

  it('sorts tracks by ascending BPM regardless of input order', () => {
    const rows = groupTracksByTempo([makeTrack('fast', 140), makeTrack('slow', 80)], 1);
    expect(rows[0].tracks.map(t => t.id)).toEqual(['slow', 'fast']);
  });

  it('produces fewer rows than requested when there are few tracks', () => {
    const rows = groupTracksByTempo([makeTrack('a', 100), makeTrack('b', 140)], 5);
    expect(rows).toHaveLength(2);
    expect(rows.map(r => r.label)).toEqual(['100 BPM', '140 BPM']);
  });
});

describe('getTrackBpm', () => {
  it('returns the native BPM of the track', () => {
    expect(getTrackBpm(makeTrack('a', 132))).toBe(132);
  });
});
