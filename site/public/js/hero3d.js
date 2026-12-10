// design/spirit-bomb-3d: the hero art is the 3D scene. While its bundle loads only a soft CSS glow
// shows (never a different image). Reduced motion gets one still frame of the same scene; no WebGL
// gets a still exported from the scene (no-JS sees the same still via <noscript>).
(function () {
  var host = document.querySelector("[data-hero3d]");
  if (!host || !window.matchMedia) return;
  var mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  var gl = false;
  try {
    var probe = document.createElement("canvas");
    gl = !!(probe.getContext("webgl2") || probe.getContext("webgl"));
  } catch (e) { gl = false; }
  function showStill() {
    var img = new Image();
    img.src = host.getAttribute("data-still");
    img.width = 1536; img.height = 1024; img.alt = host.getAttribute("data-still-alt") || "";
    img.className = "sp-still sp-still-js";
    img.onload = function () { host.classList.add("is-still"); };
    host.appendChild(img);
  }
  if (!gl) { showStill(); return; }
  var small = window.matchMedia("(max-width: 640px)").matches || (navigator.hardwareConcurrency || 8) <= 4;
  var emblems = /[?&]emblems=classic\b/.test(location.search) ? "classic" : "robots";
  function run() {
    var api;
    try { api = window.__shrincsHero3d(host, { small: small, still: mq.matches, emblems: emblems }); } catch (e) { showStill(); return; }
    requestAnimationFrame(function () { requestAnimationFrame(function () { host.classList.add("is-3d"); }); });
    mq.addEventListener("change", function (e) { if (e.matches) api.freeze(); });
  }
  var s = document.createElement("script");
  s.src = "/js/hero3d-scene.js";
  s.async = true;
  s.onload = run;
  s.onerror = showStill;
  document.head.appendChild(s);
})();
