import { describe, it, expect } from 'vitest';
import { parseMidi } from './midiParser';

// --- Minimal Standard MIDI File (format 0) builder ---------------------------

/** Tempo meta event (delta 0): FF 51 03 tttttt */
function tempoEvent(microsPerQuarter: number): number[] {
  return [
    0x00, 0xff, 0x51, 0x03,
    (microsPerQuarter >> 16) & 0xff,
    (microsPerQuarter >> 8) & 0xff,
    microsPerQuarter & 0xff,
  ];
}

/** Time-signature meta event (delta 0): FF 58 04 nn dd 18 08 */
function timeSigEvent(numerator: number, denominatorPow: number): number[] {
  return [0x00, 0xff, 0x58, 0x04, numerator, denominatorPow, 0x18, 0x08];
}

/** End-of-track meta event (delta 0): FF 2F 00 */
const endOfTrack: number[] = [0x00, 0xff, 0x2f, 0x00];

function midiFile(trackEvents: number[][], division = 480): ArrayBuffer {
  const track = trackEvents.flat();
  const bytes: number[] = [
    0x4d, 0x54, 0x68, 0x64, // 'MThd'
    0x00, 0x00, 0x00, 0x06, // header length 6
    0x00, 0x00, // format 0
    0x00, 0x01, // 1 track
    (division >> 8) & 0xff, division & 0xff,
    0x4d, 0x54, 0x72, 0x6b, // 'MTrk'
    (track.length >>> 24) & 0xff,
    (track.length >>> 16) & 0xff,
    (track.length >>> 8) & 0xff,
    track.length & 0xff,
    ...track,
  ];
  return new Uint8Array(bytes).buffer;
}

describe('parseMidi', () => {
  it('parses tempo, time signature, and division (happy path)', () => {
    // 600000 µs/quarter = 100 BPM; 3/4 (denominator pow 2 → 4)
    const buf = midiFile([tempoEvent(600000), timeSigEvent(3, 2), endOfTrack], 480);
    const map = parseMidi(buf);

    expect(map.ticksPerBeat).toBe(480);
    expect(map.timeSignature).toEqual({ numerator: 3, denominator: 4 });
    expect(map.tempoEvents).toHaveLength(1);
    expect(map.tempoEvents[0]).toMatchObject({ tick: 0, bpm: 100, timeSeconds: 0 });
  });

  it('defaults to 120 BPM and 4/4 when no tempo events are present (empty)', () => {
    const map = parseMidi(midiFile([endOfTrack]));
    expect(map.timeSignature).toEqual({ numerator: 4, denominator: 4 });
    expect(map.tempoEvents).toEqual([{ tick: 0, bpm: 120, timeSeconds: 0 }]);
  });

  it('throws on a buffer with no MThd header (malformed)', () => {
    const garbage = new Uint8Array(16).buffer; // all zeros → not 'MThd'
    expect(() => parseMidi(garbage)).toThrow(/MThd/);
  });

  it('throws when the track chunk is not MTrk (malformed)', () => {
    // Valid MThd header, but the track magic is 'XTrk'.
    const bytes = [
      0x4d, 0x54, 0x68, 0x64, 0x00, 0x00, 0x00, 0x06,
      0x00, 0x00, 0x00, 0x01, 0x01, 0xe0, // division 480
      0x58, 0x54, 0x72, 0x6b, // 'XTrk'
      0x00, 0x00, 0x00, 0x00,
    ];
    expect(() => parseMidi(new Uint8Array(bytes).buffer)).toThrow(/MTrk/);
  });
});
