/* everything that's drawn. all of it is flat shapes on a canvas, and whole Nouns off a sheet. */
import { hash, looks, random } from "./rules.js";

export const FONT = 'Jost, Futura, "Avenir Next", "PingFang SC", "Hiragino Sans", "Apple SD Gothic Neo", "Noto Sans CJK SC", system-ui, sans-serif';
const TAU = Math.PI * 2;

export function canvas(w, h) {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h));
  return c;
}
const poly = (g, pts, fill) => {
  g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
  if (fill) { g.fillStyle = fill; g.fill(); }
};
const disc = (g, x, y, r, fill) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = fill; g.fill(); };
const oval = (g, x, y, rx, ry, fill, from = 0, to = TAU) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, from, to); g.fillStyle = fill; g.fill(); };
const line = (g, pts, stroke, width) => {
  g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.strokeStyle = stroke; g.lineWidth = width; g.lineCap = g.lineJoin = "round"; g.stroke();
};

/* a whole Noun, on whole pixels. x is its middle and y its feet, in the canvas's own pixels. */
export function noun(g, sheet, i, x, y, scale, cols = 20) {
  const s = Math.max(1, Math.floor(scale)), side = 32 * s;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false;
  g.drawImage(sheet, (i % cols) * 32, Math.floor(i / cols) * 32, 32, 32, Math.round(x - side / 2), Math.round(y - side), side, side);
  g.restore();
}

/* ---------------- presents ---------------- */
/* width and height of each shape when it's 100 wide */
const DIMS = { box: [100, 86], flat: [128, 46], tube: [58, 120], round: [112, 66], bicycle: [176, 112] };
export const sizeOf = (l, u) => { const [w, h] = DIMS[l.shape], k = (u / 100) * l.size; return { w: w * k, h: h * k, k }; };

function pattern(g, l, x, y, w, h, k) {
  g.fillStyle = l.ground; g.fillRect(x, y, w, h);
  const step = 22 * k;
  g.fillStyle = l.mark;
  if (l.paper === "stripes") {
    for (let i = -h; i < w; i += step) poly(g, [[x + i, y + h], [x + i + h, y], [x + i + h + step * 0.45, y], [x + i + step * 0.45, y + h]], l.mark);
    return;
  }
  if (l.paper === "checks") {
    g.globalAlpha = 0.55;
    for (let i = step * 0.3; i < w; i += step) g.fillRect(x + i, y, step * 0.42, h);
    for (let j = step * 0.3; j < h; j += step) g.fillRect(x, y + j, w, step * 0.42);
    g.globalAlpha = 1;
    return;
  }
  if (l.paper === "kraft") { // string round brown paper: nothing printed, a few creases
    g.globalAlpha = 0.25;
    for (let i = 0; i < 5; i++) line(g, [[x + w * ((i * 0.37) % 1), y + h * ((i * 0.53 + 0.1) % 1)], [x + w * ((i * 0.37 + 0.16) % 1), y + h * ((i * 0.53 + 0.2) % 1)]], l.mark, 1.6 * k);
    g.globalAlpha = 1;
    return;
  }
  for (let j = 0, row = 0; j < h + step; j += step, row++) for (let i = row % 2 ? step / 2 : 0; i < w + step; i += step) {
    const cx = x + i, cy = y + j + step * 0.25;
    if (l.paper === "dots") disc(g, cx, cy, 4.6 * k, l.mark);
    else if (l.paper === "stars") {
      g.beginPath();
      for (let a = 0; a < 10; a++) { const r = (a % 2 ? 3 : 7.4) * k, t = -Math.PI / 2 + (a * Math.PI) / 5; g.lineTo(cx + Math.cos(t) * r, cy + Math.sin(t) * r); }
      g.fillStyle = l.mark; g.fill();
    } else { // moons
      g.beginPath(); g.arc(cx, cy, 6.4 * k, -1.2, 2.3); g.quadraticCurveTo(cx + 0.5 * k, cy + 1 * k, cx + Math.cos(-1.2) * 6.4 * k, cy + Math.sin(-1.2) * 6.4 * k); g.fillStyle = l.mark; g.fill();
    }
  }
}

function bow(g, x, y, k, fill) {
  const loop = (d) => {
    g.beginPath(); g.moveTo(x, y);
    g.bezierCurveTo(x + d * 10 * k, y - 26 * k, x + d * 36 * k, y - 22 * k, x + d * 28 * k, y - 6 * k);
    g.bezierCurveTo(x + d * 22 * k, y + 3 * k, x + d * 8 * k, y + 1 * k, x, y);
    g.fillStyle = fill; g.fill();
    oval(g, x + d * 17 * k, y - 10 * k, 7 * k, 4.5 * k, "rgba(11,18,54,.28)");
  };
  poly(g, [[x, y], [x - 22 * k, y + 15 * k], [x - 13 * k, y + 14 * k], [x - 12 * k, y + 22 * k], [x + 3 * k, y + 2 * k]], fill);
  poly(g, [[x, y], [x + 24 * k, y + 13 * k], [x + 15 * k, y + 13 * k], [x + 15 * k, y + 21 * k], [x - 3 * k, y + 2 * k]], fill);
  loop(-1); loop(1);
  disc(g, x, y - 2 * k, 6.5 * k, fill);
  disc(g, x - 1.5 * k, y - 3.5 * k, 2.4 * k, "rgba(255,238,203,.45)");
}

