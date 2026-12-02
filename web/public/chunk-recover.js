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
    location.reload();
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
