# Marcação Mestre

A specialized DJ tool designed for Capoeira instructors and practitioners, optimized for tablet use.

Web-based DJ tool with automatic beat-matched transitions and BPM organization.

## What Is Marcação Mestre?

Marcação Mestre is a web-based DJ app created specifically for Capoeira music, allowing instructors to:

- Organize tracks by BPM (beats per minute)
- Create smooth transitions between songs
- Control the pace and energy of a roda or class

## Getting Started

1. **Launch**: Open the application in a modern web browser
2. **Upload Music**: Click the upload button and select your MP3 files
3. **Organize**: Your tracks will automatically be arranged by BPM
4. **Play**: Click once to queue, double-click to play next, triple-click to mix immediately

## Controls

- **Settings**: Adjust BPM, transition settings, and auto-advance options
- **Transport Bar**: Scrub through tracks, view progress
- **Queue Panel**: See upcoming tracks and rearrange as needed
- **Track Grid**: Browse and select tracks by tempo range

## Tips for New Users

- **BPM Control**: Lock tempo to maintain consistent energy during a roda
- **Smooth Transitions**: The app automatically creates beat-matched transitions
- **Minimum Resolution**: For best experience, use in landscape mode on a tablet with at least 1024×768 resolution

## System Requirements

- Modern web browser (Chrome, Firefox, Safari, Edge)
- Tablet with 1024×768 resolution or higher (iPad 5 or equivalent)
- Internet connection for initial load only (works offline once loaded)

## Need Help?

Click the "?" icon in the application to view detailed help and keyboard shortcuts.

---

## For developers

Marcação Mestre is a client-side React + TypeScript PWA built with Vite. All
audio and beat maps are stored locally (IndexedDB + localStorage); there is
no backend.

### Run

- Install: `npm install`
- Dev: `npm run dev` → `http://localhost:5173/Marcacao-Mestre/`
  (note the `/Marcacao-Mestre/` base path)
- Build: `npm run build` → `dist/`
- Preview: `npm run preview`

### Carnarvon Choir Concert Cues (second app, same codebase)

A simple backing-track player for a school Christmas show: four song
buttons, Pause/Resume and Stop, no tempo matching, works offline.

- Dev: `npm run dev:carnarvon` → `http://localhost:5173/Marcacao-Mestre/carnarvon/`
- Build: `npm run build:carnarvon` → `dist/carnarvon/` (`npm run build:all` builds both)
- Songs: `variants/carnarvon/public/tracks/` + `src/cue/songs.ts`

### Key infrastructure

- `src/lib/dualDeckEngine.ts` — singleton audio engine (two decks, scheduler,
  transitions); the UI polls its transport state.
- `src/lib/deck.ts` — SoundTouch-backed playback (pitch-preserving tempo).
- `src/lib/audioBlobCache.ts` / `db.ts` — IndexedDB audio blobs + metadata.
- `src/lib/midiParser.ts` / `zipLoader.ts` — ZIP + MIDI beat-map ingestion.

### Invariants (do not break)

- Pitch is always preserved on tempo change (go through SoundTouch).
- Transitions quantise to a downbeat/bar from the MIDI beat map.
- Audio blobs stay in IndexedDB, decoded one at a time (iPad 5 ~1 GB budget).
- The engine owns transport state; the UI never forks it.

### Project memory

This repo uses the **pm-skills** framework. Before non-trivial work, read
`AGENTS.md`, `pm_skills/project/brief.md`, `architecture.md`, and the active
`backlog.md`. Build/deploy rules are in `DEV-INFRASTRUCTURE.md`; UI rules in
`UI-STANDARDS.md`.
