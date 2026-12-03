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

  // Watchdog: 8 second baad bhi app na chadhe (module ya storage ki galti), to saaf karne ka button dikhao.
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
    p.textContent = "पुराना सेव डेटा इसमें रुकावट डाल रहा होगा। नीचे दबाकर इस साइट का सेव डेटा साफ़ करें।";
    var btn = document.createElement("button");
    btn.setAttribute("style", "padding:12px 22px;border-radius:999px;border:none;background:#0f6b57;color:#fff;font-size:16px;cursor:pointer");
    btn.textContent = "साफ़ करके खोलें";
    btn.addEventListener("click", function () {
      var clear = Promise.resolve();
      try {
        var keys = [];
        for (var i = 0; i < localStorage.length; i++) {
          var k = localStorage.key(i);
          if (k && (k.indexOf("sthamly") === 0 || k.indexOf("sb-") === 0)) keys.push(k);
        }
        keys.forEach(function (k) { localStorage.removeItem(k); });
        sessionStorage.clear();
      } catch (e) {}
      if ("caches" in window) {
        clear = clear.then(function () {
          return caches.keys().then(function (ks) { return Promise.all(ks.map(function (n) { return caches.delete(n); })); });
        });
      }
      if ("serviceWorker" in navigator) {
        clear = clear.then(function () {
          return navigator.serviceWorker.getRegistrations().then(function (rs) { return Promise.all(rs.map(function (r) { return r.unregister(); })); });
        });
      }
      clear.then(function () { location.reload(); }, function () { location.reload(); });
    });
    box.appendChild(h);
    box.appendChild(p);
    box.appendChild(btn);
    root.appendChild(box);
  }, 8000);
})();