const WARM = "rgba(255,184,31,.55)";
/* a present with its middle at x and its bottom on y. opts.bare leaves the ribbon off; opts.plain is the cardboard under the paper. */
export function present(g, l, x, y, u, { bare = false, lidless = false, plain = false } = {}) {
  const { w, h, k } = sizeOf(l, u);
  const L = plain ? { ...l, paper: "kraft", ground: "#a87a48", mark: "#8a6137" } : l;
  g.save(); g.translate(x, y);
  const string = L.paper === "kraft" && !plain;
  const rib = 13 * k;
  if (l.shape === "box" || l.shape === "flat") {
    const t = 17 * k, x0 = -w / 2, top = -h + t, front = h - t, side = 12 * k, fw = w - side;
    /* lid face, side, front */
    if (!lidless) poly(g, [[x0, top], [x0 + side * 1.3, -h], [x0 + w, -h], [x0 + fw, top]], L.ground);
    else poly(g, [[x0, top], [x0 + side * 1.3, -h], [x0 + w, -h], [x0 + fw, top]], "#4a2f18");
    if (!lidless) poly(g, [[x0, top], [x0 + side * 1.3, -h], [x0 + w, -h], [x0 + fw, top]], "rgba(255,255,255,.22)");
    poly(g, [[x0 + fw, top], [x0 + w, -h], [x0 + w, -t], [x0 + fw, 0]], L.ground);
    poly(g, [[x0 + fw, top], [x0 + w, -h], [x0 + w, -t], [x0 + fw, 0]], "rgba(11,18,54,.42)");
    g.save(); g.beginPath(); g.rect(x0, top, fw, front); g.clip(); pattern(g, L, x0, top, fw, front, k); g.restore();
    g.fillStyle = "rgba(11,18,54,.18)"; g.fillRect(x0, top, fw, 4 * k);
    g.fillStyle = WARM; g.fillRect(x0, top, 3 * k, front);
    if (plain && !lidless) { // packing tape: it's cardboard now
      const tx = x0 + fw * 0.4, tw = fw * 0.18;
      poly(g, [[tx, top], [tx + side * 1.3, -h], [tx + side * 1.3 + tw, -h], [tx + tw, top]], "rgba(255,238,203,.55)");
      g.fillStyle = "rgba(255,238,203,.45)"; g.fillRect(tx, top, tw, front * 0.34);
    }
    if (!bare) {
      const rx = x0 + fw / 2, rw = string ? 3 * k : rib;
      g.fillStyle = l.ribbon;
      g.fillRect(rx - rw / 2, top, rw, front);
      poly(g, [[rx - rw / 2, top], [rx - rw / 2 + side * 1.3, -h], [rx + rw / 2 + side * 1.3, -h], [rx + rw / 2, top]], l.ribbon);
      if (string || l.shape === "flat") g.fillRect(x0, top + front / 2 - rw / 3, fw, (rw * 2) / 3);
      bow(g, rx + side * 0.65, -h + t / 2, k * (string ? 0.72 : 1), l.ribbon);
    }
  } else if (l.shape === "tube" || l.shape === "round") {
    const rx = w / 2, ry = (l.shape === "tube" ? 9 : 15) * k, top = -h + ry, lid = (l.shape === "tube" ? 16 : 18) * k;
    const can = () => { g.beginPath(); g.moveTo(-rx, top); g.lineTo(-rx, -ry); g.ellipse(0, -ry, rx, ry, 0, Math.PI, 0, true); g.lineTo(rx, top); g.closePath(); };
    g.save(); can(); g.clip(); pattern(g, L, -rx, top - ry, w, h, k);
    g.fillStyle = "rgba(11,18,54,.16)"; g.fillRect(rx * 0.25, top - ry, rx, h);
    g.fillStyle = "rgba(11,18,54,.22)"; g.fillRect(rx * 0.62, top - ry, rx, h);
    g.fillStyle = WARM; g.fillRect(-rx, top - ry, 3.5 * k, h);
    if (!bare) { g.fillStyle = l.ribbon; g.fillRect(-(string ? 2 : 6) * k, top, (string ? 4 : 12) * k, h); }
    g.restore();
    if (lidless) { oval(g, 0, top, rx, ry, L.ground); oval(g, 0, top, rx - 4 * k, ry - 3 * k, "#4a2f18"); }
    else {
      const over = rx + 3.5 * k;
      g.beginPath(); g.moveTo(-over, top); g.lineTo(-over, top + lid - ry); g.ellipse(0, top + lid - ry, over, ry, 0, Math.PI, 0, true); g.lineTo(over, top); g.closePath();
      g.fillStyle = l.ribbon === L.ground ? L.mark : L.ground; g.fill(); g.fillStyle = "rgba(11,18,54,.2)"; g.fill();
      oval(g, 0, top, over, ry, L.ground); oval(g, 0, top, over, ry, "rgba(255,255,255,.2)");
      if (!bare) { g.fillStyle = l.ribbon; g.fillRect(-(string ? 2 : 6) * k, top - ry, (string ? 4 : 12) * k, ry + lid); bow(g, 0, top - 2 * k, k * 0.9, l.ribbon); }
    }
  } else {
    /* a bicycle. wrapped. nobody knows what it is. */
    const R = 35 * k, a = [-52 * k, -R - k], b = [52 * k, -R - k];
    const wheel = ([cx, cy]) => {
      const tyre = () => { g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.arc(cx, cy, R - 11 * k, 0, TAU, true); };
      for (let n = 0; n < 4; n++) { const t = n * 0.785 + 0.35; line(g, [[cx - Math.cos(t) * (R - 8 * k), cy - Math.sin(t) * (R - 8 * k)], [cx + Math.cos(t) * (R - 8 * k), cy + Math.sin(t) * (R - 8 * k)]], "rgba(255,238,203,.55)", 1.6 * k); }
      g.save(); tyre(); g.clip(); pattern(g, L, cx - R, cy - R, R * 2, R * 2, k);
      disc(g, cx + R * 0.5, cy + R * 0.5, R * 0.8, "rgba(11,18,54,.16)"); g.restore();
      g.beginPath(); g.arc(cx, cy, R - 2 * k, 2.3, 4.4); g.strokeStyle = WARM; g.lineWidth = 3 * k; g.stroke();
      disc(g, cx, cy, 7 * k, L.ground);
    };
    wheel(a); wheel(b);
    const frame = [[a, [-12 * k, -38 * k], [-20 * k, -78 * k]], [[-12 * k, -38 * k], [34 * k, -74 * k], [-18 * k, -68 * k], [-12 * k, -38 * k]], [b, [34 * k, -74 * k], [30 * k, -96 * k], [46 * k, -101 * k]]];
    for (const f of frame) line(g, f, "rgba(11,18,54,.35)", 14 * k);
    for (const f of frame) line(g, f, L.ground, 11 * k);
    for (const f of frame) { g.setLineDash([5 * k, 9 * k]); line(g, f, L.mark, 11 * k); g.setLineDash([]); }
    line(g, [[-33 * k, -81 * k], [-10 * k, -81 * k]], L.ground, 14 * k);
    if (!bare) { bow(g, -19 * k, -86 * k, k * 0.95, l.ribbon); bow(g, 45 * k, -101 * k, k * 0.55, l.ribbon); }
  }
  g.restore();
}

