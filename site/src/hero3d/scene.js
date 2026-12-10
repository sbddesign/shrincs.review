// The home hero as a tactical map of space. The sun at the center is Bitcoin. Around it:
// range rings, bearing ticks and a slow sweep in the orbit plane; dashed approach lanes spiral into the sun,
// with fighter wings flying three of them; capital ships hold station on the rings; three unidentified
// contacts (the only red) sit at the edge of the plot and brighten as the sweep passes.
// Loaded by /js/hero3d.js when WebGL works; with reduced motion it renders one still frame.
import {
  AddEquation, AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, CatmullRomCurve3, Color, CustomBlending, DoubleSide, Group, Line,
  LineBasicMaterial, LineDashedMaterial, LineSegments, Mesh, MeshBasicMaterial, PerspectiveCamera, Points, RingGeometry, PointsMaterial, Scene, SrcAlphaFactor, SRGBColorSpace, OneFactor,
  Sprite, SpriteMaterial, TubeGeometry, Vector3, WebGLRenderer,
} from "three";
import { bracketTexture, contactTexture, shipTexture, textTexture } from "./ships.js";

const GOLD = new Color("#ffc35a");
const GOLD_HI = new Color("#fff0c4");
const VIOLET = new Color("#8a5cff");

// Deterministic PRNG so every visitor sees the same composition.
function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function radialTexture(stops, size = 256) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [o, col] of stops) grad.addColorStop(o, col);
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

