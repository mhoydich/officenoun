/* the card, 1080 by 1350. what's on the screen is the picture that gets sent. */
import { noun, parcel } from "../returns/art.js";
import { hash, pools, nounFor } from "../returns/rules.js";

const INK = "#13204d", CREAM = "#ffeecb", DEEP = "#0b1533", PAPER = "#fbf8f0";
/* lining, its stripe, the words on the back edge */
export const PAIRS = [
  ["#ff5f3f", "#ffb81f", INK], ["#33488f", "#8fb4ff", PAPER], ["#13204d", "#79d3bd", PAPER],
  ["#c92c12", "#ff9fb0", PAPER], ["#79d3bd", "#33488f", INK], ["#ffb81f", "#ff5f3f", INK]
];
export const pairFor = (key) => hash("lining:" + key) % PAIRS.length;
export const font = (z, w = 700) => `${w} ${z}px Jost, Futura, "Noto Sans CJK SC", "PingFang SC", sans-serif`;

const CJK = /[\u2e80-\u9fff\uff00-\uffef\u3000-\u303f]/;
const seg = typeof Intl !== "undefined" && Intl.Segmenter ? new Intl.Segmenter("zh", { granularity: "word" }) : null;
/* the places a line may break: between words, and after a hyphen; in chinese between words, never before a stop */
function bits(text) {
  const out = [];
  for (const [w] of String(text).matchAll(/[^\s]+\s*/g)) {
    if (!CJK.test(w)) { out.push(...w.match(/[^-]*-+\s*|[^-]+/g)); continue; }
    for (const s of seg ? [...seg.segment(w)].map((x) => x.segment) : [...w]) {
      if (out.length && (/^[。，、！？：；」』）\s]+$/.test(s) || /[「『（]$/.test(out[out.length - 1]))) out[out.length - 1] += s; else out.push(s);
    }
  }
  /* "i" and "a" stay with the word after them */
  return out.reduce((all, b) => (/(^|\s)(i|a) $/.test(all[all.length - 1] || "") ? all[all.length - 1] += b : all.push(b), all), []);
}
function wrap(ctx, text, width) {
  const out = [""], wide = (s) => ctx.measureText(s.trimEnd()).width > width;
  let broke = false;
  for (const bit of bits(text)) {
    if (out[out.length - 1] && wide(out[out.length - 1] + bit)) out.push("");
    out[out.length - 1] += bit;
    while (wide(out[out.length - 1])) { broke = true; const c = [...out[out.length - 1]]; let i = c.length - 1; while (i > 1 && wide(c.slice(0, i).join(""))) i--; out[out.length - 1] = c.slice(0, i).join(""); out.push(c.slice(i).join("")); }
  }
  const lines = out.map((s) => s.trim()).filter(Boolean); lines.broke = broke; return lines;
}
/* the same number of lines, as even as they'll go: no word left on its own */
function even(ctx, text, width) {
  const first = wrap(ctx, text, width); let lo = width * .5, hi = width, best = first;
  for (let k = 0; k < 9; k++) { const mid = (lo + hi) / 2, l = wrap(ctx, text, mid); if (l.length <= first.length && !(l.broke && !first.broke)) { best = l; hi = mid; } else lo = mid; }
  return best;
}
/* the biggest size, coming down in steps, at which every word goes in the box */
function fit(ctx, parts, width, height, sizes, weight, lead, gap) {
  let got;
  for (const z of sizes) {
    ctx.font = font(z, weight);
    const blocks = parts.map((p) => even(ctx, p, width)), h = blocks.reduce((t, b) => t + b.length * z * lead, 0) + gap * z * (blocks.length - 1);
    got = { z, blocks, h, lead, gap, broke: blocks.some((b) => b.broke) };
    if (h <= height && !got.broke) return got;
  }
  return got;
}
const steps = (from, to, by) => Array.from({ length: Math.floor((from - to) / by) + 1 }, (_, i) => from - i * by);

export const FACE = (staff) => { const p = pools(staff); p.head = p.head.filter((h) => !/coin|wallet|money|bank|cash|dollar|chart|atm\b/i.test(h)); return p; };

/* a shop parcel from the returns desk, drawn at `k` to one, bottom left at x, y */
function box(ctx, id, x, bottom, k, twine) {
  const p = parcel(id);
  ctx.save(); ctx.translate(x, bottom - 76 * k); ctx.scale(k, k);
  for (const [, cls, d, fill] of p.svg.matchAll(/<path (class="twine" )?d="([^"]+)"(?: fill="([^"]+)")?\/>/g)) {
    const path = new Path2D(d);
    if (cls) { ctx.strokeStyle = twine; ctx.lineWidth = 3.2; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.stroke(path); } else { ctx.fillStyle = fill; ctx.fill(path); }
  }
  ctx.restore();
  return [x + p.pin[0] * k, bottom - 76 * k + p.pin[1] * k];
}

export async function ready(n) {
  if (typeof document === "undefined" || !document.fonts) return;
  const sample = [n.dear, n.text, n.sign, n.tag].join(" ");
  await Promise.all([500, 700].map((w) => document.fonts.load(font(60, w), sample).catch(() => {})));
}

