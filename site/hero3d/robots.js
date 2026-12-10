// Seven original "agent robot face" emblems in the hero's flat, overlapping violet/gold style.
// Shapes are drawn with "screen" compositing so overlaps blend into lighter colours.
const VIO = "rgba(132,100,255,0.92)";
const LAV = "rgba(190,160,255,0.6)";
const GLD = "rgba(255,196,92,0.92)";
const AMB = "rgba(236,142,58,0.8)";

function rr(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}
function circ(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); }
function poly(g, pts) { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); }
function fill(g, c) { g.fillStyle = c; g.fill(); }
function stroke(g, c, w) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = "round"; g.lineJoin = "round"; g.stroke(); }

export const ROBOTS = [
  // 1. classic: rounded head, ball antenna, round eyes, ear bolts
  (g, s) => {
    g.globalCompositeOperation = "screen";
    rr(g, -0.3 * s, -0.2 * s, 0.6 * s, 0.46 * s, 0.11 * s); fill(g, VIO);
    circ(g, -0.31 * s, 0.03 * s, 0.07 * s); fill(g, AMB);
    circ(g, 0.31 * s, 0.03 * s, 0.07 * s); fill(g, AMB);
    g.beginPath(); g.moveTo(0, -0.2 * s); g.lineTo(0, -0.33 * s); stroke(g, GLD, 0.035 * s);
    circ(g, 0, -0.36 * s, 0.06 * s); fill(g, GLD);
    circ(g, -0.12 * s, -0.01 * s, 0.075 * s); fill(g, GLD);
    circ(g, 0.12 * s, -0.01 * s, 0.075 * s); fill(g, GLD);
    rr(g, -0.13 * s, 0.12 * s, 0.26 * s, 0.05 * s, 0.025 * s); fill(g, LAV);
  },
  // 2. visor: round head with a wide gold visor and a layered second shell
  (g, s) => {
    g.globalCompositeOperation = "screen";
    circ(g, 0, 0.03 * s, 0.3 * s); fill(g, VIO);
    rr(g, -0.14 * s, 0.13 * s, 0.28 * s, 0.11 * s, 0.05 * s); fill(g, LAV);
    rr(g, -0.31 * s, -0.08 * s, 0.62 * s, 0.15 * s, 0.075 * s); fill(g, GLD);
    g.beginPath(); g.moveTo(-0.14 * s, -0.24 * s); g.lineTo(-0.22 * s, -0.4 * s); stroke(g, GLD, 0.03 * s);
    g.beginPath(); g.moveTo(0.1 * s, -0.25 * s); g.lineTo(0.18 * s, -0.4 * s); stroke(g, AMB, 0.03 * s);
    rr(g, -0.08 * s, 0.16 * s, 0.16 * s, 0.04 * s, 0.02 * s); fill(g, GLD);
  },
  // 3. hex head, triangle eyes, grille mouth
  (g, s) => {
    g.globalCompositeOperation = "screen";
    const h = [];
    for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + (k * Math.PI) / 3; h.push([Math.cos(a) * 0.34 * s, Math.sin(a) * 0.34 * s + 0.02 * s]); }
    poly(g, h); fill(g, VIO);
    circ(g, -0.24 * s, 0.02 * s, 0.03 * s); fill(g, LAV);
    circ(g, 0.24 * s, 0.02 * s, 0.03 * s); fill(g, LAV);
    poly(g, [[-0.2 * s, -0.1 * s], [-0.04 * s, -0.1 * s], [-0.12 * s, 0.02 * s]]); fill(g, GLD);
    poly(g, [[0.04 * s, -0.1 * s], [0.2 * s, -0.1 * s], [0.12 * s, 0.02 * s]]); fill(g, GLD);
    for (let k = -1; k <= 1; k++) { rr(g, (k * 0.07 - 0.018) * s, 0.09 * s, 0.036 * s, 0.11 * s, 0.018 * s); fill(g, AMB); }
  },
  // 4. cyclops capsule with twin antennae
  (g, s) => {
    g.globalCompositeOperation = "screen";
    rr(g, -0.22 * s, -0.26 * s, 0.44 * s, 0.6 * s, 0.22 * s); fill(g, VIO);
    g.beginPath(); g.moveTo(-0.06 * s, -0.25 * s); g.lineTo(-0.16 * s, -0.42 * s); stroke(g, GLD, 0.03 * s);
    g.beginPath(); g.moveTo(0.06 * s, -0.25 * s); g.lineTo(0.16 * s, -0.42 * s); stroke(g, GLD, 0.03 * s);
    circ(g, 0, -0.02 * s, 0.15 * s); fill(g, GLD);
    circ(g, 0, -0.02 * s, 0.07 * s); fill(g, VIO);
    rr(g, -0.12 * s, 0.17 * s, 0.24 * s, 0.05 * s, 0.025 * s); fill(g, LAV);
  },
  // 5. cut-corner square, offset echo shell, square eyes, smile
  (g, s) => {
    g.globalCompositeOperation = "screen";
    const c = 0.09, w = 0.3;
    const oct = (dx, dy, k) => poly(g, [[(-w + c) * k + dx, -w * k + dy], [(w - c) * k + dx, -w * k + dy], [w * k + dx, (-w + c) * k + dy], [w * k + dx, (w - c) * k + dy], [(w - c) * k + dx, w * k + dy], [(-w + c) * k + dx, w * k + dy], [-w * k + dx, (w - c) * k + dy], [-w * k + dx, (-w + c) * k + dy]].map(([x, y]) => [x * s, y * s]));
    oct(0, 0.02, 1); fill(g, VIO);
    circ(g, -0.2 * s, 0.1 * s, 0.035 * s); fill(g, LAV);
    circ(g, 0.2 * s, 0.1 * s, 0.035 * s); fill(g, LAV);
    rr(g, -0.165 * s, -0.12 * s, 0.11 * s, 0.11 * s, 0.02 * s); fill(g, GLD);
    rr(g, 0.055 * s, -0.12 * s, 0.11 * s, 0.11 * s, 0.02 * s); fill(g, GLD);
    g.beginPath(); g.arc(0, 0.06 * s, 0.13 * s, 0.2 * Math.PI, 0.8 * Math.PI); stroke(g, AMB, 0.035 * s);
  },
  // 6. dome head with headphones and a slit visor
  (g, s) => {
    g.globalCompositeOperation = "screen";
    g.beginPath(); g.arc(0, 0.0, 0.27 * s, Math.PI, 0); g.lineTo(0.27 * s, 0.26 * s); g.lineTo(-0.27 * s, 0.26 * s); g.closePath(); fill(g, VIO);
    g.beginPath(); g.arc(0, 0.0, 0.34 * s, Math.PI * 1.05, Math.PI * 1.95); stroke(g, GLD, 0.035 * s);
    rr(g, -0.39 * s, -0.08 * s, 0.14 * s, 0.22 * s, 0.06 * s); fill(g, GLD);
    rr(g, 0.25 * s, -0.08 * s, 0.14 * s, 0.22 * s, 0.06 * s); fill(g, AMB);
    rr(g, -0.2 * s, -0.02 * s, 0.4 * s, 0.08 * s, 0.04 * s); fill(g, LAV);
    circ(g, -0.09 * s, 0.02 * s, 0.035 * s); fill(g, GLD);
    circ(g, 0.09 * s, 0.02 * s, 0.035 * s); fill(g, GLD);
  },
  // 7. diamond head, slit eyes, zigzag antenna
  (g, s) => {
    g.globalCompositeOperation = "screen";
    poly(g, [[0, -0.32 * s], [0.34 * s, 0.02 * s], [0, 0.36 * s], [-0.34 * s, 0.02 * s]]); fill(g, VIO);
    circ(g, 0, -0.16 * s, 0.035 * s); fill(g, LAV);
    g.beginPath(); g.moveTo(0, -0.32 * s); g.lineTo(-0.05 * s, -0.37 * s); g.lineTo(0.04 * s, -0.41 * s); g.lineTo(-0.02 * s, -0.46 * s); stroke(g, GLD, 0.028 * s);
    rr(g, -0.18 * s, -0.03 * s, 0.13 * s, 0.05 * s, 0.025 * s); fill(g, GLD);
    rr(g, 0.05 * s, -0.03 * s, 0.13 * s, 0.05 * s, 0.025 * s); fill(g, GLD);
    circ(g, 0, 0.14 * s, 0.04 * s); fill(g, AMB);
  },
];