/* where a present's tag hangs from, measured from its middle-bottom */
export function tagPoint(l, u) {
  const { w, h, k } = sizeOf(l, u);
  return l.shape === "bicycle" ? { x: 40 * k, y: -92 * k } : { x: Math.min(w * 0.12, 20 * k), y: -h + 24 * k };
}
/* cut to fit, by whole characters */
export function fitText(g, text, width) {
  if (g.measureText(text).width <= width) return text;
  const a = [...text];
  while (a.length > 1 && g.measureText(a.join("") + "…").width > width) a.pop();
  return a.join("").trimEnd() + "…";
}
/* a luggage tag: the hole end is at x,y and it runs to the right. returns how wide it came out */
export function tag(g, x, y, text, { size = 16, max = 140, angle = 0, string = "#fbf8f0" } = {}) {
  g.save(); g.translate(x, y); g.rotate(angle);
  g.font = `700 ${size}px ${FONT}`;
  const words = fitText(g, text, max), w = g.measureText(words).width + size * 1.9, h = size * 1.6;
  line(g, [[-size * 0.55, -size * 0.6], [size * 0.55, 0]], string, Math.max(1.2, size / 14));
  g.fillStyle = "rgba(11,18,54,.3)"; poly(g, [[0, -h * 0.2 + 3], [size * 0.7, -h / 2 + 3], [w, -h / 2 + 3], [w, h / 2 + 3], [size * 0.7, h / 2 + 3], [0, h * 0.2 + 3]], "rgba(11,18,54,.35)");
  poly(g, [[0, -h * 0.2], [size * 0.7, -h / 2], [w, -h / 2], [w, h / 2], [size * 0.7, h / 2], [0, h * 0.2]], "#ffeecb");
  disc(g, size * 0.55, 0, size * 0.2, "#8a6137");
  g.fillStyle = "#13204d"; g.textBaseline = "middle"; g.textAlign = "left";
  g.fillText(words, size * 1.1, size * 0.06);
  g.restore();
  return { w, h };
}

