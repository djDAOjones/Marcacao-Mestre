/**
 * Service worker for Carnarvon Choir Concert Cues.
 *
 * Keeps the app shell (HTML, JS, CSS, icon, manifest) available offline.
 * On install it reads index.html and caches every script and stylesheet it
 * links to, so the app opens with no Wi-Fi after a single online visit.
 *
 * The backing tracks are NOT handled here: the app saves them itself in a
 * separate cache (see src/cue/trackCache.ts), because Safari plays audio more
 * reliably from blob URLs than from service-worker responses.
 *
 * Paths are relative to this worker's scope, so it works at any base URL.
 * Bump CACHE_VERSION to force every device to refresh the app shell.
 */

const CACHE_VERSION = 'v1';
const CACHE_NAME = `carnarvon-shell-${CACHE_VERSION}`;
const SCOPE = self.registration.scope; // e.g. https://host/Marcacao-Mestre/carnarvon/

const STATIC_SHELL = ['', 'manifest.json', 'icons/icon.svg'].map(p => new URL(p, SCOPE).href);

/** Finds the built JS/CSS files referenced by index.html. */
function assetUrlsFromHtml(html) {
  const urls = [];
  const pattern = /(?:src|href)="([^"]+\.(?:js|css))"/g;
  let match;
  while ((match = pattern.exec(html)) !== null) {
    urls.push(new URL(match[1], SCOPE).href);
  }
  return urls;
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(STATIC_SHELL);
    const indexResponse = await cache.match(new URL('', SCOPE).href);
    if (indexResponse) {
      const html = await indexResponse.text();
      await cache.addAll(assetUrlsFromHtml(html));
    }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys
        .filter(key => key.startsWith('carnarvon-shell-') && key !== CACHE_NAME)
        .map(key => caches.delete(key)),
    );
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);

  if (request.method !== 'GET') return;
  if (url.origin !== self.location.origin) return;
  if (!url.href.startsWith(SCOPE)) return;
  // Tracks are fetched and stored by the app itself.
  if (url.pathname.includes('/tracks/')) return;

  // Page loads: network first (picks up new versions), cached copy offline.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(response => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(new URL('', SCOPE).href, copy));
          }
          return response;
        })
        .catch(async () => (await caches.match(new URL('', SCOPE).href)) || Response.error()),
    );
    return;
  }

  // Built assets have hashed names, so a cached copy is always correct.
  event.respondWith(
    caches.match(request).then(cached => cached || fetch(request).then(response => {
      if (response.ok) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
      }
      return response;
    })),
  );
});
