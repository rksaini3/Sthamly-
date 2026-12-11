// Sthamly AI: service worker (offline shell). Purani "kill switch" ki jagah ab yeh app ka dhancha offline ke liye rakhta hai.
// Niyam (purana outage dobara na ho, isliye sakht):
//  - /api/ ki kisi bhi request ko kabhi cache nahi karte, seedhe network se jaati hain.
//  - Navigation (page khulna): pehle network, na mile to cache. Naya jawab cache mein bhi jaata hai.
//  - /assets/ (hashed file, kabhi nahi badalti): pehle cache, na ho to network.
//  - Cache ka naam version ke saath: naya version aaye to purane cache hat jaate hain.
const CACHE = "sth-shell-v2";

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
      await self.clients.claim();
    })(),
  );
});

async function networkFirstPage(request) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(request);
    if (res.ok && res.type === "basic") cache.put(request, res.clone());
    return res;
  } catch (err) {
    const cached = (await cache.match(request)) || (await cache.match("/")) || (await cache.match("/chat"));
    if (cached) return cached;
    throw err;
  }
}

async function cacheFirstAsset(request) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(request);
  if (hit) return hit;
  const res = await fetch(request);
  if (res.ok && res.type === "basic") cache.put(request, res.clone());
  return res;
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;

  if (req.mode === "navigate") {
    event.respondWith(networkFirstPage(req));
    return;
  }
  if (url.pathname.startsWith("/assets/")) {
    event.respondWith(cacheFirstAsset(req));
  }
});