/* ---------------- the room ---------------- */
function stickyNote(g, x, y, s, a, fill) {
  g.save(); g.translate(x, y); g.rotate(a);
  g.fillStyle = "rgba(11,18,54,.34)"; g.fillRect(-s / 2 + s * 0.05, -s / 2 + s * 0.09, s, s);
  poly(g, [[-s / 2, -s / 2], [s / 2, -s / 2], [s / 2, s * 0.24], [s * 0.24, s / 2], [-s / 2, s / 2]], fill);
  g.fillStyle = "rgba(11,18,54,.1)"; g.fillRect(-s / 2, -s / 2, s, s * 0.2);
  poly(g, [[s / 2, s * 0.24], [s * 0.26, s * 0.26], [s * 0.24, s / 2]], "rgba(255,238,203,.34)");
  g.restore();
}
function badge(g, x, y, s, colour, a) {
  g.save(); g.translate(x, y); g.rotate(a);
  line(g, [[-s * 0.34, -s * 0.9], [0, 0], [s * 0.34, -s * 0.9]], colour, s * 0.14);
  g.fillStyle = "#b9bfd6"; g.fillRect(-s * 0.1, -s * 0.08, s * 0.2, s * 0.2);
  g.fillStyle = "#fbf8f0"; g.fillRect(-s * 0.38, s * 0.1, s * 0.76, s);
  g.fillStyle = colour; g.fillRect(-s * 0.38, s * 0.1, s * 0.76, s * 0.22);
  g.fillStyle = "#8fb4ff"; g.fillRect(-s * 0.2, s * 0.42, s * 0.4, s * 0.34);
  g.fillStyle = "#13204d"; g.fillRect(-s * 0.26, s * 0.85, s * 0.52, s * 0.08); g.fillRect(-s * 0.18, s * 0.98, s * 0.36, s * 0.05);
  g.restore();
}
function clip(g, x, y, s, a, colour) {
  g.save(); g.translate(x, y); g.rotate(a);
  g.beginPath();
  g.moveTo(-s * 0.08, -s * 0.2); g.lineTo(-s * 0.08, s * 0.3); g.arc(s * 0.04, s * 0.3, s * 0.12, Math.PI, 0, true); g.lineTo(s * 0.16, -s * 0.36);
  g.arc(-s * 0.02, -s * 0.36, s * 0.18, 0, Math.PI, true); g.lineTo(-s * 0.2, s * 0.34);
  g.strokeStyle = colour; g.lineWidth = Math.max(1.5, s * 0.07); g.lineCap = "round"; g.stroke();
  g.restore();
}

/* the tree: green sticky notes, far too big for the room, its top bent over by the ceiling.
   x is the trunk, base the floor, ceil the ceiling. returns where its lights go. */
export function tree(g, { x, base, ceil, width, note }) {
  const r = random(2512), GREENS = ["#1f5a4c", "#246b59", "#2a7c64", "#1b4f45", "#318a6e"];
  const bend = Math.max(note * 1.9, width * 0.17), knee = ceil + note * 0.55 + bend;
  const straight = Math.max(note, base - knee), arc = bend * 2.5, total = straight + arc;
  const spine = (d) => {
    if (d <= straight) return { x, y: base - d, a: 0 };
    const t = (d - straight) / bend;
    return { x: x + bend * (1 - Math.cos(t)), y: knee - bend * Math.sin(t), a: t };
  };
  g.fillStyle = "#6b4226"; g.fillRect(x - note * 0.55, base - note, note * 1.1, note * 1.4);
  const lights = [], things = [];
  let row = 0;
  for (let d = note * 0.5; d <= total; d += note * 0.56, row++) {
    const u = d / total, at = spine(d);
    const step = (d / (note * 2.8)) % 1, tier = 1.08 - step * 0.46; // boughs: it goes in and out
    const half = Math.max(note * 0.15, (width / 2) * Math.pow(1 - u, 0.8) * tier);
    const count = Math.max(1, Math.round((half * 2) / (note * 0.7)) + 1);
    for (let i = 0; i < count; i++) {
      const f = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
      const off = f * half + (r() - 0.5) * note * 0.3, droop = f * f * note * 0.9;
      const px = at.x + Math.cos(at.a) * off, py = at.y + Math.sin(at.a) * off + droop + (r() - 0.5) * note * 0.2;
      const size = note * (0.82 + r() * 0.3) * (u > 0.93 ? 0.8 : 1);
      const green = GREENS[step > 0.66 ? (f < -0.2 ? 2 : 0) : Math.min(4, Math.max(0, Math.floor(r() * 2 + (step < 0.34 ? 2 : 1) + (f < -0.3 ? 1 : f > 0.4 ? -1 : 0))))];
      stickyNote(g, px, Math.max(ceil + size * 0.62, py), size, (r() - 0.5) * 0.5 + at.a * 0.7, green);
      if (r() < 0.13 && py > ceil + note) lights.push({ x: px + (r() - 0.5) * note * 0.5, y: py + (r() - 0.5) * note * 0.4, c: ["#ffb81f", "#ff9fb0", "#ffeecb", "#79d3bd", "#ff5f3f"][Math.floor(r() * 5)], p: r() * TAU, s: 0.6 + r() * 0.8 });
      else if (r() < 0.07 && py > ceil + note * 2) things.push({ x: px, y: py, k: r(), a: (r() - 0.5) * 0.35 });
    }
  }
  things.forEach((t, i) => (i % 2 ? clip(g, t.x, t.y, note * 0.9, t.a * 2, t.k < 0.5 ? "#fbf8f0" : "#ffb81f") : badge(g, t.x, t.y, note * 0.56, ["#c92c12", "#ffb81f", "#ff9fb0", "#8fb4ff"][Math.floor(t.k * 4)], t.a)));
  /* one yellow note on the very tip, squashed against the ceiling */
  const tip = spine(total);
  stickyNote(g, tip.x + note * 0.1, Math.max(ceil + note * 0.6, tip.y + note * 0.35), note * 0.92, 0.45, "#ffb81f");
  /* where it scrapes the ceiling */
  for (let i = 0; i < 3; i++) line(g, [[tip.x - bend * 1.2 + i * note * 0.55, ceil + 2], [tip.x - bend * 1.2 + i * note * 0.55 - note * 0.25, ceil - note * 0.22]], "rgba(255,238,203,.35)", 2);
  return lights;
}

