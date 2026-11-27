/**
 * Offline storage for the choir backing tracks.
 *
 * Each track is fetched once and kept in the browser's Cache Storage, so the
 * app keeps working with no Wi-Fi after the first load. Tracks are handed to
 * the <audio> element as blob URLs: this avoids Safari's trouble playing
 * media straight from a service-worker cache (it expects range responses).
 */

import { createLogger } from '../lib/logger';
import { TRACKS_VERSION } from './songs';

const log = createLogger('TrackCache');

const CACHE_PREFIX = 'carnarvon-tracks-';
const CACHE_NAME = `${CACHE_PREFIX}v${TRACKS_VERSION}`;

async function openCache(): Promise<Cache | null> {
  if (typeof caches === 'undefined') return null;
  try {
    return await caches.open(CACHE_NAME);
  } catch (err) {
    log.warn('Cache Storage unavailable; tracks will need the network', err);
    return null;
  }
}

/** Deletes offline copies from older TRACKS_VERSIONs. */
export async function purgeOldTrackCaches(): Promise<void> {
  if (typeof caches === 'undefined') return;
  try {
    const keys = await caches.keys();
    await Promise.all(
      keys
        .filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
        .map(key => caches.delete(key)),
    );
  } catch (err) {
    log.warn('Could not purge old track caches', err);
  }
}

/** Asks the browser not to evict our offline tracks (best effort). */
export async function requestPersistentStorage(): Promise<void> {
  try {
    if (navigator.storage?.persist && !(await navigator.storage.persisted())) {
      await navigator.storage.persist();
    }
  } catch (err) {
    log.warn('Persistent storage request failed', err);
  }
}

/** Returns the track's audio, from the offline copy if saved, else the network. */
export async function loadTrackBlob(url: string): Promise<Blob> {
  const cache = await openCache();
  if (cache) {
    const hit = await cache.match(url);
    if (hit) return hit.blob();
  }

  // 'no-cache' checks with the server, so a replaced track (after a
  // TRACKS_VERSION bump) is never served from the browser's HTTP cache.
  const response = await fetch(url, { cache: 'no-cache' });
  if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);

  if (cache) {
    try {
      await cache.put(url, response.clone());
    } catch (err) {
      log.warn('Could not save track for offline use', err);
    }
  }
  return response.blob();
}

/** Reads an audio blob URL's duration in seconds (0 if it can't be read). */
export function readDuration(objectUrl: string, timeoutMs = 8000): Promise<number> {
  return new Promise(resolve => {
    const probe = new Audio();
    const timer = window.setTimeout(() => finish(0), timeoutMs);
    function finish(seconds: number) {
      window.clearTimeout(timer);
      probe.removeAttribute('src');
      probe.load();
      resolve(isFinite(seconds) ? seconds : 0);
    }
    probe.preload = 'metadata';
    probe.addEventListener('loadedmetadata', () => finish(probe.duration), { once: true });
    probe.addEventListener('error', () => finish(0), { once: true });
    probe.src = objectUrl;
  });
}
