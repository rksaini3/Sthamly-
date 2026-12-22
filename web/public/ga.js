// Sthamly web: Google Analytics 4 (G-63TFFQXTB2). Alag file mein hai taaki CSP mein inline script ki zaroorat na pade.
// Sirf page views aur buniyadi interactions jaate hain. Passwords, chat ka text ya phone number kabhi nahi bheje jaate.
(function () {
  var ID = "G-63TFFQXTB2";
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = gtag;
  gtag("js", new Date());
  // Google Consent Mode: pehle sab "denied". Pehle "all" chuna ho to hi analytics granted (localStorage: sth_cookie_consent).
  var saved = null;
  try { saved = window.localStorage.getItem("sth_cookie_consent"); } catch (e) { saved = null; }
  gtag("consent", "default", { analytics_storage: saved === "all" ? "granted" : "denied", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" });
  gtag("config", ID, { anonymize_ip: true });
  // gtag.js page load ke turant baad lade (async). Pehle ise user ki pehli harkat ya 8 second tak roka jaata tha,
  // jisse jaldi chale jaane wale visitor GA mein dikhte hi nahi the. Queue (dataLayer) pehle se bhar chuka hai, to page view kho nahi jaata.
  function loadTag() {
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + ID;
    document.head.appendChild(s);
  }
  if (document.readyState === "complete") loadTag();
  else window.addEventListener("load", loadTag, { once: true });
})();
