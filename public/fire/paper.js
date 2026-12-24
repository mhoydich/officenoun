/* the sheet of paper: cream, the name small, the words big. it folds once, and it burns. */
import { random } from "./flames.js";

export const PW = 720, PH = 500, RATIO = PH / PW;
const FONT = (z, w = 700) => `${w} ${z}px Jost, Futura, "Noto Sans CJK SC", "Hiragino Sans", "PingFang SC", sans-serif`;

/* words into lines: break between words (or between characters in chinese and japanese), never inside one unless it can't fit */
function pieces(text) {
  if (typeof Intl !== "undefined" && Intl.Segmenter) {
    const out = [];
    for (const { segment } of new Intl.Segmenter(undefined, { granularity: "word" }).segment(text)) {
      const glue = /^[\s]+$/u.test(segment), tail = /^[\p{P}]+$/u.test(segment);
      if (out.length && (glue || tail || /(^|\s)(i|a)\s$/i.test(out[out.length - 1]))) out[out.length - 1] += segment; else out.push(segment);
    }
    return out;
  }
  return text.match(/\S+\s*/g) || [];
}
function wrap(c, parts, width) {
  const lines = []; let line = "";
  for (let part of parts) {
    if (line && c.measureText((line + part).trimEnd()).width > width) { lines.push(line.trimEnd()); line = ""; }
    while (!line && c.measureText(part.trimEnd()).width > width) {
      const chars = [...part]; let i = chars.length - 1; while (i > 1 && c.measureText(chars.slice(0, i).join("")).width > width) i--;
      lines.push(chars.slice(0, i).join("")); part = chars.slice(i).join("");
    }
    line += part;
  }
  if (line.trim()) lines.push(line.trimEnd());
  return lines;
}
/* `tall` and `low`: a longer sheet with the words kept in the top `low` of it, for the picture, so the burnt end can go */
export function sheet(words, name, { tall = PH, low = 1 } = {}) {
  const cv = document.createElement("canvas"); cv.width = PW; cv.height = tall;
  const PH2 = tall;
  const c = cv.getContext("2d");
  c.fillStyle = "#ffeecb"; c.fillRect(0, 0, PW, PH2);
  c.fillStyle = "#e8d1a8"; c.fillRect(0, PH2 - 14, PW, 14);
  c.strokeStyle = "#d6bc92"; c.lineWidth = 4; c.strokeRect(2, 2, PW - 4, PH2 - 4);
  c.textAlign = "center";
  let top = 40;
  if (name) {
    let n = name, z = 50;
    c.font = FONT(z, 500); while (z > 30 && c.measureText(n).width > PW - 100) c.font = FONT(z -= 2, 500);
    while (c.measureText(n).width > PW - 100 && n.length > 2) n = [...n].slice(0, -2).join("") + "…";
    c.fillStyle = "#b02810"; c.textBaseline = "alphabetic"; c.fillText(n, PW / 2, 82);
    c.fillStyle = "#d6ac82"; c.fillRect(PW / 2 - 60, 108, 120, 4);
    top = 124;
  }
  const room = PH2 * low - 14 - top - 30, width = PW - 92, parts = pieces(words.trim());
  let z = 128, lines = [];
  for (; z >= 44; z -= 4) { c.font = FONT(z); lines = wrap(c, parts, width); if (lines.length * z * 1.16 <= room && lines.every((l) => c.measureText(l).width <= width)) break; }
  /* even them up: the narrowest width that still takes the same number of lines */
  for (let w = width - 12; w > width * .55; w -= 12) { const l = wrap(c, parts, w); if (l.length !== lines.length) break; lines = l; }
  c.fillStyle = "#13204d"; c.textBaseline = "middle";
  const lead = z * 1.16; let y = top + 6 + room / 2 - lead * lines.length / 2 + lead / 2;
  for (const l of lines) { c.fillText(l, PW / 2, y); y += lead; }
  return cv;
}

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
function value(cols, rows, r) {
  const a = Float32Array.from({ length: (cols + 2) * (rows + 2) }, r);
  return (u, v) => { const x = u * cols, y = v * rows, i = x | 0, j = y | 0, fx = x - i, fy = y - j, p = j * (cols + 2) + i; return (a[p] * (1 - fx) + a[p + 1] * fx) * (1 - fy) + (a[p + cols + 2] * (1 - fx) + a[p + cols + 3] * fx) * fy; };
}

export const BW = 480, BH = 334, PAD = 32;
const CELL = 5; /* the edge goes in little squares, like the fire */

/* a sheet on the fire. it catches at one corner, goes brown along an edge that moves, curls, and goes.
   at(p), p from 0 to 1, gives the picture and where along the edge it's alight. */
