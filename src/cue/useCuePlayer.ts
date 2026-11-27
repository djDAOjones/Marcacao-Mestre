/**
 * useCuePlayer — the choir app's playback engine.
 *
 * Deliberately simple: one <audio> element, tracks play at their recorded
 * speed from the top, and nothing ever starts on its own. When a song ends
 * the player stops and waits for the next tap.
 *
 *   - playSong(i): start song i from the top (switching from another song
 *     fades it out briefly first). Tapping the song that is paused resumes it.
 *   - togglePause(): pause / resume the current song where it is.
 *   - stop(): fade out and reset, ready for the next song.
 *
 * Fades use the element's volume. iPad/iPhone Safari ignores volume changes,
 * so there the switch and stop are immediate instead.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { createLogger } from '../lib/logger';
import { loadTrackBlob, purgeOldTrackCaches, readDuration, requestPersistentStorage } from './trackCache';
import type { PlayState } from './cueLogic';
import type { Song } from './songs';

const log = createLogger('CuePlayer');

const SWITCH_FADE_MS = 400;
const STOP_FADE_MS = 1500;

export type SlotStatus = 'loading' | 'ready' | 'error';

export interface SongSlot {
  song: Song;
  status: SlotStatus;
  /** Blob URL of the audio, once loaded. */
  url: string | null;
  /** Seconds; 0 until known. */
  duration: number;
}

interface WakeLockSentinelLike {
  released: boolean;
  release: () => Promise<void>;
}

