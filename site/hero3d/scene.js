// design/spirit-bomb-3d: the "many agents, one light" hero as a real 3D scene.
// Seven equal-size medallions sit at different depths around a filament orb; violet→gold light
// paths take indirect, curving routes into it. Perspective alone makes near medallions look bigger.
// Loaded by /js/hero3d.js when WebGL works; with reduced motion it renders one still frame.
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, CatmullRomCurve3, Color, Group, Line,
  LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial, PerspectiveCamera, Points, PointsMaterial, Scene, SRGBColorSpace,
  Sprite, SpriteMaterial, TubeGeometry, Vector3, WebGLRenderer,
} from "three";
import { ROBOTS } from "./robots.js";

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

// ---- Medallion art: glass disc, gold rim, one original geometric emblem each. ----
const EMBLEMS = [
  // wave ribbons
  (g, s) => {
    for (let k = 0; k < 3; k++) {
      g.beginPath();
      for (let x = -0.55; x <= 0.55; x += 0.02) {
        const y = Math.sin(x * 5.2 + k * 0.7) * 0.12 + (k - 1) * 0.11;
        x === -0.55 ? g.moveTo(s * x, s * y) : g.lineTo(s * x, s * y);
      }
      g.strokeStyle = k === 1 ? "rgba(255,200,110,0.95)" : "rgba(170,140,255,0.9)";
      g.lineWidth = s * 0.07;
      g.lineCap = "round";
      g.stroke();
    }
  },
  // eight-petal flower
  (g, s) => {
    for (let k = 0; k < 8; k++) {
      g.save();
      g.rotate((k * Math.PI) / 4);
      g.beginPath();
      g.ellipse(0, -s * 0.24, s * 0.1, s * 0.24, 0, 0, Math.PI * 2);
      g.fillStyle = k % 2 ? "rgba(255,190,100,0.55)" : "rgba(160,120,255,0.55)";
      g.fill();
      g.restore();
    }
    g.beginPath(); g.arc(0, 0, s * 0.06, 0, Math.PI * 2); g.fillStyle = "#ffe2a0"; g.fill();
  },
  // peaks
  (g, s) => {
    const tri = (x, w, h, c) => { g.beginPath(); g.moveTo(s * (x - w), s * 0.3); g.lineTo(s * x, s * (0.3 - h)); g.lineTo(s * (x + w), s * 0.3); g.closePath(); g.fillStyle = c; g.fill(); };
    tri(-0.18, 0.3, 0.5, "rgba(120,90,230,0.85)");
    tri(0.12, 0.34, 0.72, "rgba(255,180,90,0.85)");
    tri(0.3, 0.22, 0.42, "rgba(150,110,255,0.8)");
  },
  // swirl
  (g, s) => {
    for (let k = 0; k < 3; k++) {
      g.save(); g.rotate((k * 2 * Math.PI) / 3);
      g.beginPath();
      for (let t = 0; t <= 1; t += 0.02) {
        const r = s * 0.42 * t, a = t * 4.2;
        t === 0 ? g.moveTo(0, 0) : g.lineTo(r * Math.cos(a), r * Math.sin(a));
      }
      g.strokeStyle = k === 0 ? "rgba(255,195,100,0.95)" : "rgba(160,125,255,0.9)";
      g.lineWidth = s * 0.08; g.lineCap = "round"; g.stroke(); g.restore();
    }
  },
  // eight-point star
  (g, s) => {
    const star = (r1, r2, rot, c) => {
      g.beginPath();
      for (let k = 0; k < 16; k++) { const r = k % 2 ? r2 : r1; const a = rot + (k * Math.PI) / 8; g.lineTo(s * r * Math.cos(a), s * r * Math.sin(a)); }
      g.closePath(); g.fillStyle = c; g.fill();
    };
    star(0.42, 0.16, -Math.PI / 2, "rgba(150,115,255,0.85)");
    star(0.26, 0.1, -Math.PI / 2 + Math.PI / 8, "rgba(255,200,110,0.9)");
  },
  // stacked layers
  (g, s) => {
    for (let k = 2; k >= 0; k--) {
      g.beginPath();
      const y = s * (k * 0.15 - 0.13);
      g.moveTo(-s * 0.36, y); g.lineTo(0, y - s * 0.15); g.lineTo(s * 0.36, y); g.lineTo(0, y + s * 0.15); g.closePath();
      g.fillStyle = k === 0 ? "rgba(255,200,120,0.85)" : "rgba(150,115,255,0.7)"; g.fill();
      g.strokeStyle = "rgba(255,225,170,0.6)"; g.lineWidth = s * 0.015; g.stroke();
    }
  },
  // three cubes
  (g, s) => {
    const cube = (cx, cy, w) => {
      const p = (x, y) => [s * (cx + x), s * (cy + y)];
      const face = (pts, c) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(...p(x, y)) : g.moveTo(...p(x, y)))); g.closePath(); g.fillStyle = c; g.fill(); };
      face([[0, -w], [w * 0.87, -w / 2], [0, 0], [-w * 0.87, -w / 2]], "rgba(255,215,140,0.9)");
      face([[-w * 0.87, -w / 2], [0, 0], [0, w], [-w * 0.87, w / 2]], "rgba(150,115,255,0.85)");
      face([[w * 0.87, -w / 2], [0, 0], [0, w], [w * 0.87, w / 2]], "rgba(230,150,70,0.85)");
    };
    cube(-0.14, 0.1, 0.17); cube(0.14, 0.1, 0.17); cube(0, -0.15, 0.17);
  },
];