export function mount(host, opts = {}) {
  const small = opts.small ?? false;
  let still = opts.still ?? false;
  const rand = rng(1729);
  const scene = new Scene();
  const camera = new PerspectiveCamera(38, 3 / 2, 0.1, 100);
  // Own canvas: three only adds an inline style to canvases it creates itself (the CSP test forbids style="").
  const canvas = document.createElement("canvas");
  const renderer = new WebGLRenderer({ canvas, antialias: !small, alpha: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = SRGBColorSpace;
  canvas.className = "sp-canvas";
  canvas.setAttribute("aria-hidden", "true");
  host.appendChild(canvas);

  const world = new Group();
  world.rotation.x = 0.32; // tilt the orbit plane toward the camera
  scene.add(world);
  world.updateMatrixWorld();

  // ---- Orb: filament great-circles + bright nodes + layered glow ----
  const orb = new Group();
  const R = 1.25;
  const filaments = small ? 16 : 24;
  const fPos = [];
  for (let f = 0; f < filaments; f++) {
    const axis = new Vector3(rand() * 2 - 1, rand() * 2 - 1, rand() * 2 - 1).normalize();
    const u = new Vector3().crossVectors(axis, new Vector3(0.3, 1, 0.1)).normalize();
    const v = new Vector3().crossVectors(axis, u);
    const span = Math.PI * (1.3 + rand() * 0.7), start = rand() * Math.PI * 2, r = R * (0.97 + rand() * 0.03);
    const n = 48;
    for (let k = 0; k < n; k++) {
      const a0 = start + (span * k) / n, a1 = start + (span * (k + 1)) / n;
      const p0 = u.clone().multiplyScalar(Math.cos(a0) * r).addScaledVector(v, Math.sin(a0) * r);
      const p1 = u.clone().multiplyScalar(Math.cos(a1) * r).addScaledVector(v, Math.sin(a1) * r);
      fPos.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z);
    }
  }
  const fGeo = new BufferGeometry();
  fGeo.setAttribute("position", new BufferAttribute(new Float32Array(fPos), 3));
  const fMat = new LineBasicMaterial({ color: GOLD, transparent: true, opacity: 0.42, blending: AdditiveBlending, depthWrite: false });
  const fil = new LineSegments(fGeo, fMat);
  orb.add(fil);

  const nodeCount = small ? 40 : 70;
  const nPos = new Float32Array(nodeCount * 3);
  for (let i = 0; i < nodeCount; i++) {
    const p = new Vector3(rand() * 2 - 1, rand() * 2 - 1, rand() * 2 - 1).normalize().multiplyScalar(R * (0.93 + rand() * 0.07));
    nPos.set([p.x, p.y, p.z], i * 3);
  }
  const dot = radialTexture([[0, "rgba(255,255,240,1)"], [0.25, "rgba(255,220,140,0.9)"], [1, "rgba(255,170,60,0)"]], 64);
  const nGeo = new BufferGeometry();
  nGeo.setAttribute("position", new BufferAttribute(nPos, 3));
  const nodes = new Points(nGeo, new PointsMaterial({ size: 0.11, map: dot, color: GOLD_HI, transparent: true, blending: AdditiveBlending, depthWrite: false, sizeAttenuation: true }));
  orb.add(nodes);

  const inner = new Sprite(new SpriteMaterial({ map: radialTexture([[0, "rgba(255,236,190,0.95)"], [0.35, "rgba(255,180,80,0.55)"], [0.7, "rgba(200,110,40,0.12)"], [1, "rgba(0,0,0,0)"]]), blending: AdditiveBlending, depthWrite: false, transparent: true }));
  inner.scale.setScalar(R * 2.3);
  const halo = new Sprite(new SpriteMaterial({ map: radialTexture([[0, "rgba(255,190,90,0.5)"], [0.4, "rgba(255,160,60,0.14)"], [1, "rgba(0,0,0,0)"]]), blending: AdditiveBlending, depthWrite: false, transparent: true }));
  halo.scale.setScalar(R * 5.2);
  orb.add(inner, halo);
  world.add(orb);

  // ---- Tactical plot: range rings, bearing spokes and ticks, a slow sweep (all in the orbit plane) ----
  const RINGS = [2.2, 3.3, 4.4, 5.5];
  const plot = new Group();
  world.add(plot);
  const ringMat = new LineDashedMaterial({ color: VIOLET, dashSize: 0.12, gapSize: 0.09, transparent: true, opacity: 0.32, blending: AdditiveBlending, depthWrite: false });
  RINGS.forEach((rr, i) => {
    const pts = [];
    for (let k = 0; k <= 192; k++) { const a = (k / 192) * Math.PI * 2; pts.push(new Vector3(Math.cos(a) * rr, 0, Math.sin(a) * rr)); }
    const l = new Line(new BufferGeometry().setFromPoints(pts), i === RINGS.length - 1 ? new LineBasicMaterial({ color: VIOLET, transparent: true, opacity: 0.38, blending: AdditiveBlending, depthWrite: false }) : ringMat);
    l.computeLineDistances();
    plot.add(l);
  });
  const OUT = RINGS[RINGS.length - 1];
  const tick = [];
  for (let k = 0; k < 72; k++) {
    const a = (k / 72) * Math.PI * 2, len = k % 6 === 0 ? 0.28 : 0.11;
    tick.push(Math.cos(a) * OUT, 0, Math.sin(a) * OUT, Math.cos(a) * (OUT + len), 0, Math.sin(a) * (OUT + len));
    if (k % 6 === 0) tick.push(Math.cos(a) * R * 1.6, 0, Math.sin(a) * R * 1.6, Math.cos(a) * OUT, 0, Math.sin(a) * OUT);
  }
  const tGeo = new BufferGeometry();
  tGeo.setAttribute("position", new BufferAttribute(new Float32Array(tick), 3));
  plot.add(new LineSegments(tGeo, new LineBasicMaterial({ color: new Color("#a88cff"), transparent: true, opacity: 0.16, blending: AdditiveBlending, depthWrite: false })));
  if (!small) {
    // bearings every 30 degrees, 000 at the far side of the plot
    for (let k = 0; k < 12; k++) {
      const a = -Math.PI / 2 + (k / 12) * Math.PI * 2;
      const tex = new CanvasTexture(textTexture(String(k * 30).padStart(3, "0")));
      tex.colorSpace = SRGBColorSpace;
      const s = new Sprite(new SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0.8 }));
      s.scale.set(0.5, 0.19, 1);
      s.position.set(Math.cos(a) * (OUT + 0.55), 0, Math.sin(a) * (OUT + 0.55));
      plot.add(s);
    }
  }
  // sweep: a flat wedge between the innermost and outermost range rings, bright on its leading edge, fading behind
  const SW = 0.75, SW_IN = RINGS[0];
  const swGeo = new RingGeometry(SW_IN, OUT, 64, 4, 0, SW);
  {
    // premultiplied light: color is scaled by its own alpha, so the canvas never holds rgb > alpha
    // (an alpha-free additive wedge made some compositors draw it as an opaque white block)
    const p = swGeo.attributes.position, col = new Float32Array(p.count * 4);
    for (let v = 0; v < p.count; v++) {
      const a = Math.atan2(p.getY(v), p.getX(v));
      const rr = Math.hypot(p.getX(v), p.getY(v));
      const f = Math.pow(1 - Math.min(1, Math.max(0, a / SW)), 3) * 0.13 * Math.min(1, (rr - SW_IN) / 1.2);
      col[v * 4] = 0.75; col[v * 4 + 1] = 0.6; col[v * 4 + 2] = 1.0; col[v * 4 + 3] = f;
    }
    swGeo.setAttribute("color", new BufferAttribute(col, 4));
  }
  const sweepMat = new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: DoubleSide });
  Object.assign(sweepMat, { blending: CustomBlending, blendEquation: AddEquation, blendSrc: SrcAlphaFactor, blendDst: OneFactor, blendSrcAlpha: OneFactor, blendDstAlpha: OneFactor });
  const sweep = new Mesh(swGeo, sweepMat);
  sweep.rotation.x = Math.PI / 2;
  const sweepArm = new Group();
  sweepArm.add(sweep);
  plot.add(sweepArm);
  const SWEEP_RATE = 0.22; // rad/s

  // ---- Approach lanes: dashed vectors from the plot's edge that spiral gently into the sun ----
  const paths = [];
  const tubeMat = new MeshBasicMaterial({ vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false });
  // brightness falls off by distance from the sun so every lane dissolves into its glow
  const near = (d) => { const x = Math.min(1, Math.max(0, (d - R * 1.02) / (R * 0.5))); return x * x * (3 - 2 * x); };
  const lanes = [
    [-2.55, 5.9, 0.5], [-1.75, 6.2, -0.3], [-0.95, 5.6, 0.35], [-0.15, 6.4, -0.45],
    [0.75, 6.0, 0.25], [1.55, 5.4, -0.2], [2.35, 6.1, 0.4],
  ];
  lanes.forEach(([a0, r0, y0], i) => {
    const dir = i % 2 ? 1 : -1;
    const turns = (0.1 + rand() * 0.1) * Math.PI * 2 * dir;
    const skim = R * 1.03;
    const pts = [];
    const N = 10;
    for (let k = 0; k <= N; k++) {
      const t = k / N, ease = 1 - Math.pow(1 - t, 1.6);
      const ang = a0 + turns * ease, rad = r0 + (skim - r0) * ease;
      pts.push(new Vector3(Math.cos(ang) * rad, y0 * (1 - t) * (1 - t), Math.sin(ang) * rad));
    }
    const aEnd = a0 + turns, tail = [];
    for (let k = 1; k <= 4; k++) { const ang = aEnd + dir * k * 0.16; tail.push(new Vector3(Math.cos(ang) * skim, 0, Math.sin(ang) * skim)); }
    const poly = (ps) => ps.reduce((acc, p, k) => (k ? acc + p.distanceTo(ps[k - 1]) : 0), 0);
    const uTail = poly(pts) / (poly(pts) + poly([pts[pts.length - 1], ...tail]));
    const curve = new CatmullRomCurve3([...pts, ...tail], false, "centripetal");
    const base = i % 3 === 1 ? GOLD.clone().multiplyScalar(0.62) : VIOLET.clone().multiplyScalar(0.66);
    const segs = small ? 120 : 220, radial = 4;
    const geo = new TubeGeometry(curve, segs, 0.009 + rand() * 0.005, radial, false);
    const pa = geo.attributes.position, col = new Float32Array(pa.count * 3);
    for (let v = 0; v < pa.count; v++) {
      const seg = Math.floor(v / (radial + 1));
      const u = seg / segs;
      const dash = seg % 7 < 4 ? 1 : 0.18;
      const f = near(Math.hypot(pa.getX(v), pa.getY(v), pa.getZ(v))) * Math.min(1, u / 0.06) * dash;
      col[v * 3] = base.r * f; col[v * 3 + 1] = base.g * f; col[v * 3 + 2] = base.b * f;
    }
    geo.setAttribute("color", new BufferAttribute(col, 3));
    world.add(new Mesh(geo, tubeMat));
    paths.push({ curve, uTail, speed: 0.035 + rand() * 0.03, offset: rand() });
  });

  // ---- Ships ----
  const tex = (c) => { const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 4; return t; };
  const shipTex = { capital: tex(shipTexture("capital", 256)), carrier: tex(shipTexture("carrier", 256)), frigate: tex(shipTexture("frigate", 192)), fighter: tex(shipTexture("fighter", 128)) };
  const shipMat = (kind) => new SpriteMaterial({ map: shipTex[kind], transparent: true, depthWrite: false });
  const ships = [];
  // patrols hold station on a range ring and drift slowly along it; heading is the direction of travel
  const patrols = [
    ["capital", 3.3, -2.35, 0.25, 1.15, 0.016, "BB-01"],
    ["carrier", 4.4, 2.75, -0.15, 0.95, -0.012, "CV-02"],
    ["capital", 4.4, -0.7, -0.35, 1.05, 0.013, small ? "" : "BB-03"],
    ["frigate", 2.2, 0.55, 0.1, 0.62, -0.03, ""],
    ["frigate", 3.3, 1.6, 0.2, 0.6, 0.02, ""],
    ["frigate", 2.2, -1.25, -0.1, 0.58, 0.028, ""],
  ];
  patrols.forEach(([kind, rr, a, y, size, w, label]) => {
    const s = new Sprite(shipMat(kind));
    s.scale.setScalar(size);
    s.renderOrder = 3;
    world.add(s);
    let br = null;
    if (label) {
      br = new Sprite(new SpriteMaterial({ map: tex(bracketTexture(label)), transparent: true, depthWrite: false, opacity: 0.85 }));
      br.scale.setScalar(size * 1.35);
      br.renderOrder = 3;
      world.add(br);
    }
    ships.push({ s, br, kind: "patrol", rr, a, y, w, phase: rand() * Math.PI * 2 });
  });
  // fighter wings fly three of the approach lanes in loose V formation
  const V = [[0, 0], [-0.22, 0.2], [0.22, 0.2]];
  [0, 3, 5].forEach((li, wi) => {
    const p = paths[li];
    V.slice(0, small ? 2 : 3).forEach((o) => {
      const s = new Sprite(shipMat("fighter"));
      s.scale.setScalar(0.34);
      s.renderOrder = 3;
      world.add(s);
      ships.push({ s, kind: "wing", p, o, u0: wi * 0.31 });
    });
  });
  // unidentified contacts at the edge of the plot (the only red in the frame)
  const contactMap = tex(contactTexture());
  const contacts = [[-1.25, 6.05, 0.15], [-0.35, 6.3, -0.1], [2.9, 6.2, 0.2]].map(([a, rr, y], i) => {
    const s = new Sprite(new SpriteMaterial({ map: contactMap, transparent: true, depthWrite: false, opacity: 0.75 }));
    s.scale.setScalar(0.3);
    s.renderOrder = 3;
    world.add(s);
    let br = null;
    if (i === 1 && !small) {
      br = new Sprite(new SpriteMaterial({ map: tex(bracketTexture("UNK-07")), transparent: true, depthWrite: false, opacity: 0.7 }));
      br.scale.setScalar(0.75);
      br.renderOrder = 3;
      world.add(br);
    }
    return { s, br, a, rr, y, phase: rand() * Math.PI * 2 };
  });

  // sparks traveling along every path toward the orb
  const perPath = small ? 4 : 7;
  const sparkCount = paths.length * perPath;
  const sPos = new Float32Array(sparkCount * 3);
  const sGeo = new BufferGeometry();
  const sCol = new Float32Array(sparkCount * 3);
  sGeo.setAttribute("position", new BufferAttribute(sPos, 3));
  sGeo.setAttribute("color", new BufferAttribute(sCol, 3));
  const sparks = new Points(sGeo, new PointsMaterial({ size: 0.13, map: dot, vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false }));
  world.add(sparks);

  // sparse dust
  const dustN = small ? 120 : 260;
  const dPos = new Float32Array(dustN * 3);
  for (let i = 0; i < dustN; i++) dPos.set([(rand() - 0.5) * 18, (rand() - 0.5) * 9, (rand() - 0.5) * 10 - 3], i * 3);
  const dGeo = new BufferGeometry();
  dGeo.setAttribute("position", new BufferAttribute(dPos, 3));
  scene.add(new Points(dGeo, new PointsMaterial({ size: 0.035, map: dot, color: new Color("#d8c4ff"), transparent: true, opacity: 0.55, blending: AdditiveBlending, depthWrite: false })));

  // ---- Camera rig: slow drift + light pointer response ----
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  const onMove = (e) => {
    const r = host.getBoundingClientRect();
    pointer.tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
    pointer.ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
  };
  window.addEventListener("pointermove", onMove, { passive: true });

  const _p = new Vector3(), _d = new Vector3(), _side = new Vector3(), _up = new Vector3(0, 1, 0), _a = new Vector3(), _b = new Vector3();
  // screen-space angle for a sprite whose art points up, traveling along dir (world-local) from p
  function screenAngle(p, dir) {
    _a.copy(p); world.localToWorld(_a).project(camera);
    _b.copy(p).addScaledVector(dir, 0.25); world.localToWorld(_b).project(camera);
    return Math.atan2(_b.y - _a.y, (_b.x - _a.x) * camera.aspect) - Math.PI / 2;
  }

  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // keep the whole constellation in frame on narrow screens by backing the camera off
    camera.userData.dist = 9.2 * Math.max(1, (1.5 / camera.aspect) * 0.92);
    // on wide screens the hero is height-capped so the CTA clears the fold; move in to keep the scene's size
    if (camera.aspect > 1.5) camera.userData.dist *= Math.min(1, Math.max(0.8, h / 560));
    camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(host);
  resize();

  let running = false, raf = 0, last = performance.now(), t = 6;
  function draw() {
    pointer.x += (pointer.tx - pointer.x) * 0.04;
    pointer.y += (pointer.ty - pointer.y) * 0.04;
    const d = camera.userData.dist || 9.2;
    const yaw = Math.sin(t * 0.07) * 0.16 + pointer.x * 0.12;
    const pitch = 0.2 + Math.sin(t * 0.05) * 0.05 - pointer.y * 0.07;
    camera.position.set(Math.sin(yaw) * d, Math.sin(pitch) * d, Math.cos(yaw) * d);
    camera.lookAt(0, 0.3, 0);

    orb.rotation.y = t * 0.08;
    orb.rotation.x = Math.sin(t * 0.11) * 0.15;
    const pulse = 1 + Math.sin(t * 1.1) * 0.04;
    inner.scale.setScalar(R * 2.3 * pulse);
    halo.material.opacity = 0.85 + Math.sin(t * 0.9) * 0.15;

    camera.updateMatrixWorld();
    const TAU = Math.PI * 2;
    const phi = t * SWEEP_RATE;
    sweepArm.rotation.y = phi;
    for (const sh of ships) {
      if (sh.kind === "patrol") {
        const ang = sh.a + sh.w * t, sg = Math.sign(sh.w);
        _p.set(Math.cos(ang) * sh.rr, sh.y + Math.sin(t * 0.4 + sh.phase) * 0.03, Math.sin(ang) * sh.rr);
        _d.set(-Math.sin(ang) * sg, 0, Math.cos(ang) * sg);
        sh.s.position.copy(_p);
        sh.s.material.rotation = screenAngle(_p, _d);
        if (sh.br) sh.br.position.copy(_p);
      } else {
        const p = sh.p;
        const u = ((sh.u0 + t * 0.02) % 1) * p.uTail;
        const pt = p.curve.getPointAt(u), tan = p.curve.getTangentAt(u);
        _side.crossVectors(tan, _up).normalize();
        _p.copy(pt).addScaledVector(_side, sh.o[0]).addScaledVector(tan, -sh.o[1]);
        sh.s.position.copy(_p);
        sh.s.material.rotation = screenAngle(_p, tan);
        sh.s.material.opacity = near(_p.length() * 0.92) * Math.min(1, u / 0.05);
      }
    }
    for (const c of contacts) {
      const rr = c.rr - 0.06 * Math.sin(t * 0.05 + c.phase);
      c.s.position.set(Math.cos(c.a) * rr, c.y, Math.sin(c.a) * rr);
      if (c.br) c.br.position.copy(c.s.position);
      const lag = (((c.a + phi) % TAU) + TAU) % TAU;
      const ping = Math.exp(-lag * 2.2);
      c.s.material.opacity = 0.5 + 0.5 * ping;
      c.s.scale.setScalar(0.28 * (1 + 0.35 * ping));
    }

    let k = 0;
    for (const p of paths) {
      for (let j = 0; j < perPath; j++) {
        const u = (p.offset + j / perPath + t * p.speed) % 1;
        const pt = p.curve.getPointAt(u);
        const f = near(pt.length()) * Math.min(1, u / 0.06);
        sCol[k] = GOLD_HI.r * f; sCol[k + 1] = GOLD_HI.g * f; sCol[k + 2] = GOLD_HI.b * f;
        sPos[k++] = pt.x; sPos[k++] = pt.y; sPos[k++] = pt.z;
      }
    }
    sGeo.attributes.position.needsUpdate = true;
    sGeo.attributes.color.needsUpdate = true;
    renderer.render(scene, camera);
  }
  function frame(now) {
    raf = requestAnimationFrame(frame);
    t += Math.min(0.05, (now - last) / 1000);
    last = now;
    draw();
  }
  function start() { if (!running && !still) { running = true; last = performance.now(); raf = requestAnimationFrame(frame); } }
  function stop() { running = false; cancelAnimationFrame(raf); }
  function freeze() { stop(); still = true; pointer.x = pointer.tx = pointer.y = pointer.ty = 0; draw(); }

  if (still) {
    window.removeEventListener("pointermove", onMove);
    ro.disconnect();
    new ResizeObserver(() => { resize(); draw(); }).observe(host);
    draw();
  } else {
    start();
    // only animate while visible
    const io = new IntersectionObserver(([e]) => (e.isIntersecting && !document.hidden ? start() : stop()));
    io.observe(host);
    document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));
  }

  return { canvas, stop, freeze };
}
