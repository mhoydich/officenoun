// Renders the open-office board preview PNGs (full 640x336 and 195px phone width).
//   node scripts/open-board.mjs [--glyphs path/to/glyphs.bin] [--out briefs/open-office/board]
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { letters } from "../live-lib/floor/paint.js";
import { W, H, board } from "../live-lib/open/board.js";
import { encodePng } from "./png.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const GLYPHS_URL = "https://live.officenoun.pages.dev/live/r124/glyphs.bin";
const PHONE_W = 195;
const PHONE_H = Math.round((H * PHONE_W) / W); // 102

const clamp8 = (n) => (n < 0 ? 0 : n > 255 ? 255 : n);

/* BT.709 limited-range YUV420 { y, u, v } -> RGB Buffer (W * H * 3) */
export function yuvToRgb({ y, u, v }, w = W, h = H) {
  const cw = w >> 1;
  const rgb = Buffer.alloc(w * h * 3);
  for (let row = 0; row < h; row++) {
    const yRow = row * w;
    const cRow = (row >> 1) * cw;
    const outRow = yRow * 3;
    for (let col = 0; col < w; col++) {
      const Y = (y[yRow + col] - 16) * (255 / 219);
      const cIdx = cRow + (col >> 1);
      const cb = (u[cIdx] - 128) * (255 / 224);
      const cr = (v[cIdx] - 128) * (255 / 224);
      const at = outRow + col * 3;
      rgb[at] = clamp8(Math.round(Y + 1.5748 * cr));
      rgb[at + 1] = clamp8(Math.round(Y - 0.1873242729306488 * cb - 0.4681242729306488 * cr));
      rgb[at + 2] = clamp8(Math.round(Y + 1.8556 * cb));
    }
  }
  return rgb;
}

/* box-filter area downscaler for crisp phone-size previews */
export function scaleRgb(src, sw, sh, dw, dh) {
  const dst = Buffer.alloc(dw * dh * 3);
  const rx = sw / dw;
  const ry = sh / dh;
  for (let y = 0; y < dh; y++) {
    const sy0 = y * ry, sy1 = (y + 1) * ry;
    const iy0 = Math.floor(sy0), iy1 = Math.min(sh - 1, Math.ceil(sy1) - 1);
    for (let x = 0; x < dw; x++) {
      const sx0 = x * rx, sx1 = (x + 1) * rx;
      const ix0 = Math.floor(sx0), ix1 = Math.min(sw - 1, Math.ceil(sx1) - 1);
      let r = 0, g = 0, b = 0, wSum = 0;
      for (let iy = iy0; iy <= iy1; iy++) {
        const wy = Math.min(sy1, iy + 1) - Math.max(sy0, iy);
        const rowOff = iy * sw * 3;
        for (let ix = ix0; ix <= ix1; ix++) {
          const wx = Math.min(sx1, ix + 1) - Math.max(sx0, ix);
          const weight = wx * wy;
          const p = rowOff + ix * 3;
          r += src[p] * weight;
          g += src[p + 1] * weight;
          b += src[p + 2] * weight;
          wSum += weight;
        }
      }
      const at = (y * dw + x) * 3;
      dst[at] = clamp8(Math.round(r / wSum));
      dst[at + 1] = clamp8(Math.round(g / wSum));
      dst[at + 2] = clamp8(Math.round(b / wSum));
    }
  }
  return dst;
}

const ELEVEN = [
  { seat: 1, name: "maya", job: "inbox", staff: false, done: false },
  { seat: 2, name: "sam", job: "the report", staff: false, done: true },
  { seat: 3, name: "ren", job: "code", staff: false, done: false },
  { seat: 4, name: "priya", job: "invoices", staff: false, done: false },
  { seat: 5, name: "tom", job: "laundry", staff: false, done: true },
  { seat: 6, name: "nora", job: "a chapter", staff: false, done: false },
  { seat: 7, name: "jules", job: "the slides", staff: false, done: false },
  { seat: 8, name: "omar", job: "taxes", staff: false, done: false },
  { seat: 9, name: "keiko", job: "a drawing", staff: false, done: false },
  { seat: 10, name: "leo", job: "phone call", staff: false, done: true },
  { seat: 11, name: "claire", job: "packing", staff: false, done: false },
];

