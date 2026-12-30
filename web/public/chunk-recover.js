// Sthamly web: naya deploy hone par purane /assets/ chunk ke liye taaza load. Inline nahi, taaki CSP 'self' chale.
// Retry: 2 minute mein 3 baar tak. Login ko kabhi nahi chhedta.
(function () {
  var KEY = "sthamly-chunk-retries";
  var WINDOW_MS = 2 * 60 * 1000;
  var MAX = 3;
  function canRetry() {
    var now = Date.now();
    try {
      var past = JSON.parse(sessionStorage.getItem(KEY) || "[]");
      var recent = past.filter(function (t) { return now - t < WINDOW_MS; });
      if (recent.length >= MAX) {
        sessionStorage.setItem(KEY, JSON.stringify(recent));
        return false;
      }
      recent.push(now);
      sessionStorage.setItem(KEY, JSON.stringify(recent));
    } catch (e) {
      // storage nahi: ek reload ki koshish
    }
    return true;
  }
  function clearCache() {
    var clear = Promise.resolve();
    try {
      if ("caches" in window) {
        clear = clear.then(function () {
          return caches.keys().then(function (keys) {
            return Promise.all(keys.map(function (k) { return caches.delete(k); }));
          });
        });
      }
      if ("serviceWorker" in navigator) {
        clear = clear.then(function () {
          return navigator.serviceWorker.getRegistrations().then(function (regs) {
            return Promise.all(regs.map(function (r) { return r.unregister(); }));
          });
        });
      }
    } catch (e) {
      // Kuch na mile to bhi reload hoga.
    }
    return clear;
  }
  function recover() {
    if (!canRetry()) return;
    clearCache().then(function () { location.reload(); }, function () { location.reload(); });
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

  // Watchdog: 20 second baad bhi app na chadhe, to button dikhao. Slow network par 8 second kam padte the.
  // Button sirf cache aur service worker hatata hai, login nahi.
  setTimeout(function () {
    var root = document.getElementById("root");
    if (!root || root.childElementCount > 0) return;
    var box = document.createElement("div");
    box.setAttribute("style", "min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px;text-align:center;background:#f8f7f2;color:#1d2b25;font-family:sans-serif");
    var h = document.createElement("h1");
    h.setAttribute("style", "font-size:20px;margin:0");
    h.textContent = "Sthamly अभी नहीं खुल पाया";
    var p = document.createElement("p");
    p.setAttribute("style", "margin:0;max-width:360px");
    p.textContent = "नीचे दबाकर फिर से खोलें। आपका login नहीं जाएगा।";
    var btn = document.createElement("button");
    btn.setAttribute("style", "padding:12px 22px;border-radius:999px;border:none;background:#0f6b57;color:#fff;font-size:16px;cursor:pointer");
    btn.textContent = "फिर से खोलें";
    btn.addEventListener("click", function () {
      clearCache().then(function () { location.reload(); }, function () { location.reload(); });
    });
    box.appendChild(h);
    box.appendChild(p);
    box.appendChild(btn);
    root.appendChild(box);
  }, 20000);
})();
