// design/spirit-bomb-3d: progressive enhancement for the hero art. The static webp stays unless
// JS runs, WebGL works and reduced motion is off; only then is the 3D scene bundle fetched.
(function () {
  var host = document.querySelector("[data-hero3d]");
  if (!host || !window.matchMedia) return;
  var mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (mq.matches) return;
  try {
    var probe = document.createElement("canvas");
    if (!(probe.getContext("webgl2") || probe.getContext("webgl"))) return;
  } catch (e) { return; }
  var small = window.matchMedia("(max-width: 640px)").matches || (navigator.hardwareConcurrency || 8) <= 4;
  function run() {
    var api;
    try { api = window.__shrincsHero3d(host, { small: small }); } catch (e) { return; }
    // reveal after two frames so there is never a blank flash over the webp
    requestAnimationFrame(function () { requestAnimationFrame(function () { host.classList.add("is-3d"); }); });
    mq.addEventListener("change", function (e) { if (e.matches) { api.stop(); host.classList.remove("is-3d"); } });
  }
  function load() {
    var s = document.createElement("script");
    s.src = "/js/hero3d-scene.js";
    s.async = true;
    s.onload = run;
    document.head.appendChild(s);
  }
  if (document.readyState === "complete") load(); else window.addEventListener("load", load);
})();