function medallionTexture(i, set) {
  const size = 256, c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d");
  const R = size * 0.36;
  g.translate(size / 2, size / 2);
  // outer warm halo
  const halo = g.createRadialGradient(0, 0, R * 0.9, 0, 0, size / 2);
  halo.addColorStop(0, "rgba(255,190,90,0.35)"); halo.addColorStop(1, "rgba(255,190,90,0)");
  g.fillStyle = halo; g.fillRect(-size / 2, -size / 2, size, size);
  // glass body
  const body = g.createRadialGradient(-R * 0.35, -R * 0.4, R * 0.1, 0, 0, R);
  body.addColorStop(0, "rgba(58,44,124,1)"); body.addColorStop(0.7, "rgba(26,19,70,1)"); body.addColorStop(1, "rgba(52,35,115,1)");
  g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.fillStyle = body; g.fill();
  // emblem, clipped to the disc
  g.save(); g.beginPath(); g.arc(0, 0, R * 0.92, 0, Math.PI * 2); g.clip();
  g.save();
  // robots sit at ~62% of their round-4 size, nudged down a touch so antennae and faces are optically centred
  if (set === EMBLEMS) set[i % set.length](g, R * 1.55);
  else { g.translate(0, R * 0.04); set[i % set.length](g, R * 1.27); }
  g.restore();
  g.restore();
  // rim: gold, brighter on the lower right where the orb light lands
  const rim = g.createLinearGradient(-R, -R, R, R);
  rim.addColorStop(0, "rgba(200,170,255,0.55)"); rim.addColorStop(1, "rgba(255,205,120,1)");
  g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.strokeStyle = rim; g.lineWidth = size * 0.022; g.stroke();
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function mount(host, opts = {}) {
  const small = opts.small ?? false;
  let still = opts.still ?? false;
  const emblemSet = opts.emblems === "classic" ? EMBLEMS : ROBOTS;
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
  world.rotation.x = 0.32; // tilt the orbit plane toward the camera, like the painting
  scene.add(world);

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

  // ---- Medallions: identical size, placed at varied depth and height, asymmetric ----
  const MED = 1.0;
  const places = [
    [-2.6, 1.45, -0.2], [-4.6, -0.2, -1.4], [-2.9, -1.0, 1.8], [1.6, -0.7, 1.9],
    [3.3, 0.85, -0.8], [3.0, -0.75, 1.5], [1.9, 1.9, -2.8],
  ];
  const meds = places.map((p, i) => {
    const s = new Sprite(new SpriteMaterial({ map: medallionTexture(i, emblemSet), transparent: true, depthWrite: false, depthTest: false }));
    s.renderOrder = 2; // drawn over the light paths, so a path never shows across a face
    s.scale.setScalar(MED * 1.45); // texture has halo margin; the disc itself is MED wide
    s.position.set(...p);
    s.userData.base = new Vector3(...p);
    s.userData.phase = rand() * Math.PI * 2;
    world.add(s);
    return s;
  });

  // ---- Light paths: indirect curves from each medallion into the orb ----
  const paths = [];
  // default camera position (t = 0, no pointer) expressed in the tilted world's local frame
  world.updateMatrixWorld();
  const camLocal = world.worldToLocal(new Vector3(0, Math.sin(0.1) * 9.2, 9.2));
  const RIM = MED * 0.52; // disc radius: texture disc is 0.72 of the sprite, sprite is MED * 1.45 wide
  const tubeMat = new MeshBasicMaterial({ vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false });
  // brightness along a path: soft start at the medallion, full in flight, dissolving as it skims the orb
  // fades by distance from the orb centre, so every path dissolves into the orb's glow as it reaches the surface
  const near = (d) => { const x = Math.min(1, Math.max(0, (d - R * 1.02) / (R * 0.5))); return x * x * (3 - 2 * x); };
  const fadeAt = (u, d) => near(d);
  meds.forEach((m, i) => {
    const routes = i % 3 === 0 && !small ? 2 : 1;
    for (let r = 0; r < routes; r++) {
      const from = m.userData.base.clone();
      // inward spiral in (roughly) the orbit plane; it arrives tangent to the orb at its equator,
      // then hugs the surface for a short arc and fades there, absorbed rather than stopping dead
      const a0 = Math.atan2(from.z, from.x), r0 = Math.hypot(from.x, from.z);
      const dir = (i + r) % 2 ? 1 : -1;
      const turns = (0.35 + rand() * 0.45) * Math.PI * 2 * dir;
      const lift = (rand() - 0.5) * 0.5;
      const skim = R * 1.03;
      const pts = [];
      const N = 9;
      for (let k = 0; k <= N; k++) {
        const t = k / N;
        const ease = 1 - Math.pow(1 - t, 2);
        const ang = a0 + turns * ease;
        const rad = r0 + (skim - r0) * ease + Math.sin(t * Math.PI) * (0.6 + r * 0.5);
        const y = from.y * (1 - t) * (1 - t) + lift * Math.sin(t * Math.PI) * (1 - t);
        pts.push(new Vector3(Math.cos(ang) * rad, y, Math.sin(ang) * rad));
      }
      const aEnd = a0 + turns;
      const tail = [];
      for (let k = 1; k <= 5; k++) {
        const ang = aEnd + dir * k * 0.17;
        tail.push(new Vector3(Math.cos(ang) * skim, 0, Math.sin(ang) * skim));
      }
      const poly = (ps) => ps.reduce((acc, p, k) => (k ? acc + p.distanceTo(ps[k - 1]) : 0), 0);
      const uTail = poly(pts) / (poly(pts) + poly([pts[pts.length - 1], ...tail]));
      // Start on the medallion's rim, never on its face. Medallions are camera-facing discs, so the start
      // point is offset from the centre within the plane facing the default camera, toward where the path
      // heads, just outside the ring (the ring's own stroke covers the camera lean and the small medallion bob).
      const c0 = pts[0].clone();
      while (pts.length > 3 && pts[1].distanceTo(c0) < RIM * 1.8) pts.splice(1, 1);
      const view = camLocal.clone().sub(c0).normalize();
      const out = pts[1].clone().sub(c0);
      out.addScaledVector(view, -out.dot(view)).normalize();
      pts[0] = c0.clone().addScaledVector(out, RIM * 1.03);
      const curve = new CatmullRomCurve3([...pts, ...tail], false, "centripetal");
      const base = (i + r) % 3 === 0 ? GOLD.clone().multiplyScalar(0.6) : VIOLET.clone().multiplyScalar(0.62);
      const segs = small ? 90 : 170, radial = 4;
      const geo = new TubeGeometry(curve, segs, 0.008 + rand() * 0.006, radial, false);
      const col = new Float32Array(geo.attributes.position.count * 3);
      for (let v = 0; v < geo.attributes.position.count; v++) {
        const pa = geo.attributes.position;
        const f = fadeAt(Math.floor(v / (radial + 1)) / segs, Math.hypot(pa.getX(v), pa.getY(v), pa.getZ(v)));
        col[v * 3] = base.r * f; col[v * 3 + 1] = base.g * f; col[v * 3 + 2] = base.b * f;
      }
      geo.setAttribute("color", new BufferAttribute(col, 3));
      world.add(new Mesh(geo, tubeMat));
      paths.push({ curve, uTail, speed: 0.05 + rand() * 0.05, offset: rand() });
    }
  });
  // a few long ellipses that read as orbits, like in the painting
  [[4.6, 2.0, 0.1, VIOLET, 0.3], [5.4, 2.6, -0.18, VIOLET, 0.18]].forEach(([a, b, tilt, col, op]) => {
    const pts = [];
    for (let k = 0; k <= 160; k++) { const t = (k / 160) * Math.PI * 2; pts.push(new Vector3(Math.cos(t) * a, Math.sin(t) * 0.25, Math.sin(t) * b)); }
    const geo = new BufferGeometry().setFromPoints(pts);
    const l = new Line(geo, new LineBasicMaterial({ color: col, transparent: true, opacity: op, blending: AdditiveBlending, depthWrite: false }));
    l.rotation.z = tilt;
    world.add(l);
  });

  // sparks travelling along every path toward the orb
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
    const pitch = 0.1 + Math.sin(t * 0.05) * 0.05 - pointer.y * 0.07;
    camera.position.set(Math.sin(yaw) * d, Math.sin(pitch) * d, Math.cos(yaw) * d);
    camera.lookAt(0, 0.15, 0);

    orb.rotation.y = t * 0.08;
    orb.rotation.x = Math.sin(t * 0.11) * 0.15;
    const pulse = 1 + Math.sin(t * 1.1) * 0.04;
    inner.scale.setScalar(R * 2.3 * pulse);
    halo.material.opacity = 0.85 + Math.sin(t * 0.9) * 0.15;

    meds.forEach((m) => {
      const b = m.userData.base, ph = m.userData.phase;
      m.position.set(b.x + Math.sin(t * 0.3 + ph) * 0.02, b.y + Math.sin(t * 0.45 + ph) * 0.025, b.z);
    });

    let k = 0;
    for (const p of paths) {
      for (let j = 0; j < perPath; j++) {
        const u = (p.offset + j / perPath + t * p.speed) % 1;
        const pt = p.curve.getPointAt(u);
        const f = fadeAt(u, pt.length());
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
