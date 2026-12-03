// Sthamly AI: service worker ka "kill switch".
// Purana service worker /chat ka puraana HTML cache mein rakhta tha. Deploy ke baad us HTML ke
// purane /assets/ mil nahi paate, aur app khulta hi nahi tha. Ab ye sab cache hata kar khud band ho jaata hai.
// Koi fetch handler nahi: sab requests seedhe network se jaati hain.

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      try {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      } catch (e) {
        // Cache na mile to bhi aage badho.
      }
      await self.registration.unregister();
      const clients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const c of clients) {
        try {
          c.navigate(c.url);
        } catch (e) {
          // Kuch tab navigate na ho paaye to bhi theek.
        }
      }
    })(),
  );
});
