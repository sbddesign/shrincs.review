// design/war-room-hero: original flat spacecraft silhouettes for the tactical map, drawn on canvas.
// Every ship points "up" in its texture (bow at the top); the scene rotates the sprite to its heading.
// Palette: violet hulls, lavender panel lines, gold lit edges and engine glow. Red is only for contacts.

const HULL_A = "#4a37a8", HULL_B = "#21185a";
const PANEL = "rgba(196,176,255,0.75)";
const GOLD = "#ffc35a", GOLD_HI = "#ffe7b0";
export const ALERT = "#ff4d5e";

function poly(g, s, pts, mirror = true) {
  // pts are the right half (x >= 0), top to bottom; mirror closes the outline down the centre line
  const all = mirror ? [...pts, ...pts.slice().reverse().map(([x, y]) => [-x, y])] : pts;
  g.beginPath();
  all.forEach(([x, y], i) => (i ? g.lineTo(s * x, s * y) : g.moveTo(s * x, s * y)));
  g.closePath();
}

function hull(g, s, pts) {
  const grad = g.createLinearGradient(-s * 0.4, -s, s * 0.4, s);
  grad.addColorStop(0, HULL_A); grad.addColorStop(1, HULL_B);
  poly(g, s, pts);
  g.fillStyle = grad; g.fill();
  // lit edge: gold on the right (toward the sun in most of the composition), lavender elsewhere
  g.lineJoin = "round";
  g.lineWidth = s * 0.03; g.strokeStyle = PANEL; g.stroke();
  g.save(); g.beginPath(); g.rect(0, -s, s, s * 2); g.clip();
  poly(g, s, pts); g.lineWidth = s * 0.035; g.strokeStyle = GOLD; g.stroke();
  g.restore();
}

function engine(g, s, x, y, r) {
  const e = g.createRadialGradient(s * x, s * y, 0, s * x, s * y, s * r);
  e.addColorStop(0, "rgba(255,248,220,1)"); e.addColorStop(0.35, "rgba(255,190,90,0.9)"); e.addColorStop(1, "rgba(255,150,50,0)");
  g.fillStyle = e; g.beginPath(); g.arc(s * x, s * y, s * r, 0, Math.PI * 2); g.fill();
}

function line(g, s, x0, y0, x1, y1, w, c) {
  g.beginPath(); g.moveTo(s * x0, s * y0); g.lineTo(s * x1, s * y1); g.lineWidth = s * w; g.strokeStyle = c; g.lineCap = "round"; g.stroke();
}

