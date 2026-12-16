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

// Push: server se aaya sandesh dikhao. Browser ko har push par notification dikhana hi padta hai, warna "site ne update kiya" jaisa khali message aata hai.
self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : "" };
  }
  const title = typeof data.title === "string" && data.title ? data.title : "Sthamly";
  const body = typeof data.body === "string" ? data.body : "";
  const url = safeUrl(data.url);
  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: "/icon-192.png",
      badge: "/icon-192.png",
      tag: "sthamly-" + url,
      data: { url },
    }),
  );
});

// Sirf apne app ke andar ke raste (jaise /chat/123). Bahar ka link ya // wala raasta nahi.
function safeUrl(value) {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//")) return "/chat";
  return value;
}

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = safeUrl(event.notification.data && event.notification.data.url);
  event.waitUntil(
    (async () => {
      const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const client of all) {
        if ("focus" in client) {
          await client.focus();
          if ("navigate" in client) await client.navigate(url).catch(() => {});
          return;
        }
      }
      await self.clients.openWindow(url);
    })(),
  );
});
