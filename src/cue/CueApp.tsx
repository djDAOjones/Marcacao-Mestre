/**
 * CueApp — Carnarvon Choir Concert Cues.
 *
 * A one-screen backing-track player for a school Christmas show:
 *   - One big button per song, in running order. Tap to play from the top.
 *   - Songs never run on: when one ends the player waits, and the next song
 *     is highlighted as "Up next".
 *   - Pause / Resume and Stop along the bottom.
 *   - Keyboard (laptop use): 1–4 play a song, Space pauses/resumes, Esc stops.
 *
 * Built from the Marcação Mestre codebase with `npm run build:carnarvon`.
 */

import { useEffect } from 'react';
import { Loader2, Moon, Pause, Play, Square, Sun, TriangleAlert, Volume2, X } from 'lucide-react';
import { useTheme } from '../hooks/useTheme';
import { formatTime, nextUpIndex, songIndexForKey } from './cueLogic';
import { SONGS } from './songs';
import { useCuePlayer, type SongSlot } from './useCuePlayer';

const APP_TITLE = 'Carnarvon Choir Concert Cues';
const TRACKS_BASE_URL = `${import.meta.env.BASE_URL}tracks/`;

type ButtonLook = 'playing' | 'paused' | 'up-next' | 'idle' | 'loading' | 'error';

const LOOK_CLASSES: Record<ButtonLook, string> = {
  playing: 'bg-cap-green-deep-vivid border-cap-green text-cap-paper',
  paused: 'bg-cap-gold-vivid border-cap-yellow text-cap-ink',
  'up-next': 'bg-cap-btn hover:bg-cap-btn-hover border-cap-gold text-cap-text ring-4 ring-cap-gold/60',
  idle: 'bg-cap-btn hover:bg-cap-btn-hover border-cap-border text-cap-text',
  loading: 'bg-cap-surface border-cap-border-sub text-cap-disabled cursor-wait',
  error: 'bg-cap-surface border-cap-red text-cap-text-sec cursor-not-allowed',
};

export default function CueApp() {
  const { theme, toggleTheme } = useTheme('carnarvon-theme', 'dark');
  const player = useCuePlayer(SONGS, TRACKS_BASE_URL);
  const { slots, currentIndex, playState, currentTime, lastPlayedIndex, error } = player;
  const { playSong, togglePause, stop, clearError } = player;

  const readyCount = slots.filter(s => s.status === 'ready').length;
  const failedCount = slots.filter(s => s.status === 'error').length;
  const upNext = currentIndex === null ? nextUpIndex(lastPlayedIndex, slots.length) : null;
  const current = currentIndex !== null ? slots[currentIndex] : null;

  // ── Keyboard shortcuts ───────────────────────────────────────────────────
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      const index = songIndexForKey(e.key, slots.length);
      if (index !== null) {
        e.preventDefault();
        void playSong(index);
      } else if (e.key === ' ') {
        e.preventDefault();
        togglePause();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        void stop();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [slots.length, playSong, togglePause, stop]);

  const statusMessage = current
    ? `${playState === 'paused' ? 'Paused' : 'Playing'}: ${current.song.number}. ${current.song.title}`
    : upNext !== null
      ? `Ready. Up next: ${slots[upNext].song.number}. ${slots[upNext].song.title}`
      : 'All songs played. Tap any song to play it again.';

  return (
    <div className="h-full flex flex-col bg-cap-bg text-cap-text select-none">
      {/* ── Header ─────────────────────────────────────────────────────── */}
      <header className="flex items-center gap-4 px-5 py-3 bg-cap-panel border-b border-cap-border flex-shrink-0">
        <div className="min-w-0 flex-1">
          <h1 className="text-xl sm:text-2xl font-bold leading-tight">{APP_TITLE}</h1>
          <p className="text-sm text-cap-text-sec">
            {failedCount > 0
              ? `${failedCount} song${failedCount === 1 ? '' : 's'} couldn't load. Check the Wi-Fi and reload the page.`
              : readyCount < slots.length
                ? `Getting songs ready… ${readyCount} of ${slots.length}`
                : `All ${slots.length} songs ready. Works offline.`}
          </p>
        </div>
        <button
          type="button"
          onClick={toggleTheme}
          className="w-12 h-12 flex items-center justify-center rounded-lg bg-cap-btn hover:bg-cap-btn-hover text-cap-text"
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
        >
          {theme === 'dark' ? <Sun size={22} aria-hidden /> : <Moon size={22} aria-hidden />}
        </button>
      </header>

      {/* ── Song buttons ───────────────────────────────────────────────── */}
      <main className="flex-1 min-h-0 grid gap-3 p-4" style={{ gridTemplateRows: `repeat(${slots.length}, minmax(0, 1fr))` }}>
        {slots.map((slot, index) => (
          <SongButton
            key={slot.song.file}
            slot={slot}
            look={lookFor(slot, index, currentIndex, playState, upNext)}
            currentTime={index === currentIndex ? currentTime : 0}
            onPress={() => void playSong(index)}
          />
        ))}
      </main>

      {/* ── Error banner ───────────────────────────────────────────────── */}
      {error && (
        <div role="alert" className="mx-4 mb-3 flex items-center gap-3 px-4 py-3 rounded-lg bg-cap-red-vivid text-cap-paper">
          <TriangleAlert size={22} aria-hidden className="flex-shrink-0" />
          <span className="flex-1 text-base font-medium">{error}</span>
          <button
            type="button"
            onClick={clearError}
            className="w-11 h-11 flex items-center justify-center rounded-lg hover:bg-cap-paper/20"
            aria-label="Dismiss message"
          >
            <X size={20} aria-hidden />
          </button>
        </div>
      )}

      {/* ── Transport ──────────────────────────────────────────────────── */}
      <footer className="flex flex-wrap sm:flex-nowrap items-center gap-3 sm:gap-4 px-4 py-3 bg-cap-panel border-t border-cap-border flex-shrink-0">
        <button
          type="button"
          onClick={togglePause}
          disabled={!current}
          className={`flex-1 sm:flex-none sm:min-w-[180px] h-16 flex items-center justify-center gap-3 rounded-xl text-xl font-bold border-2 ${
            !current
              ? 'bg-cap-surface border-cap-border-sub text-cap-disabled cursor-not-allowed'
              : playState === 'paused'
                ? 'bg-cap-green-deep-vivid border-cap-green text-cap-paper'
                : 'bg-cap-gold-vivid border-cap-yellow text-cap-ink'
          }`}
        >
          {playState === 'paused' ? <Play size={26} aria-hidden /> : <Pause size={26} aria-hidden />}
          {playState === 'paused' ? 'Resume' : 'Pause'}
        </button>

        <button
          type="button"
          onClick={() => void stop()}
          disabled={!current}
          className={`flex-1 sm:flex-none sm:min-w-[150px] h-16 flex items-center justify-center gap-3 rounded-xl text-xl font-bold border-2 ${
            !current
              ? 'bg-cap-surface border-cap-border-sub text-cap-disabled cursor-not-allowed'
              : 'bg-cap-red-vivid border-cap-red text-cap-paper'
          }`}
        >
          <Square size={22} aria-hidden />
          Stop
        </button>

        <div className="order-first sm:order-none basis-full sm:basis-0 flex-1 min-w-0 sm:text-right" aria-live="polite">
          <p className="text-lg font-semibold truncate">{statusMessage}</p>
          {current ? (
            <p className="text-xl sm:text-2xl font-mono tabular-nums">
              {formatTime(currentTime)} / {formatTime(current.duration)}
              <span className="text-cap-text-sec"> · {formatTime(Math.max(0, current.duration - currentTime))} left</span>
            </p>
          ) : (
            <p className="hidden sm:block text-sm text-cap-text-sec">Keyboard: 1–{slots.length} play a song · Space pause · Esc stop</p>
          )}
        </div>
      </footer>
    </div>
  );
}