const SHIPS = {
  // heavy line ship: long armoured wedge, spine, three turrets a side, triple drive
  capital(g, s) {
    for (const x of [-0.13, 0, 0.13]) engine(g, s, x, 0.86, 0.13);
    hull(g, s, [[0, -0.94], [0.1, -0.7], [0.17, -0.42], [0.2, -0.12], [0.31, 0.1], [0.31, 0.42], [0.22, 0.58], [0.21, 0.8], [0.06, 0.8]]);
    g.fillStyle = "rgba(120,96,220,0.9)"; poly(g, s, [[0, -0.6], [0.06, -0.5], [0.07, 0.62]]); g.fill();
    line(g, s, 0, -0.62, 0, 0.66, 0.018, GOLD_HI);
    // bridge tower
    g.fillStyle = "rgba(255,205,120,0.9)"; poly(g, s, [[0.05, 0.2], [0.11, 0.26], [0.11, 0.44]]); g.fill();
    for (const [x, y] of [[0.11, -0.36], [0.14, -0.14], [0.19, 0.18]]) for (const m of [-1, 1]) {
      g.beginPath(); g.arc(s * x * m, s * y, s * 0.05, 0, Math.PI * 2); g.fillStyle = "#2b2170"; g.fill();
      g.lineWidth = s * 0.018; g.strokeStyle = PANEL; g.stroke();
      line(g, s, x * m, y, x * m, y - 0.12, 0.016, GOLD);
    }
    for (const y of [0.0, 0.48]) line(g, s, -0.24, y, 0.24, y, 0.012, "rgba(196,176,255,0.45)");
  },
  // carrier: broad flat deck, open bow bay, offset island, twin drives
  carrier(g, s) {
    for (const x of [-0.15, 0.15]) engine(g, s, x, 0.84, 0.15);
    hull(g, s, [[0.12, -0.86], [0.24, -0.74], [0.34, -0.5], [0.34, 0.58], [0.25, 0.8], [0.08, 0.8]]);
    g.fillStyle = "#130e38"; g.fillRect(-s * 0.1, -s * 0.86, s * 0.2, s * 0.24);
    g.setLineDash([s * 0.07, s * 0.06]);
    line(g, s, 0, -0.58, 0, 0.66, 0.022, GOLD);
    g.setLineDash([]);
    line(g, s, -0.2, -0.5, -0.2, 0.6, 0.012, "rgba(196,176,255,0.5)");
    line(g, s, 0.2, -0.5, 0.2, -0.05, 0.012, "rgba(196,176,255,0.5)");
    g.fillStyle = "rgba(255,205,120,0.92)"; g.fillRect(s * 0.18, s * 0.02, s * 0.11, s * 0.3);
  },
  // escort: slim dagger with two drive pods on outriggers
  frigate(g, s) {
    for (const x of [-0.34, 0, 0.34]) engine(g, s, x, 0.74, 0.11);
    g.fillStyle = "#3a2b8c";
    for (const m of [-1, 1]) {
      poly(g, s, [[0.1 * m, 0.1], [0.4 * m, 0.28], [0.4 * m, 0.66], [0.28 * m, 0.66], [0.1 * m, 0.5]], false);
      g.fill(); g.lineWidth = s * 0.025; g.strokeStyle = m > 0 ? GOLD : PANEL; g.stroke();
    }
    hull(g, s, [[0, -0.9], [0.07, -0.55], [0.12, -0.1], [0.12, 0.5], [0.08, 0.72]]);
    line(g, s, 0, -0.5, 0, 0.5, 0.02, GOLD_HI);
  },
  // interceptor: swept delta with canards
  fighter(g, s) {
    engine(g, s, 0, 0.62, 0.2);
    hull(g, s, [[0, -0.86], [0.12, -0.3], [0.2, -0.38], [0.24, -0.26], [0.16, -0.06], [0.62, 0.46], [0.56, 0.54], [0.18, 0.34], [0.12, 0.56]]);
    line(g, s, 0, -0.6, 0, 0.36, 0.05, GOLD_HI);
  },
};

export function shipTexture(kind, size) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d");
  g.translate(size / 2, size / 2);
  SHIPS[kind](g, size * 0.46);
  return c;
}

// An unidentified contact: a small red diamond with a centre dot. Kept tiny; red is 1-2% of the frame.
export function contactTexture(size = 128) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d");
  const s = size * 0.5;
  g.translate(s, s);
  const glow = g.createRadialGradient(0, 0, 0, 0, 0, s);
  glow.addColorStop(0, "rgba(255,77,94,0.35)"); glow.addColorStop(1, "rgba(255,77,94,0)");
  g.fillStyle = glow; g.fillRect(-s, -s, size, size);
  g.beginPath(); g.moveTo(0, -s * 0.42); g.lineTo(s * 0.42, 0); g.lineTo(0, s * 0.42); g.lineTo(-s * 0.42, 0); g.closePath();
  g.lineWidth = s * 0.1; g.strokeStyle = ALERT; g.stroke();
  g.beginPath(); g.arc(0, 0, s * 0.1, 0, Math.PI * 2); g.fillStyle = ALERT; g.fill();
  return c;
}

// Screen-aligned HUD bracket with a short mono callsign under its lower-right corner.
export function bracketTexture(label, size = 256) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d");
  const h = size / 2, b = size * 0.3, arm = size * 0.07;
  g.translate(h, h);
  g.strokeStyle = "rgba(255,205,120,0.8)";
  g.lineWidth = size * 0.012;
  for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    g.beginPath(); g.moveTo(sx * b, sy * (b - arm)); g.lineTo(sx * b, sy * b); g.lineTo(sx * (b - arm), sy * b); g.stroke();
  }
  if (label) {
    g.font = `600 ${Math.round(size * 0.075)}px ui-monospace, "SF Mono", Menlo, Consolas, monospace`;
    g.fillStyle = "rgba(214,198,255,0.85)";
    g.textAlign = "right";
    g.textBaseline = "top";
    g.fillText(label, b, b + size * 0.03);
  }
  return c;
}

// Small mono bearing label for the outer range ring.
export function textTexture(text, w = 128, h = 48, color = "rgba(190,170,255,0.7)") {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const g = c.getContext("2d");
  g.font = `500 ${Math.round(h * 0.55)}px ui-monospace, "SF Mono", Menlo, Consolas, monospace`;
  g.fillStyle = color; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(text, w / 2, h / 2);
  return c;
}
