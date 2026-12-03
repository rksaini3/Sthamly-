// Sthamly web: naya deploy hone par purane /assets/ chunk ke liye ek baar taaza load. Inline nahi, taaki CSP 'self' chale.
(function () {
  var KEY = "sthamly-chunk-reload";
  function recover() {
    try {
      if (sessionStorage.getItem(KEY) === "1") return;
      sessionStorage.setItem(KEY, "1");
    } catch (e) {
      return;
    }
    // Purana cache (service worker, shell) hata do, taaki taaza HTML aaye.
    var clear = Promise.resolve();
    try {
      if ("serviceWorker" in navigator) {
        clear = clear.then(function () {
          return navigator.serviceWorker.getRegistrations().then(function (regs) {
            return Promise.all(regs.map(function (r) { return r.unregister(); }));
          });
        });
      }
      if ("caches" in window) {
        clear = clear.then(function () {
          return caches.keys().then(function (keys) {
            return Promise.all(keys.map(function (k) { return caches.delete(k); }));
          });
        });
      }
    } catch (e) {
      // Kuch na mile to bhi reload hoga.
    }
    clear.then(function () { location.reload(); }, function () { location.reload(); });
  }
  window.addEventListener("vite:preloadError", recover);
  window.addEventListener(
    "error",
    function (e) {
      var t = e.target;
      if (!t || (t.tagName !== "SCRIPT" && t.tagName !== "LINK")) return;
      var url = t.src || t.href || "";
      if (url.indexOf("/assets/") !== -1) recover();
    },
    true
  );
})();