export function burning(source, { seed = 1, from = "corner", w: bw = BW, h: bh = BH } = {}) {
  const small = document.createElement("canvas"); small.width = bw; small.height = bh;
  const sc = small.getContext("2d", { willReadFrequently: true }); sc.drawImage(source, 0, 0, bw, bh);
  const src = sc.getImageData(0, 0, bw, bh).data;
  const out = document.createElement("canvas"); out.width = bw + 2 * PAD; out.height = bh + 2 * PAD;
  const oc = out.getContext("2d"), img = oc.createImageData(out.width, out.height), D = img.data;
  const r = random(seed * 7919 + 17), n1 = value(9, 7, r), n2 = value(30, 22, r);
  const cw = Math.ceil(bw / CELL), ch = Math.ceil(bh / CELL), T = new Float32Array(cw * ch);
  /* when each little square goes. the first corner is bottom right; the other bottom corner catches a bit later */
  for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
    const u = (i + .5) / cw, v = (j + .5) / ch;
    const a = Math.hypot((1 - u) * 1.25, (1 - v) * .9) / 1.54, b = Math.hypot(u * 1.25, (1 - v) * .9) / 1.54 + .34;
    let t = from === "corner" ? Math.min(a, b) : (1 - v) * .9 + .12 * u;
    T[j * cw + i] = t + (n1(u, v) - .5) * .26 + (n2(u, v) - .5) * .13;
  }
  let lo = 9, hi = -9; for (const t of T) { if (t < lo) lo = t; if (t > hi) hi = t; }
  for (let k = 0; k < T.length; k++) T[k] = (T[k] - lo) / (hi - lo);
  /* so that the paper goes at the pace we ask for, whatever shape the edge is: how much is gone -> where the edge is */
  const order = Float32Array.from(T).sort();
  const edgeAt = (gone) => gone >= 1 ? 1.01 : gone <= 0 ? -.04 + .04 * (gone + 1) : order[gone * order.length | 0];
  const when = (x, y) => T[clamp(y / CELL | 0, 0, ch - 1) * cw + clamp(x / CELL | 0, 0, cw - 1)];

  function at(p, flicker = 0, gone = p) {
    const th = edgeAt(gone), edge = [];
    D.fill(0);
    const curl = clamp(p * 1.7, 0, 1);
    for (let y = -PAD; y < bh + PAD; y++) for (let x = -PAD; x < bw + PAD; x++) {
      /* the burnt side lifts and rolls away from the flame, toward the middle */
      const near = clamp(1 - (when(x, y) - th) / .24, 0, 1) * (p > .02 ? 1 : 0), k = near * near * curl;
      const u = x / bw * 2 - 1, v = y / bh;
      const dx = x - bw / 2, dy = y - bh * .42, d = Math.hypot(dx, dy) || 1;
      let sx = x + dx / d * k * 34 + u * curl * (10 * (1 - v)), sy = y + dy / d * k * 26 + curl * (20 * Math.abs(u) ** 2.4 * (1 - v) - 8 * (1 - u * u) * (1 - v)) - curl * 4 * Math.sin(u * 5.5) * (1 - v);
      sx = Math.round(sx); sy = Math.round(sy);
      if (sx < 0 || sy < 0 || sx >= bw || sy >= bh) continue;
      const q = when(sx, sy) - th;
      if (q <= 0) continue;
      const o = ((y + PAD) * out.width + x + PAD) * 4, s = (sy * bw + sx) * 4;
      let R = src[s], G = src[s + 1], B = src[s + 2], A = 255;
      if (p > .005) {
        if (q < .022) { const f = (((sx / CELL | 0) * 7 + (sy / CELL | 0) * 13 + flicker) % 5); R = 255; G = f < 2 ? 238 : 180; B = f < 2 ? 150 : 50; }
        else if (q < .05) { R = 244; G = 104; B = 26; }
        else if (q < .085) { const m = (q - .05) / .035; R = 34 + 92 * m * m; G = 16 + 40 * m * m; B = 10 + 4 * m; }
        else if (q < .22) { let m = 1 - (q - .085) / .135; m = m * Math.sqrt(m) * clamp(p * 6, 0, 1); R *= 1 - .3 * m; G *= 1 - .58 * m; B *= 1 - .84 * m; }
        /* scorched cream goes tan before it goes black */
        if (k > .02 && q >= .05) { const shine = Math.sin(Math.min(1, k * 1.4) * Math.PI) * 38 - k * k * 46; R += shine; G += shine; B += shine * .8; }
        if (q < .022 && (x % 3 === 0) && y % 2 === 0) edge.push(x, y);
      }
      D[o] = R; D[o + 1] = G; D[o + 2] = B; D[o + 3] = A;
    }
    oc.putImageData(img, 0, 0);
    return { image: out, edge };
  }
  return { at };
}

/* drawn with one crease down the middle: fold 0 is flat, 1 is well folded. the words stay where you can read them */
let spare;
export function creased(c, image, cx, cy, w, h, fold, turn = 0) {
  c.save(); c.translate(cx, cy); c.rotate(turn);
  if (fold < .005) { c.drawImage(image, -w / 2, -h / 2, w, h); c.restore(); return; }
  const iw = image.width, ih = image.height, a = fold * .95, cos = Math.cos(a), lift = Math.sin(a) * .2;
  spare ||= document.createElement("canvas");
  const W = iw, H = Math.round(ih * 1.24); if (spare.width !== W || spare.height !== H) { spare.width = W; spare.height = H; }
  const k = spare.getContext("2d"), n = 48; k.globalCompositeOperation = "source-over"; k.clearRect(0, 0, W, H);
  for (let i = 0; i < n; i++) {
    const um = (i + .5) / n * 2 - 1, tall = ih * (1 + lift * Math.abs(um));
    k.drawImage(image, i * iw / n, 0, iw / n, ih, W / 2 + (i / n * 2 - 1) * iw / 2 * cos, (H - tall) / 2, iw / n * cos + 1, tall);
  }
  /* one side in shade, one catching the light, darkest at the crease */
  const g = k.createLinearGradient(W / 2 - iw / 2 * cos, 0, W / 2 + iw / 2 * cos, 0);
  g.addColorStop(0, `rgba(120,60,20,${.04 * fold})`); g.addColorStop(.499, `rgba(120,60,20,${.3 * fold})`); g.addColorStop(.501, `rgba(255,255,240,${.3 * fold})`); g.addColorStop(1, "rgba(255,255,240,0)");
  k.globalCompositeOperation = "source-atop"; k.fillStyle = g; k.fillRect(0, 0, W, H);
  c.drawImage(spare, -w / 2, -h * 1.24 / 2, w, h * 1.24); c.restore();
}
