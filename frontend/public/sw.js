const CACHE_NAME = "reut-cosmetics-v1";

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      // Navigation preload: the browser starts the page request while this
      // worker is still starting up, instead of waiting for it. Without it,
      // every visit after the first paid the worker's start-up time (most
      // noticeable on phones) before the page even began to download.
      if (self.registration.navigationPreload) await self.registration.navigationPreload.enable();
      const keys = await caches.keys();
      await Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)));
      await self.clients.claim();
    })()
  );
});

// Only page navigations are intercepted. A standalone/home-screen app can't
// be relied on to check the network for a fresh copy on its own — this
// forces it to. Everything else (JS/CSS/images/API calls) passes straight
// through untouched; Next.js content-hashes its own assets already, so
// there's no separate cache to keep in sync with a new deploy.
self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate") return;

  event.respondWith(
    (async () => {
      try {
        const response = (await event.preloadResponse) || (await fetch(event.request));
        const copy = response.clone();
        event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy)));
        return response;
      } catch {
        // Offline: the last copy of this page, if there is one.
        return (await caches.match(event.request)) || Response.error();
      }
    })()
  );
});