function lookFor(
  slot: SongSlot,
  index: number,
  currentIndex: number | null,
  playState: 'stopped' | 'playing' | 'paused',
  upNext: number | null,
): ButtonLook {
  if (slot.status === 'loading') return 'loading';
  if (slot.status === 'error') return 'error';
  if (index === currentIndex) return playState === 'paused' ? 'paused' : 'playing';
  if (index === upNext) return 'up-next';
  return 'idle';
}

interface SongButtonProps {
  slot: SongSlot;
  look: ButtonLook;
  currentTime: number;
  onPress: () => void;
}

function SongButton({ slot, look, currentTime, onPress }: SongButtonProps) {
  const { song, duration } = slot;
  const isCurrent = look === 'playing' || look === 'paused';
  const progress = isCurrent && duration > 0 ? Math.min(currentTime / duration, 1) : 0;

  const detail =
    look === 'loading' ? 'Loading…'
    : look === 'error' ? "Couldn't load this song"
    : look === 'playing' ? `Playing · ${formatTime(currentTime)} / ${formatTime(duration)}`
    : look === 'paused' ? `Paused at ${formatTime(currentTime)} · tap to resume`
    : look === 'up-next' ? `Up next · ${formatTime(duration)}`
    : formatTime(duration);

  const icon =
    look === 'loading' ? <Loader2 size={32} className="animate-spin" aria-hidden />
    : look === 'error' ? <TriangleAlert size={32} aria-hidden />
    : look === 'playing' ? <Volume2 size={36} aria-hidden />
    : look === 'paused' ? <Pause size={36} aria-hidden />
    : <Play size={36} aria-hidden />;

  return (
    <button
      type="button"
      onClick={onPress}
      disabled={look === 'loading' || look === 'error'}
      aria-label={`Song ${song.number}: ${song.title}. ${detail}`}
      className={`relative overflow-hidden min-h-[64px] w-full flex items-center gap-3 sm:gap-5 px-3 sm:px-5 rounded-xl border-2 text-left transition-colors ${LOOK_CLASSES[look]}`}
    >
      <span className="flex-shrink-0 w-12 h-12 sm:w-14 sm:h-14 flex items-center justify-center rounded-full bg-cap-ink/15 text-2xl sm:text-3xl font-black tabular-nums">
        {song.number}
      </span>
      <span className="flex-1 min-w-0">
        <span className="block text-xl sm:text-2xl md:text-3xl font-bold leading-tight line-clamp-2 break-words">{song.title}</span>
        <span className="block text-base sm:text-lg font-medium opacity-90 tabular-nums truncate">{detail}</span>
      </span>
      <span className="flex-shrink-0">{icon}</span>

      {isCurrent && (
        <span className="absolute left-0 bottom-0 h-2 w-full bg-cap-ink/20" aria-hidden>
          <span className="block h-full bg-cap-paper/90" style={{ width: `${progress * 100}%` }} />
        </span>
      )}
    </button>
  );
}