export const SCENES = [
  { name: "nobody", seats: [], now: 0 },
  {
    name: "one",
    seats: [{ seat: 1, name: "maya", job: "inbox", staff: false, done: false }],
    now: 0,
  },
  {
    name: "three",
    seats: [
      { seat: 1, name: "maya", job: "inbox", staff: false, done: false },
      { seat: 2, name: "sam", job: "the report", staff: false, done: true },
      { seat: 3, name: "ren", job: "code", staff: false, done: false },
    ],
    now: 0,
  },
  {
    name: "eight",
    seats: ELEVEN.slice(0, 8),
    now: 0,
  },
  {
    name: "eleven-page-1",
    seats: ELEVEN,
    now: 0,
  },
  {
    name: "eleven-page-2",
    seats: ELEVEN,
    now: 12,
  },
  {
    name: "staff-and-people",
    seats: [
      { seat: 1, name: "clerk", job: "admin", staff: true, done: false },
      { seat: 2, name: "archivist", job: "reading", staff: true, done: false },
      { seat: 3, name: "scribe", job: "writing", staff: true, done: true },
      { seat: 4, name: "runner", job: "one email", staff: true, done: false },
      { seat: 5, name: "maya", job: "the budget", staff: false, done: false },
      { seat: 6, name: "sam", job: "thank yous", staff: false, done: true },
    ],
    now: 0,
  },
  {
    name: "edge-cases",
    seats: [
      { seat: 1, name: "WWWWWWWWWW", job: "the budget", staff: false, done: false },
      { seat: 2, name: "mmmmmmmmmm", job: "thank yous", staff: false, done: false },
      { seat: 3, name: "Alexandria", job: "phone call", staff: false, done: false },
      { seat: 4, name: "christophe", job: "the report", staff: false, done: true },
      { seat: 5, name: "WWWWWWWWWW", job: "the slides", staff: true, done: false },
      { seat: 6, name: "barnabas", job: "mystery task", staff: false, done: false },
      { seat: 7, name: "田中太郎", job: "homework", staff: false, done: false },
      { seat: 8, name: "🔥✨", job: "a drawing", staff: false, done: false },
    ],
    now: 0,
  },
];

async function loadGlyphs(glyphsPath) {
  if (glyphsPath) {
    const buf = await readFile(glyphsPath);
    return letters(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  }
  const res = await fetch(GLYPHS_URL);
  if (!res.ok) throw new Error(`failed to fetch glyphs.bin: ${res.status}`);
  return letters(await res.arrayBuffer());
}

function parseArgs(argv) {
  let glyphs = process.env.GLYPHS || null;
  let out = path.join(ROOT, "briefs/open-office/board");
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--glyphs" && argv[i + 1]) glyphs = argv[++i];
    else if (argv[i] === "--out" && argv[i + 1]) out = path.resolve(argv[++i]);
  }
  return { glyphs, out };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { glyphs, out } = parseArgs(process.argv.slice(2));
  const L = await loadGlyphs(glyphs);
  await mkdir(out, { recursive: true });

  for (const scene of SCENES) {
    const t0 = performance.now();
    const sheet = board(L, scene.seats, scene.now);
    const ms = performance.now() - t0;
    const fullRgb = yuvToRgb(sheet, W, H);
    const phoneRgb = scaleRgb(fullRgb, W, H, PHONE_W, PHONE_H);
    const fullPath = path.join(out, `${scene.name}.png`);
    const phonePath = path.join(out, `${scene.name}-195.png`);
    await Promise.all([
      writeFile(fullPath, encodePng(W, H, fullRgb)),
      writeFile(phonePath, encodePng(PHONE_W, PHONE_H, phoneRgb)),
    ]);
    console.log(`${scene.name.padEnd(18)} ${ms.toFixed(2)} ms -> ${path.relative(ROOT, fullPath)}, ${path.relative(ROOT, phonePath)}`);
  }
}
