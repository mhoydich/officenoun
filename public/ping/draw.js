/* The poster: cream paper, a teal line screen in the middle and pink halftone rings going out from it.
   Two inks, a little out of register, the way a cheap print comes back. */

export const W = 1080, H = 1350, CX = 540, CY = 640, CORE = 150, FAR = 510;
export const INK = { paper: "#f1e9d8", black: "#25242a", pink: "#e8246f", teal: "#1f7a78", cyan: "#1596d6" };
const BANDS = [[214, 268, 1], [330, 384, 0.8], [446, 500, 0.6]], PITCH = 15, TILT = 0.26;

/* The Noun at the desk stands at the foot of the sheet, and the desk's line starts to its right. It's printed pale
   until a ping goes out. Then it's in black with its noggles in pink, and afterwards it fades back. The letters are
   the ones noun.js makes: "0" to "3" from light to dark, and "g", "w" and "k" for the frame and the two halves of a lens. */
export const NOUN = { x: 81, y: 1234, cell: 3, line: 184 };
export const PALE = { 0: "#e9dfca", 1: "#ddd3bd", 2: "#cfc5ae", 3: "#b9ae96", g: "#efbcc4", w: "#fbf6ea", k: "#b9ae96" };
export const INKED = { 0: "#e2d8c3", 1: "#b5ab95", 2: "#5b5548", 3: INK.black, g: INK.pink, w: "#fbf6ea", k: INK.black };

/* Letters drawn as one bent line each, on a box one wide and two tall. */
const A = [0, 0], B = [1, 0], C = [0, 1], D = [1, 1], E = [0, 2], F = [1, 2], T = [0.5, 0];
const GLYPH = {
  P: [[E, A, B, D, C]], I: [[A, E]], N: [[E, A, F, B]], G: [[B, A, E, F, D, [0.5, 1]]],
  0: [[T, B, F, E, A, T]], 1: [[A, [0.45, 0], [0.45, 2]]], 2: [[A, B, D, C, E, F]], 3: [[A, B, F, E], [[0.3, 1], D]],
  4: [[A, C, D], [B, F]], 5: [[B, A, C, D, F, E]], 6: [[B, A, E, F, D, C]], 7: [[A, B, F]], 8: [[T, B, F, E, A, T], [C, D]], 9: [[D, C, A, B, F, E]],
};
/* How wide each one is, as a share of the box. An I is only its own line. */
const span = (ch, h) => h * 0.5 * (ch === "I" ? 0 : ch === "1" ? 0.45 : 1);

/** A small repeatable shuffle, so the paper has the same grain every time. */
function dice(seed) { let s = seed >>> 0; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); }

export function word(ctx, text, x, y, h, color) {
  const w = h * 0.5, gap = h * 0.3, bend = h * 0.1;
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = h * 0.13; ctx.lineJoin = "round"; ctx.lineCap = "butt";
  let at = x;
  for (const ch of text) {
    for (const path of GLYPH[ch] || []) {
      const p = path.map(([px, py]) => [at + px * w, y + py * h * 0.5]);
      ctx.beginPath(); ctx.moveTo(p[0][0], p[0][1]);
      for (let i = 1; i < p.length - 1; i++) ctx.arcTo(p[i][0], p[i][1], p[i + 1][0], p[i + 1][1], bend);
      ctx.lineTo(p[p.length - 1][0], p[p.length - 1][1]); ctx.stroke();
    }
    at += span(ch, h) + gap;
  }
  ctx.restore();
}

export function wordWidth(text, h) {
  let n = 0; for (const ch of text) n += span(ch, h) + h * 0.3;
  return n - h * 0.3;
}

/** Halftone dots on a tilted grid, kept where `inside(r)` says, sized by `size(r)`. */
function screen(ctx, color, inside, size, dx = 0, dy = 0) {
  const cos = Math.cos(TILT), sin = Math.sin(TILT), n = Math.ceil((FAR + 80) / PITCH);
  ctx.fillStyle = color; ctx.beginPath();
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
    const gx = i * PITCH, gy = j * PITCH, x = gx * cos - gy * sin, y = gx * sin + gy * cos, r = Math.hypot(x, y);
    if (!inside(r)) continue;
    const d = size(r, x, y); if (d <= 0.2) continue;
    ctx.moveTo(CX + x + dx + d, CY + y + dy); ctx.arc(CX + x + dx, CY + y + dy, d, 0, 6.2832);
  }
  ctx.fill();
}

