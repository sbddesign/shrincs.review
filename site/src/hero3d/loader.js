// The home hero art is a 3D scene. Vite bundles this module and splits three.js into its own chunk,
// which loads only after a WebGL probe succeeds. While it loads only a soft CSS glow shows. Reduced
// motion gets one still frame of the same scene. Without WebGL (or if the scene fails) the inline SVG
// drawing in the page is shown instead; without JavaScript, CSS shows that drawing directly.
const host = document.querySelector("[data-hero3d]");

function showStill() {
  if (host) host.classList.add("is-still");
}

function webgl() {
  try {
    const probe = document.createElement("canvas");
    return !!(probe.getContext("webgl2") || probe.getContext("webgl"));
  } catch {
    return false;
  }
}

if (host && window.matchMedia) {
  if (!webgl()) showStill();
  else {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const small = window.matchMedia("(max-width: 640px)").matches || (navigator.hardwareConcurrency || 8) <= 4;
    import("./scene.js")
      .then(({ mount }) => {
        const api = mount(host, { small, still: mq.matches });
        requestAnimationFrame(() => requestAnimationFrame(() => host.classList.add("is-3d")));
        mq.addEventListener("change", (e) => { if (e.matches) api.freeze(); });
      })
      .catch(showStill);
  }
}
