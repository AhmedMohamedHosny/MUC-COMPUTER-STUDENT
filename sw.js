const CACHE_NAME = "muc-csai-student-v10.12";
const ASSETS = [
  "./",
  "./index.html", "./js/csai-storage-manager.js", "./js/csai-app-ux.js", "./js/csai-offline-batch.js", "./js/csai-native-polish.js", "./js/csai-app-experience.js", "./js/csai-file-viewer.js", "./js/csai-footer-legal.js",
  "./assets/css/styles.css",
  "./js/config.js",
  "./js/csai-student-hub.js",
  "./js/csai-console-shield.js",
  "./manifest.json",
  "./assets/images/logo.png"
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

self.addEventListener("fetch", (event) => {
  const url = event.request.url || "";
  if (event.request.method === "GET" && url.includes("cdnjs.cloudflare.com/ajax/libs/pdf.js/")) {
    event.respondWith(
      caches.open("muc-csai-offline-files-v1").then(async (cache) => {
        const hit = await cache.match(url);
        if (hit) return hit;
        const net = await fetch(event.request);
        if (net && net.ok) cache.put(url, net.clone());
        return net;
      })
    );
  }
});
