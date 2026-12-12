const APP_CACHE = "scout-hub-app-v8";
const TILE_CACHE = "scout-hub-tiles-v1";
const APP_FILES = ["./", "index.html", "field.js", "ten.js", "field.css",
  "manifest.webmanifest", "icon.svg", "vendor/leaflet.js", "vendor/leaflet.css"];
const urls = new Set(APP_FILES.map(path => new URL(path, self.registration.scope).href));

self.addEventListener("install", event => event.waitUntil((async () => {
  const cache = await caches.open(APP_CACHE);
  await cache.addAll(APP_FILES.map(path => new Request(path, {cache: "reload"})));
  await self.skipWaiting();
})()));

self.addEventListener("activate", event => event.waitUntil((async () => {
  const names = await caches.keys();
  await Promise.all(names.filter(name => /^scout-hub-app-v\d+$/.test(name) && name !== APP_CACHE)
    .map(name => caches.delete(name)));
  await self.clients.claim();
})()));

self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.hostname === "server.arcgisonline.com") {
    event.respondWith((async () => {
      const cache = await caches.open(TILE_CACHE);
      const hit = await cache.match(req, {ignoreVary: true});
      if (hit) return hit;
      const response = await fetch(req);
      if (response.ok || response.type === "opaque") {
        await cache.put(req, response.clone()).catch(() => {});
      }
      return response;
    })());
    return;
  }
  url.search = "";
  if (!urls.has(url.href)) return;
  event.respondWith((async () => {
    const cache = await caches.open(APP_CACHE);
    try {
      const response = await fetch(req);
      if (response.ok) {
        await cache.put(url.href, response.clone()).catch(() => {});
        return response;
      }
      return await cache.match(url.href) || response;
    } catch {
      return await cache.match(url.href) || Response.error();
    }
  })());
});
