// GA ko page load ke 1.5 second baad load karta hai, taaki homepage ki pehli JS mein GTM na ho.
// Inline script CSP (script-src 'self') mein block hoti hai, isliye ye alag file hai.
window.addEventListener("load", function () {
  setTimeout(function () {
    var s = document.createElement("script");
    s.src = "/ga.js";
    document.head.appendChild(s);
  }, 1500);
});
