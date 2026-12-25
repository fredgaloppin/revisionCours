const CACHE_PREFIX = `revision-cours:${self.registration.scope}:`;
const CACHE = CACHE_PREFIX + "v3";
const APP_FILES = [
  "./", "./index.html", "./css/app.css", "./js/app.js", "./cartes.json",
  "./manifest.webmanifest", "./icons/icon-192.png", "./icons/icon-512.png"
];

self.addEventListener("install", event => {
  const requests = APP_FILES.map(file => new Request(new URL(file, self.registration.scope), { cache: "reload" }));
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(requests)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const { request } = event;
  if (request.method !== "GET" || !request.url.startsWith(self.registration.scope)) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(request);
    if (cached) return cached;
    try {
      return await fetch(request);
    } catch (error) {
      if (request.mode === "navigate") {
        const url = new URL(request.url);
        if (url.pathname === new URL(self.registration.scope).pathname || url.pathname === new URL("./index.html", self.registration.scope).pathname) {
          return cache.match(new URL("./index.html", self.registration.scope));
        }
      }
      throw error;
    }
  })());
});