export function core(ctx, heavy, lit) {
  ctx.save(); ctx.beginPath(); ctx.arc(CX, CY, CORE, 0, 6.2832); ctx.clip();
  if (lit) { ctx.fillStyle = INK.pink; ctx.fillRect(CX - CORE, CY - CORE, CORE * 2, CORE * 2); }
  ctx.translate(CX, CY); ctx.rotate(-0.6); ctx.strokeStyle = INK.teal; ctx.lineWidth = heavy ? 7.5 : 5;
  ctx.beginPath(); for (let y = -CORE - 10; y <= CORE + 10; y += 11) { ctx.moveTo(-CORE - 10, y); ctx.lineTo(CORE + 10, y); } ctx.stroke();
  ctx.restore();
  ctx.save(); ctx.strokeStyle = INK.cyan; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(CX + 7, CY - 5, CORE + 2, 0, 6.2832); ctx.stroke(); ctx.restore();
}

function marks(ctx) {
  ctx.save(); ctx.strokeStyle = INK.black; ctx.lineWidth = 2;
  for (const [x, y] of [[46, 46], [W - 46, 46], [46, H - 46], [W - 46, H - 46]]) {
    ctx.beginPath(); ctx.arc(x, y, 11, 0, 6.2832); ctx.moveTo(x - 20, y); ctx.lineTo(x + 20, y); ctx.moveTo(x, y - 20); ctx.lineTo(x, y + 20); ctx.stroke();
  }
  ctx.restore();
}

/** The whole Noun, one square for each letter. Squares that touch along a row go down as one. */
export function desk(ctx, rows, inked = false) {
  const inks = inked ? INKED : PALE, { x, y, cell } = NOUN;
  rows.forEach((row, r) => {
    for (let c = 0, end = 0; c < row.length; c = end) {
      for (end = c + 1; end < row.length && row[end] === row[c]; end++);
      if (inks[row[c]]) { ctx.fillStyle = inks[row[c]]; ctx.fillRect(x + c * cell, y + r * cell, (end - c) * cell, cell); }
    }
  });
}

/** The three pink rings, printed a little off from the middle. */
export function rings(ctx) { for (const [a, b, k] of BANDS) screen(ctx, INK.pink, (r) => r >= a && r <= b, () => PITCH * 0.44 * k, -5, 4); }

/** Everything that doesn't move, drawn once. */
export function paper(make) {
  const c = make(W, H), ctx = c.getContext("2d"), roll = dice(2027);
  ctx.fillStyle = INK.paper; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 5200; i++) { ctx.fillStyle = roll() < 0.5 ? "rgba(60,40,10,.05)" : "rgba(255,255,255,.22)"; ctx.fillRect(roll() * W, roll() * H, 1 + roll() * 2.4, 1 + roll() * 1.4); }
  ctx.globalCompositeOperation = "multiply"; rings(ctx); ctx.globalCompositeOperation = "source-over";
  marks(ctx);
  word(ctx, "PING", 96, 84, 92, INK.black);
  ctx.fillStyle = INK.black; ctx.fillRect(96, 1204, W - 192, 2);
  ctx.fillStyle = INK.cyan; ctx.fillRect(96, 1218, 190, 12);
  [INK.pink, INK.teal, INK.cyan, INK.black].forEach((ink, i) => { ctx.fillStyle = ink; ctx.fillRect(W - 96 - 26 - i * 34, 1218, 26, 26); });
  return c;
}

/** One frame. `pulse` runs 0 to 1 as a ring travels out, `lit` is the lamp, `n` is today's count and `said` is the desk's line.
    `noun` is who's at the desk, as rows of letters, and `ink` is how far it's inked, from 0 to 1. Without a Noun the line starts at the margin. */
export function frame(ctx, base, { pulse = -1, lit = false, n = 0, said = "", noun = null, ink = pulse >= 0 && pulse < 1 ? 1 : 0, font = "Jost, Futura, sans-serif" } = {}) {
  ctx.globalCompositeOperation = "source-over"; ctx.drawImage(base, 0, 0);
  ctx.globalCompositeOperation = "multiply";
  if (pulse >= 0 && pulse < 1) {
    const at = CORE + 30 + pulse * (FAR - CORE), fade = 1 - pulse;
    screen(ctx, INK.pink, (r) => Math.abs(r - at) < 30, () => PITCH * 0.5 * fade, 4, -3);
  }
  core(ctx, pulse >= 0 && pulse < 0.35, lit);
  ctx.globalCompositeOperation = "source-over";
  if (n > 0) { const t = String(Math.min(n, 999)), h = 58, w = wordWidth(t, h); word(ctx, t, W - 96 - w, 101, h, INK.pink); }
  if (noun && ink < 1) desk(ctx, noun, false);
  if (noun && ink > 0) { ctx.globalAlpha = Math.min(1, ink); desk(ctx, noun, true); ctx.globalAlpha = 1; }
  if (said) { const x = noun ? NOUN.line : 96; ctx.fillStyle = INK.black; ctx.font = `700 52px ${font}`; ctx.textBaseline = "alphabetic"; ctx.fillText(said, x, 1300, W - 96 - x); }
}
