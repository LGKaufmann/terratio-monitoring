/* global self, caches, Request, URL */
const prefix = "terratio-shell-";
const cacheName = prefix + "__BUILD_ID__";
const assets = ["__ASSETS__"];
const assetPaths = new Set(assets);

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll(assets.map(url => new Request(url, { cache: "reload" })));
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names
      .filter(name => name.startsWith(prefix) && name !== cacheName)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  const home = request.mode === "navigate" && url.pathname === "/";
  if (!home && (url.pathname === "/" || !assetPaths.has(url.pathname))) return;

  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    const response = await cache.match(home ? "/" : url.pathname);
    return response ?? fetch(request);
  })());
});