export function light(g, l, r, alpha) {
  g.globalAlpha = alpha * 0.22; disc(g, l.x, l.y, r * 3.6, l.c);
  g.globalAlpha = 0.45 + alpha * 0.55; disc(g, l.x, l.y, r, l.c);
  g.globalAlpha = 1;
}

function frostyWindow(g, x, y, w, h) {
  g.fillStyle = "#33488f"; g.fillRect(x - 8, y - 8, w + 16, h + 16);
  g.fillStyle = "#0b1236"; g.fillRect(x, y, w, h);
  disc(g, x + w * 0.72, y + h * 0.24, w * 0.11, "#ffeecb"); disc(g, x + w * 0.77, y + h * 0.215, w * 0.095, "#0b1236");
  const r = random(9);
  for (let i = 0; i < 34; i++) disc(g, x + r() * w, y + r() * h * 0.86, 1 + r() * 2, "rgba(251,248,240,.75)");
  g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + h * 0.88); g.quadraticCurveTo(x + w * 0.3, y + h * 0.78, x + w * 0.55, y + h * 0.9); g.quadraticCurveTo(x + w * 0.8, y + h * 0.99, x + w, y + h * 0.86); g.lineTo(x + w, y + h); g.fillStyle = "#b9c9ef"; g.fill();
  g.fillStyle = "#33488f"; g.fillRect(x + w / 2 - 3, y, 6, h); g.fillRect(x, y + h / 2 - 3, w, 6);
  g.fillStyle = "#ffeecb"; g.fillRect(x - 16, y + h + 8, w + 32, 9);
}

/* the fire is just out of view on the left. flat rings of it on whatever's already there. */
export function firelight(g, W, H, cy, atop = false) {
  g.save();
  if (atop) g.globalCompositeOperation = "source-atop";
  for (const [r, a] of [[0.78, 0.045], [0.56, 0.055], [0.36, 0.065], [0.2, 0.08]]) oval(g, -W * 0.04, cy, Math.max(W * r, H * r * 0.9), H * (r + 0.1), `rgba(255,120,40,${a})`);
  g.restore();
}

/* the whole room, tree and all, without the presents */
export function room(g, at) {
  const { W, H, ceil, floor } = at;
  g.fillStyle = "#13204d"; g.fillRect(0, 0, W, H);
  g.fillStyle = "rgba(255,238,203,.035)"; for (let x = 18; x < W; x += 46) g.fillRect(x, ceil, 12, floor - ceil);
  g.fillStyle = "#0b1236"; g.fillRect(0, 0, W, ceil);
  g.fillStyle = "#33488f"; g.fillRect(0, ceil - 5, W, 5);
  g.fillStyle = "#171c49"; g.fillRect(0, floor, W, H - floor);
  for (let y = floor + 22, i = 0; y < H; y += 24 + i * 6, i++) { g.fillStyle = "rgba(11,18,54,.55)"; g.fillRect(0, y, W, 3); }
  g.fillStyle = "#33488f"; g.fillRect(0, floor, W, 6);
  if (at.window) frostyWindow(g, ...at.window);
  const lights = tree(g, at.tree);
  firelight(g, W, H, floor + 20);
  return lights;
}

/* a wall shelf for somebody asleep, and their z's. never anything in front of them. */
export function sleeper(g, sheet, i, x, y, s, left = false) {
  const side = 32 * s;
  g.fillStyle = "rgba(11,18,54,.4)"; g.fillRect(x - side * 0.62 + 4, y + 6, side * 1.24, 10);
  g.fillStyle = "#c99a5f"; g.fillRect(x - side * 0.62, y, side * 1.24, 9);
  g.fillStyle = "#8a6137"; g.fillRect(x - side * 0.42, y + 9, 7, 12); g.fillRect(x + side * 0.42 - 7, y + 9, 7, 12);
  const dpr = g.getTransform().a;
  noun(g, sheet, i, x * dpr, y * dpr, s * dpr, 2);
  g.fillStyle = "#8fb4ff"; g.textBaseline = "alphabetic"; g.textAlign = "center";
  const d = left ? -1 : 1;
  [[0.5, 0.54, 16], [0.62, 0.7, 19], [0.78, 0.86, 22]].forEach(([dx, dy, size]) => { g.font = `700 ${size}px ${FONT}`; g.fillText("z", x + d * side * dx, y - side * dy); });
}

/* ---------------- the snow globe ----------------
   everything is measured in radiuses from the middle of the glass. */
