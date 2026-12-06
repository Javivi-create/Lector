const CACHE = "lector-v1";
const FILES = ["./", "index.html", "style.css", "app.js", "manifest.json", "icon.svg", "vendor/jszip.min.js", "vendor/epub.min.js"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return; // API y descargas: siempre red
  e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request)));
});