export function draw(canvas, n, staff) {
  canvas.width = 1080; canvas.height = 1350;
  const ctx = canvas.getContext("2d"), [lining, stripe, edge] = PAIRS[pairFor(n.key)];
  ctx.imageSmoothingEnabled = false; ctx.textBaseline = "alphabetic";

  /* the envelope's lining */
  ctx.fillStyle = lining; ctx.fillRect(0, 0, 1080, 1350);
  ctx.save(); ctx.strokeStyle = stripe; ctx.lineWidth = 16; ctx.beginPath();
  for (let x = -1350; x < 1080; x += 48) { ctx.moveTo(x, 0); ctx.lineTo(x + 1350, 1350); }
  ctx.stroke(); ctx.restore();
  ctx.fillStyle = lining; ctx.fillRect(0, 1286, 1080, 64);

  /* the paper */
  const L = 56, T = 56, W = 968, H = 1214, B = T + H;
  ctx.fillStyle = "rgba(11,21,51,.28)"; ctx.fillRect(L + 12, T + 14, W, H);
  ctx.fillStyle = CREAM; ctx.fillRect(L, T, W, H);
  ctx.strokeStyle = lining; ctx.lineWidth = 4; ctx.strokeRect(L + 22, T + 22, W - 44, H - 44);

  /* dear who */
  const x = 126, wide = 828;
  let top = 138;
  ctx.fillStyle = INK; ctx.textAlign = "left";
  if (n.dear) {
    const d = fit(ctx, [n.dear], wide, 118, steps(52, 26, 2), 500, 1.16, 0);
    ctx.font = font(d.z, 500); d.blocks[0].forEach((t, i) => ctx.fillText(t, x, top + d.z * .9 + i * d.z * d.lead));
    top += d.h + 26;
  }

  /* the note and who it's from are one block, a bit above the middle of the paper over the Noun */
  const FLOOR = B - 46, Z = 11, nounTop = FLOOR - 32 * Z, low = nounTop - 4;
  const s = n.sign ? fit(ctx, [n.sign], wide, 118, steps(52, 26, 2), 500, 1.16, 0) : null;
  /* from the last line of the note down to the bottom of the name */
  const drop = s ? 40 + s.z * 1.1 + (s.blocks[0].length - 1) * s.z * s.lead : 0, under = s ? drop + s.z * .28 : 0;
  const big = fit(ctx, n.parts, wide, low - top - under, steps(n.lang === "zh" ? 88 : 100, 34, 4), 700, n.lang === "zh" ? 1.38 : 1.14, .38);
  const lineBox = big.z * big.lead, down = big.z * (big.lead - 1) / 2 + big.z * .82;
  const last = big.h - lineBox + down, tall = s ? last + under : big.h;
  let y = top + Math.max(0, (low - top - tall) * .42);
  ctx.font = font(big.z);
  const end = y + last;
  for (const block of big.blocks) { for (const t of block) { ctx.fillText(t, x, y + down); y += lineBox; } y += big.z * big.gap; }
  if (s) { ctx.font = font(s.z, 500); ctx.textAlign = "right"; s.blocks[0].forEach((t, i) => ctx.fillText(t, x + wide, end + 40 + s.z * 1.1 + i * s.z * s.lead)); }

  /* what they stand on */
  ctx.fillStyle = lining; ctx.fillRect(L + 22, FLOOR, W - 44, 6);
  /* nobody's signed it yet, so it's the mailbox */
  const pool = FACE(staff), who = nounFor(pool, "thanks:" + n.who);
  noun(ctx, n.sign ? who : { ...who, head: pool.head.find((h) => /mailbox/.test(h)) || who.head }, 108, nounTop, Z);

  /* the parcel, and its label on a string */
  const pin = box(ctx, n.key.split("|")[1] || "all of it", 486, FLOOR, 2.5, INK);
  const lx = 778, lw = 196, tag = fit(ctx, [n.tag], lw - 36, 214, [...steps(40, 22, 2), 20, 18, 16], 700, 1.14, 0);
  const lh = Math.max(128, tag.h + 72), ly = FLOOR - 24 - lh;
  /* tied round the middle of the parcel, hanging a little crooked */
  const knot = [486 + 60 * 2.5, pin[0] === 486 + 60 * 2.5 ? pin[1] : pin[1] - 4 * 2.5];
  const tilt = -.055, mid = lx + lw / 2, turned = (px, py) => [mid + (px - mid) * Math.cos(tilt) - (py - ly - lh / 2) * Math.sin(tilt), ly + lh / 2 + (px - mid) * Math.sin(tilt) + (py - ly - lh / 2) * Math.cos(tilt)];
  const hole = turned(mid, ly + 26);
  ctx.save(); ctx.translate(mid, ly + lh / 2); ctx.rotate(tilt); ctx.translate(-mid, -ly - lh / 2);
  const c = 34; ctx.beginPath(); ctx.moveTo(lx + c, ly); ctx.lineTo(lx + lw - c, ly); ctx.lineTo(lx + lw, ly + c); ctx.lineTo(lx + lw, ly + lh); ctx.lineTo(lx, ly + lh); ctx.lineTo(lx, ly + c); ctx.closePath();
  ctx.fillStyle = PAPER; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineJoin = "round"; ctx.stroke();
  ctx.beginPath(); ctx.arc(mid, ly + 26, 11, 0, 7); ctx.fillStyle = CREAM; ctx.fill(); ctx.stroke();
  ctx.fillStyle = INK; ctx.textAlign = "center"; ctx.font = font(tag.z);
  tag.blocks[0].forEach((t, i) => ctx.fillText(t, mid, ly + 48 + (lh - 56 - tag.h) / 2 + tag.z * (i * tag.lead + .88)));
  ctx.restore();
  const crest = Math.min(knot[1], hole[1]) - 62;
  ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(knot[0], knot[1]);
  ctx.bezierCurveTo(knot[0] + 56, crest, hole[0] - 24, crest, hole[0], hole[1]); ctx.stroke();

  /* the back edge */
  ctx.fillStyle = edge; ctx.font = font(24, 500); ctx.textAlign = "left"; ctx.fillText("@officenoun", L, 1327);
  ctx.textAlign = "right"; ctx.fillText("officenoun.xyz/thanks", L + W, 1327);
  ctx.textAlign = "left";
  return { note: big.z, tag: tag.z };
}