export const GROUND = 0.6;
export const floorAt = (dx) => GROUND + 0.1 * dx * dx; // the snow is a low dome, in radiuses
export const BASE_BOTTOM = 1.52;

function behindThem(g, R, p) {
  const k = hash(p.name + "scene");
  const side = k % 2 ? 1 : -1;
  const fir = (x, y, s) => { for (let i = 0; i < 3; i++) poly(g, [[x, y - s * (1.5 - i * 0.36)], [x - s * (0.26 + i * 0.1), y - s * (0.82 - i * 0.34)], [x + s * (0.26 + i * 0.1), y - s * (0.82 - i * 0.34)]], i % 2 ? "#246b59" : "#1f5a4c"); };
  /* far hills */
  oval(g, -0.55 * R, 0.66 * R, 0.8 * R, 0.3 * R, "#5d6fb4");
  oval(g, 0.6 * R, 0.68 * R, 0.75 * R, 0.24 * R, "#5466ab");
  if ((k >> 3) % 2) { // the office
    const x = side * 0.64 * R, w = 0.34 * R, h = 0.74 * R, y = 0.58 * R;
    g.fillStyle = "#33488f"; g.fillRect(x - w / 2, y - h, w, h);
    g.fillStyle = "#fbf8f0"; g.fillRect(x - w / 2 - 0.02 * R, y - h - 0.035 * R, w + 0.04 * R, 0.05 * R);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) { g.fillStyle = (k >> (i + j * 3)) & 1 ? "#ffb81f" : "#13204d"; g.fillRect(x - w / 2 + 0.04 * R + i * 0.095 * R, y - h + 0.07 * R + j * 0.13 * R, 0.065 * R, 0.08 * R); }
    fir(-side * 0.68 * R, 0.56 * R, 0.3 * R);
  } else { // the palm, with snow on it
    const x = side * 0.66 * R, y = 0.6 * R;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + side * 0.1 * R, y - 0.34 * R, x - side * 0.03 * R, y - 0.68 * R);
    g.strokeStyle = "#8a6137"; g.lineWidth = 0.055 * R; g.lineCap = "round"; g.stroke();
    const tx = x - side * 0.03 * R, ty = y - 0.68 * R;
    for (const [dx, dy] of [[-0.27, 0.1], [-0.2, -0.13], [0.02, -0.21], [0.21, -0.11], [0.24, 0.12]]) {
      g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo(tx + dx * 0.55 * R, ty + (dy - 0.2) * R, tx + dx * R, ty + dy * R); g.quadraticCurveTo(tx + dx * 0.45 * R, ty + (dy + 0.03) * R, tx, ty);
      g.fillStyle = "#2a7c64"; g.fill();
    }
    for (const [dx, dy, r] of [[-0.16, -0.06, 0.022], [-0.11, -0.1, 0.028], [-0.01, -0.17, 0.02], [0.11, -0.095, 0.028], [0.17, -0.05, 0.022]]) oval(g, tx + dx * R, ty + dy * R, r * 1.5 * R, r * 0.7 * R, "#fbf8f0"); // snow on the fronds
    disc(g, tx - 0.025 * R, ty + 0.035 * R, 0.035 * R, "#8a6137"); disc(g, tx + 0.04 * R, ty + 0.025 * R, 0.035 * R, "#6b4226");
    fir(-side * 0.7 * R, 0.56 * R, 0.3 * R);
  }
}

/* behind the snow: the night inside the glass, the far things, the ground. the middle of the glass is at cx,cy. */
export function globeBack(g, p, cx, cy, R) {
  g.save(); g.translate(cx, cy);
  g.save(); g.beginPath(); g.arc(0, 0, R, 0, TAU); g.clip();
  g.fillStyle = "#1d2b66"; g.fillRect(-R, -R, R * 2, R * 2);
  disc(g, 0, 0.3 * R, 1.02 * R, "#26397d"); disc(g, 0, 0.62 * R, 0.84 * R, "#33488f");
  const r = random(hash(p.name));
  for (let i = 0; i < 26; i++) disc(g, (r() - 0.5) * 1.7 * R, -r() * 0.85 * R, (0.004 + r() * 0.006) * R, "rgba(255,238,203,.65)");
  behindThem(g, R, p);
  g.beginPath(); g.moveTo(-R, floorAt(-1) * R);
  for (let i = -20; i <= 20; i++) g.lineTo((i / 20) * R, (floorAt(i / 20) - 0.03) * R);
  g.lineTo(R, R); g.lineTo(-R, R); g.closePath(); g.fillStyle = "#dfe7fb"; g.fill();
  oval(g, 0.12 * R, 0.98 * R, 0.9 * R, 0.24 * R, "#c3d0f2");
  oval(g, 0, (GROUND + 0.005) * R, 0.46 * R, 0.035 * R, "rgba(51,72,143,.3)"); // their shadow
  g.restore();
  g.restore();
}

