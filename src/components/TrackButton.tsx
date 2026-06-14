import { memo } from 'react';
import type { Track, TrackState } from '../types';
import { useMultiClick } from '../hooks/useMultiClick';
import { getTrackBpm } from '../lib/tempoGrouping';

interface TrackButtonProps {
  track: Track;
  state: TrackState;
  /** Dynamic button height (px) from liquid grid layout. Falls back to 72px if omitted. */
  height?: number;
  /**
   * Click handlers receive the track so the parent can pass *stable* callback
   * identities (one per grid, not one per render). That keeps `React.memo`
   * effective — buttons only re-render when their own state/height changes,
   * not on every 15fps transport poll.
   */
  onSingleClick: (track: Track) => void;
  onDoubleClick: (track: Track) => void;
  onTripleClick: (track: Track) => void;
}

/**
 * WCAG AAA contrast ratios (7:1 text, 3:1 non-text).
 * Colours chosen from IBM Carbon palette for high-contrast dark theme.
 */
const stateStyles: Record<TrackState, string> = {
  idle:        'bg-cap-btn hover:bg-cap-btn-hover border-cap-border text-cap-text shadow-sm',
  queued:      'bg-cap-gold-vivid hover:bg-cap-gold-vivid/80 border-cap-yellow text-cap-ink animate-pulse',
  playing:     'bg-cap-green-deep-vivid hover:bg-cap-green-vivid border-cap-green text-cap-paper',
  'mixing-out':'bg-cap-green-deep-vivid/60 border-cap-green/60 text-cap-paper/80',
  'mixing-in': 'bg-cap-green-vivid border-cap-green text-cap-paper animate-pulse',
  disabled:    'bg-cap-surface border-cap-border text-cap-disabled cursor-not-allowed',
};

const stateAriaLabels: Record<TrackState, string> = {
  idle:        '',
  queued:      '(queued)',
  playing:     '(now playing)',
  'mixing-out':'(mixing out)',
  'mixing-in': '(mixing in)',
  disabled:    '(unavailable)',
};

export const TrackButton = memo(function TrackButton({ track, state, height, onSingleClick, onDoubleClick, onTripleClick }: TrackButtonProps) {
  const handleClick = useMultiClick({
    delay: 300,
    onSingleClick: () => onSingleClick(track),
    onDoubleClick: () => onDoubleClick(track),
    onTripleClick: () => onTripleClick(track),
  });

  const bpm = Math.round(getTrackBpm(track));
  const ariaLabel = `${track.name}, ${bpm} BPM ${stateAriaLabels[state]}`.trim();

  return (
    <button
      onClick={handleClick}
      disabled={state === 'disabled'}
      aria-label={ariaLabel}
      aria-pressed={state === 'playing' || state === 'queued'}
      title="Click: queue · Double-click: play next · Triple-click: mix now"
      style={height ? { height: `${height}px` } : undefined}
      className={`
        w-[168px] ${height ? '' : 'h-[72px]'}
        flex flex-col items-center justify-center gap-1
        text-center text-base font-medium
        rounded-lg border-2
        transition-colors duration-150
        active:scale-95
        select-none
        focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cap-text focus-visible:ring-offset-2 focus-visible:ring-offset-cap-bg
        ${stateStyles[state]}
      `}
    >
      <span className="px-1 break-words leading-tight line-clamp-2">
        {track.name}
      </span>
      <span className="text-sm text-cap-text-sec font-mono tabular-nums">
        {bpm} BPM
      </span>
    </button>
  );
});
