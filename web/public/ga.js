// Sthamly web: Google Analytics 4 (G-63TFFQXTB2). Alag file mein hai taaki CSP mein inline script ki zaroorat na pade.
// Sirf page views aur buniyadi interactions jaate hain. Passwords, chat ka text ya phone number kabhi nahi bheje jaate.
(function () {
  var ID = "G-63TFFQXTB2";
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = gtag;
  gtag("js", new Date());
  gtag("config", ID, { anonymize_ip: true });
  // Third-party script page load ke baad, taaki pehli screen ka JS aur network khaali na ho.
  // Queue (dataLayer) pehle se bhar chuka hai, to page view kho nahi jaata.
  function loadTag() {
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + ID;
    document.head.appendChild(s);
  }
  if (document.readyState === "complete") setTimeout(loadTag, 1500);
  else window.addEventListener("load", function () { setTimeout(loadTag, 1500); }, { once: true });
})();