/* one flake path, filled once: the only thing that's redrawn when it snows */
export function flakes(g, list, cx, cy, R) {
  g.fillStyle = "#fbf8f0";
  g.beginPath();
  for (const f of list) {
    const x = cx + f.x * R, y = cy + f.y * R, s = f.s * R;
    g.moveTo(x + s, y); g.arc(x, y, s, 0, TAU);
  }
  g.fill();
}
/* a flake in the air or on the ground, somewhere it can be */
export function scatter(n, seed, air = 0.3) {
  const r = random(seed), out = [];
  for (let i = 0; i < n; i++) {
    const s = 0.0055 + r() ** 2.2 * 0.012;
    let x, y, rest = r() > air;
    if (rest) { x = (r() * 2 - 1) * 0.74; y = floorAt(x) - 0.02 + r() * r() * 0.16; }
    else do { x = r() * 2 - 1; y = r() * 2 - 1; } while (x * x + y * y > 0.92 || y > floorAt(x) - 0.04);
    out.push({ x, y, s, vx: 0, vy: 0, rest, w: 0.6 + r() * 0.8, p: r() * TAU, depth: r() * r() * 0.16 });
  }
  return out;
}

/* in front of the snow: them, the glass, the base and the brass plate with their name. their Noun goes on whole pixels. */
export function globeFront(g, p, sheet, cols, cx, cy, R) {
  const m = g.getTransform(), k = m.a;
  noun(g, sheet, p.i, cx * k + m.e, (cy + (GROUND + 0.012) * R) * k + m.f, (R * k * 1.14) / 32, cols);
  g.save(); g.translate(cx, cy);
  /* thick glass: two rims and one highlight */
  const ring = (r, w, c, from = 0, to = TAU) => { g.beginPath(); g.arc(0, 0, r, from, to); g.strokeStyle = c; g.lineWidth = w; g.lineCap = "round"; g.stroke(); };
  ring(R * 1.012, R * 0.05, "rgba(191,213,255,.5)");
  ring(R * 1.035, R * 0.008, "#dbe6ff");
  ring(R * 0.965, R * 0.012, "rgba(191,213,255,.22)");
  ring(R * 1.0, R * 0.028, "rgba(255,184,31,.6)", Math.PI * 0.72, Math.PI * 1.12); // the fire, in the glass
  ring(R * 0.87, R * 0.07, "rgba(251,248,240,.6)", Math.PI * 1.12, Math.PI * 1.36);
  disc(g, Math.cos(Math.PI * 1.43) * R * 0.87, Math.sin(Math.PI * 1.43) * R * 0.87, R * 0.032, "rgba(251,248,240,.65)");
  /* the base */
  const top = 0.83 * R, bot = BASE_BOTTOM * R;
  oval(g, 0, bot + 0.01 * R, 0.98 * R, 0.09 * R, "rgba(5,9,30,.45)");
  poly(g, [[-0.62 * R, top], [0.62 * R, top], [0.82 * R, bot - 0.1 * R], [-0.82 * R, bot - 0.1 * R]], "#13204d");
  oval(g, 0, top, 0.62 * R, 0.085 * R, "#0b1236", 0, Math.PI);
  g.beginPath(); g.ellipse(0, top, 0.62 * R, 0.085 * R, 0, 0, Math.PI); g.strokeStyle = "#ffb81f"; g.lineWidth = 0.028 * R; g.stroke();
  g.fillStyle = "#0b1236"; g.fillRect(-0.87 * R, bot - 0.11 * R, 1.74 * R, 0.11 * R);
  g.fillStyle = "#33488f"; g.fillRect(-0.87 * R, bot - 0.11 * R, 1.74 * R, 0.022 * R);
  poly(g, [[-0.62 * R, top + 0.08 * R], [-0.56 * R, top + 0.08 * R], [-0.74 * R, bot - 0.12 * R], [-0.81 * R, bot - 0.12 * R]], "rgba(255,184,31,.45)");
  /* brass */
  const pw = 1.34 * R, ph = 0.28 * R, py = 1.02 * R;
  g.fillStyle = "#8a6137"; g.fillRect(-pw / 2 - 0.02 * R, py - 0.02 * R, pw + 0.04 * R, ph + 0.04 * R);
  g.fillStyle = "#e9b64a"; g.fillRect(-pw / 2, py, pw, ph);
  g.fillStyle = "#ffd674"; g.fillRect(-pw / 2, py, pw, ph * 0.18);
  for (const d of [-1, 1]) disc(g, d * (pw / 2 - 0.05 * R), py + ph / 2, 0.018 * R, "#8a6137");
  let size = 0.175 * R;
  g.font = `700 ${size}px ${FONT}`;
  const room = pw - 0.19 * R, wide = g.measureText(p.name).width;
  if (wide > room) { size *= Math.max(0.42, room / wide); g.font = `700 ${size}px ${FONT}`; }
  g.fillStyle = "#13204d"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(fitText(g, p.name, room), 0, py + ph / 2 + size * 0.06);
  g.restore();
}