export function useCuePlayer(songs: Song[], tracksBaseUrl: string) {
  const [slots, setSlots] = useState<SongSlot[]>(() =>
    songs.map(song => ({ song, status: 'loading', url: null, duration: 0 })),
  );
  const [currentIndex, setCurrentIndex] = useState<number | null>(null);
  const [playState, setPlayState] = useState<PlayState>('stopped');
  const [currentTime, setCurrentTime] = useState(0);
  const [lastPlayedIndex, setLastPlayedIndex] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const slotsRef = useRef(slots);
  const currentIndexRef = useRef<number | null>(null);
  const playStateRef = useRef<PlayState>('stopped');
  /** Incremented by every user action; cancels any fade still running. */
  const opRef = useRef(0);
  /**
   * Pauses we made ourselves (switching or stopping). The browser reports a
   * pause a moment later, so each one is counted and its event ignored.
   */
  const expectedPausesRef = useRef(0);
  const canFadeRef = useRef(false);
  const wakeLockRef = useRef<WakeLockSentinelLike | null>(null);

  slotsRef.current = slots;

  const updateCurrentIndex = useCallback((index: number | null) => {
    currentIndexRef.current = index;
    setCurrentIndex(index);
  }, []);
  const updatePlayState = useCallback((state: PlayState) => {
    playStateRef.current = state;
    setPlayState(state);
  }, []);

  // ── Load every track (offline copy first), in setlist order ──────────────
  useEffect(() => {
    let cancelled = false;
    const createdUrls: string[] = [];

    void purgeOldTrackCaches();
    void requestPersistentStorage();

    songs.forEach((song, index) => {
      const url = `${tracksBaseUrl}${song.file}`;
      loadTrackBlob(url)
        .then(async blob => {
          if (cancelled) return;
          const objectUrl = URL.createObjectURL(blob);
          createdUrls.push(objectUrl);
          const duration = await readDuration(objectUrl);
          if (cancelled) return;
          setSlots(prev => prev.map((slot, i) =>
            i === index ? { ...slot, status: 'ready', url: objectUrl, duration } : slot,
          ));
        })
        .catch(err => {
          log.error(`Failed to load "${song.title}"`, err);
          if (cancelled) return;
          setSlots(prev => prev.map((slot, i) => (i === index ? { ...slot, status: 'error' } : slot)));
        });
    });

    return () => {
      cancelled = true;
      createdUrls.forEach(u => URL.revokeObjectURL(u));
    };
  }, [songs, tracksBaseUrl]);

  // ── One shared <audio> element, with events driving the UI state ─────────
  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'auto';
    audioRef.current = audio;

    // Detect whether volume can be changed (iOS Safari ignores it).
    audio.volume = 0.5;
    canFadeRef.current = Math.abs(audio.volume - 0.5) < 0.01;
    audio.volume = 1;

    const onTime = () => setCurrentTime(audio.currentTime);
    const onPlaying = () => updatePlayState('playing');
    const onPause = () => {
      if (expectedPausesRef.current > 0) {
        expectedPausesRef.current -= 1;
        return;
      }
      if (audio.ended) return;
      // Paused from outside the app (lock screen, headphones, a phone call).
      updatePlayState('paused');
    };
    const onEnded = () => {
      updatePlayState('stopped');
      updateCurrentIndex(null);
      setCurrentTime(0);
    };
    const onError = () => {
      if (!audio.getAttribute('src')) return;
      log.error('Audio element error', audio.error);
      setError('That song could not be played. Tap it again, or reload the page.');
      updatePlayState('stopped');
      updateCurrentIndex(null);
    };

    audio.addEventListener('timeupdate', onTime);
    audio.addEventListener('playing', onPlaying);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('error', onError);

    return () => {
      audio.removeEventListener('timeupdate', onTime);
      audio.removeEventListener('playing', onPlaying);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('error', onError);
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      audioRef.current = null;
    };
  }, [updateCurrentIndex, updatePlayState]);

  // ── Keep the screen awake while the app is open (best effort) ────────────
  const ensureWakeLock = useCallback(async () => {
    const wakeLock = (navigator as Navigator & {
      wakeLock?: { request: (type: 'screen') => Promise<WakeLockSentinelLike> };
    }).wakeLock;
    if (!wakeLock || (wakeLockRef.current && !wakeLockRef.current.released)) return;
    try {
      wakeLockRef.current = await wakeLock.request('screen');
    } catch (err) {
      log.warn('Screen wake lock not available', err);
    }
  }, []);

  useEffect(() => {
    // The lock is dropped whenever the page is hidden; take it back on return.
    const onVisible = () => {
      if (document.visibilityState === 'visible' && wakeLockRef.current) void ensureWakeLock();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      void wakeLockRef.current?.release().catch(() => undefined);
    };
  }, [ensureWakeLock]);

  /** Ramps volume to `target`; resolves false if a newer action cancelled it. */
  const fadeTo = useCallback((target: number, ms: number, op: number): Promise<boolean> => {
    const audio = audioRef.current;
    if (!audio || !canFadeRef.current || ms <= 0) return Promise.resolve(op === opRef.current);
    const start = audio.volume;
    const startedAt = performance.now();
    return new Promise(resolve => {
      const tick = () => {
        if (op !== opRef.current) return resolve(false);
        const t = Math.min((performance.now() - startedAt) / ms, 1);
        audio.volume = Math.max(0, Math.min(1, start + (target - start) * t));
        if (t >= 1) return resolve(true);
        window.setTimeout(tick, 25);
      };
      tick();
    });
  }, []);

  /** Pauses the element without the pause event marking the song "paused". */
  const silentPause = useCallback((audio: HTMLAudioElement) => {
    if (audio.paused) return; // already paused: no event will follow
    expectedPausesRef.current += 1;
    audio.pause();
  }, []);

  const startPlayback = useCallback(async (audio: HTMLAudioElement) => {
    try {
      setError(null);
      await audio.play();
    } catch (err) {
      // Interrupted by a newer tap (e.g. switching songs quickly): not an error.
      if (err instanceof DOMException && err.name === 'AbortError') return;
      log.error('play() rejected', err);
      setError('Playback was blocked. Tap the song again to start it.');
      updatePlayState('stopped');
      updateCurrentIndex(null);
    }
  }, [updateCurrentIndex, updatePlayState]);

  const resume = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || currentIndexRef.current === null) return;
    opRef.current += 1;
    audio.volume = 1;
    void ensureWakeLock();
    void startPlayback(audio);
  }, [ensureWakeLock, startPlayback]);

  const pause = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || playStateRef.current !== 'playing') return;
    opRef.current += 1;
    audio.pause(); // the pause event marks the song "paused"
    audio.volume = 1;
  }, []);

  const togglePause = useCallback(() => {
    if (playStateRef.current === 'playing') pause();
    else if (playStateRef.current === 'paused') resume();
  }, [pause, resume]);

  const playSong = useCallback(async (index: number) => {
    const audio = audioRef.current;
    const slot = slotsRef.current[index];
    if (!audio || !slot || slot.status !== 'ready' || !slot.url) return;

    void ensureWakeLock();

    // Tapping the song that is already up: paused → resume; playing → ignore.
    if (currentIndexRef.current === index) {
      if (playStateRef.current === 'paused') resume();
      return;
    }

    const op = ++opRef.current;
    if (playStateRef.current === 'playing') {
      const finished = await fadeTo(0, SWITCH_FADE_MS, op);
      if (!finished) return;
    }

    silentPause(audio);
    audio.src = slot.url;
    audio.currentTime = 0;
    audio.volume = 1;
    setCurrentTime(0);
    updateCurrentIndex(index);
    setLastPlayedIndex(index);
    updatePlayState('playing');
    await startPlayback(audio);
  }, [ensureWakeLock, resume, fadeTo, silentPause, startPlayback, updateCurrentIndex, updatePlayState]);

  const stop = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio || currentIndexRef.current === null) return;
    const op = ++opRef.current;
    if (playStateRef.current === 'playing') {
      const finished = await fadeTo(0, STOP_FADE_MS, op);
      if (!finished) return;
    }
    silentPause(audio);
    audio.currentTime = 0;
    audio.volume = 1;
    setCurrentTime(0);
    updateCurrentIndex(null);
    updatePlayState('stopped');
  }, [fadeTo, silentPause, updateCurrentIndex, updatePlayState]);

  // ── Lock-screen / headphone controls ─────────────────────────────────────
  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    const song = currentIndex !== null ? slots[currentIndex]?.song : null;
    navigator.mediaSession.metadata = song
      ? new MediaMetadata({ title: `${song.number}. ${song.title}`, artist: 'Carnarvon Choir' })
      : null;
    try {
      navigator.mediaSession.setActionHandler('play', () => resume());
      navigator.mediaSession.setActionHandler('pause', () => pause());
      navigator.mediaSession.setActionHandler('stop', () => void stop());
    } catch (_err) {
      // Some browsers don't support every action; that's fine.
    }
  }, [currentIndex, slots, pause, resume, stop]);

  const clearError = useCallback(() => setError(null), []);

  return {
    slots,
    currentIndex,
    playState,
    currentTime,
    lastPlayedIndex,
    error,
    clearError,
    playSong,
    togglePause,
    stop,
  };
}
