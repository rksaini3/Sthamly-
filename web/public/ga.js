// Sthamly web: Google Analytics 4 (G-63TFFQXTB2). Alag file mein hai taaki CSP mein inline script ki zaroorat na pade.
// Sirf page views aur buniyadi interactions jaate hain. Passwords, chat ka text ya phone number kabhi nahi bheje jaate.
(function () {
  var ID = "G-63TFFQXTB2";
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = gtag;
  gtag("js", new Date());
  gtag("config", ID, { anonymize_ip: true });
  // Third-party script pehli screen ke baad: user ki pehli harkat par, ya page load ke 8 second baad (jo pehle ho).
  // Queue (dataLayer) pehle se bhar chuka hai, to page view kho nahi jaata.
  var loaded = false;
  function loadTag() {
    if (loaded) return;
    loaded = true;
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + ID;
    document.head.appendChild(s);
    ["pointerdown", "keydown", "touchstart", "scroll"].forEach(function (ev) {
      window.removeEventListener(ev, loadTag, { passive: true });
    });
  }
  function arm() {
    ["pointerdown", "keydown", "touchstart", "scroll"].forEach(function (ev) {
      window.addEventListener(ev, loadTag, { passive: true, once: true });
    });
    setTimeout(loadTag, 8000);
  }
  if (document.readyState === "complete") arm();
  else window.addEventListener("load", arm, { once: true });
})();