/* the key on the side. a is how far round it's gone. */
export const KEY = { x: 0.9, y: 1.19 };
export function musicKey(g, cx, cy, R, a) {
  g.save(); g.translate(cx + 0.775 * R, cy + KEY.y * R);
  g.fillStyle = "#8a6137"; g.fillRect(0, -0.025 * R, 0.14 * R, 0.05 * R);
  g.translate(0.17 * R, 0);
  const s = Math.cos(a);
  oval(g, 0, -0.075 * R * s, 0.05 * R, Math.max(0.012 * R, 0.07 * R * Math.abs(s)), "#ffb81f");
  oval(g, 0, 0.075 * R * s, 0.05 * R, Math.max(0.012 * R, 0.07 * R * Math.abs(s)), "#ffb81f");
  oval(g, 0, -0.075 * R * s, 0.018 * R, 0.03 * R * Math.abs(s), "#8a6137");
  oval(g, 0, 0.075 * R * s, 0.018 * R, 0.03 * R * Math.abs(s), "#8a6137");
  disc(g, 0, 0, 0.035 * R, "#ffd674");
  g.restore();
}

/* ---------------- the picture they take away, 1080 by 1350 ---------------- */
function heapAlong(g, seed, y, u, from, to) {
  const r = random(seed);
  for (let x = from; x < to; ) {
    const l = looks({ name: `heap${seed}:${x | 0}` });
    if (l.shape === "bicycle") continue;
    const { w } = sizeOf(l, u);
    present(g, l, x + w / 2, y + r() * u * 0.25, u);
    x += w * 0.86;
  }
}
export function picture(c, p, sheet, cols, open) {
  const W = (c.width = 1080), H = (c.height = 1350), g = c.getContext("2d");
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = "#13204d"; g.fillRect(0, 0, W, H);
  g.fillStyle = "rgba(255,238,203,.035)"; for (let x = 30; x < W; x += 92) g.fillRect(x, 0, 24, H);
  g.fillStyle = "#171c49"; g.fillRect(0, 1130, W, H - 1130);
  g.fillStyle = "#33488f"; g.fillRect(0, 1130, W, 8);
  tree(g, { x: 930, base: 1150, ceil: 310, width: 500, note: 56 });
  firelight(g, W, H, 1050);

  g.textAlign = "center"; g.textBaseline = "alphabetic";
  const big = (text, y, fill, size) => {
    g.font = `700 ${size}px ${FONT}`;
    while (g.measureText(text).width > 1000 && size > 40) g.font = `700 ${(size -= 2)}px ${FONT}`;
    g.fillStyle = fill; g.fillText(text, W / 2, y);
  };
  if (open) {
    big("there was one", 138, "#ffeecb", 132);
    big("for me.", 268, "#ffb81f", 132);
    const R = 362, cx = W / 2, cy = 672;
    heapAlong(g, 31, 1240, 172, -70, 190);
    heapAlong(g, 77, 1240, 172, 890, 1120);
    globeBack(g, p, cx, cy, R);
    const list = scatter(520, hash(p.name), 0.42);
    flakes(g, list, cx, cy, R);
    globeFront(g, p, sheet, cols, cx, cy, R);
    musicKey(g, cx, cy, R, 0.5);
  } else {
    big("there's one for me.", 140, "#ffeecb", 118);
    big("i'm not allowed to open it.", 222, "#ffb81f", 70);
    const l = looks(p), { w, h } = sizeOf(l, 100), u = 100 * Math.min(760 / w, 600 / h);
    const s = sizeOf(l, u), cx = W / 2 - (l.shape === "tube" ? 90 : 0), floor = Math.min(1085, 700 + s.h / 2);
    disc(g, W / 2, floor - s.h / 2, 430, "rgba(255,238,203,.055)"); disc(g, W / 2, floor - s.h / 2, 320, "rgba(255,238,203,.06)");
    const r = random(hash(p.name));
    for (let i = 0; i < 90; i++) disc(g, r() * W, 260 + r() * 800, 2 + r() * 4, "rgba(251,248,240,.5)");
    heapAlong(g, 12, 1150, 150, -70, 260);
    heapAlong(g, 5, 1150, 150, 850, 1140);
    oval(g, cx, floor, s.w * 0.62, 26, "rgba(5,9,30,.5)");
    present(g, l, cx, floor, u);
    /* the tag, big enough to read from across the room */
    let size = 76;
    g.font = `700 ${size}px ${FONT}`;
    while (g.measureText(p.name).width > 640 && size > 40) g.font = `700 ${(size -= 2)}px ${FONT}`;
    const tw = g.measureText(p.name).width + size * 1.9;
    const tp = tagPoint(l, u), tx = Math.max(40, Math.min(W - 60 - tw, cx + tp.x + 10)), ty = Math.min(1190, Math.max(440, floor + Math.min(70, tp.y + s.h * 0.55)));
    line(g, [[cx + tp.x, floor + tp.y], [tx + size * 0.5, ty]], "#fbf8f0", 5);
    tag(g, tx, ty, p.name, { size, max: 660, angle: 0.035 });
  }
  g.textAlign = "left"; g.textBaseline = "alphabetic";
  g.fillStyle = "#0b1236"; g.fillRect(0, 1268, W, H - 1268);
  g.font = `700 34px ${FONT}`; g.fillStyle = "#ffeecb"; g.fillText("@officenoun", 48, 1321);
  g.textAlign = "right"; g.font = `500 34px ${FONT}`; g.fillText("officenoun.xyz/presents", W - 48, 1321);
}
