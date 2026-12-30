const CACHE_NAME = "muc-csai-student-v8.3";
const ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./config.js",
  "./csai-student-hub.js",
  "./manifest.json",
  "./logo.png"
];

self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(ASSETS)).catch(() => {}));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME && k !== "muc-csai-offline-files-v1").map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || e.request.url.includes("/api/") || e.request.url.includes("workers.dev")) return;
  e.respondWith(
    fetch(e.request).then((res) => {
      const clone = res.clone();
      caches.open(CACHE_NAME).then((c) => c.put(e.request, clone)).catch(() => {});
      return res;
    }).catch(() => caches.match(e.request))
  );
});



// MUC Offline Files Handler (/files/*)
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method === "GET" && url.pathname.startsWith("/files/")) {
    event.respondWith(
      caches.open("muc-csai-offline-files-v1").then(async (cache) => {
        const cached = await cache.match(url.pathname);
        if (cached) return cached;
        const net = await fetch(event.request);
        if (net && net.ok) cache.put(url.pathname, net.clone());
        return net;
      })
    );
  }
});
