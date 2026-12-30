// The owl from the iPhone app, square for square, and the picture that goes with a link to /app/.
// Run `node scripts/app-card.mjs` to draw public/app/card.png again. It also prints the owl's layers, which the two
// pages under public/app/ carry in their own styles, so neither of them has to fetch him.

import { deflateSync } from "node:zlib";
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chunk, encodePng, hexToRgb } from "./png.mjs";

/** The colors in the drawing. Nouns artwork is CC0, and so is this. */
export const PAINT = { a: "#f39d44", b: "#eeb78c", c: "#f9f5e9", d: "#5d3500", e: "#db8323", f: "#d19a54", g: "#ffffff", h: "#000000", i: "#5648ed", j: "#eab118" };

/** All of him. Rows 11 to 16 are the glasses: f is the frames, g and h are his eyes. */
export const OWL = [
  "................................",
  "................................",
  "............aaaaaaaaaa..........",
  "...........abbbbbbbbbba.........",
  "..........abccccbbccccba........",
  "..........abccccccccccba........",
  "..........abcddbccbddcba........",
  "..........abcccbccbcccba........",
  "..........abccccbbccccba........",
  "..........aabccccccccbba........",
  ".........eeeebccccccccba........",
  "........eeffffffcffffffa........",
  "........eefgghhfcfgghhfa........",
  ".......ffffgghhfffgghhfa........",
  ".......feefgghhfcfgghhfa........",
  ".......feefgghhfcfgghhfa........",
  ".......eeeffffffcffffff.........",
  ".......eeeeeaaacccccca..........",
  ".......eeeaaaacccccca...........",
  "......aeaaaaaaacccccc...........",
  ".....aaaaaaaaaaaccccccc.........",
  ".........iiiiiiiiiiiiii.........",
  ".........iiiiiiijiiiiii.........",
  ".........iiiiiijejiiiii.........",
  ".........iiiiiiijiiiiii.........",
  ".........ii.iiijjjiiiii.........",
  ".........ii.iijeeejiiii.........",
  ".........ii.iijjeejiiii.........",
  ".........ii.iijeeejiiii.........",
  ".........ii.iiijjjiiiii.........",
  ".........ii.iiiiiiiiiii.........",
  ".........ii.iiiiiiiiiii........."
];

const pick = (keep) => OWL.map((row) => row.replace(/[a-z]/g, (c) => (keep.includes(c) ? c : ".")));

/** In the dark you see his eyes, then his glasses, then him, so each is a layer. The lids go over his eyes when he blinks. */
export const LAYERS = {
  body: pick("abcdeij"),
  frames: pick("f"),
  eyes: pick("gh"),
  lids: OWL.map((row, y) => row.replace(/[a-z]/g, (c) => ("gh".includes(c) ? (y === 14 ? "d" : "b") : ".")))
};

/** One layer as a 32 by 32 picture with nothing behind it, small enough to sit in a stylesheet. */
export function layer(rows) {
  // Half a byte a square. Color 0 is nothing, and the rest are the ones this layer uses.
  const used = [...new Set(rows.join("").replaceAll(".", ""))], raw = Buffer.alloc(32 * 17);
  rows.forEach((row, y) => [...row].forEach((c, x) => { raw[y * 17 + 1 + (x >> 1)] |= (used.indexOf(c) + 1) << (x % 2 ? 0 : 4); }));
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", Buffer.from([0, 0, 0, 32, 0, 0, 0, 32, 4, 3, 0, 0, 0])),
    chunk("PLTE", Buffer.from([0, 0, 0, ...used.flatMap((c) => hexToRgb(PAINT[c]))])),
    chunk("tRNS", Buffer.from([0])),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0))
  ]);
}
export const url = (rows) => `url(data:image/png;base64,${layer(rows).toString("base64")})`;

// The card: the same wall, lamp and light as public/app/index.html, worked out dot by dot.

export const CARD = { width: 1200, height: 630 };
const [SQUARE, LAMP, BAR, X] = [15, 84, 290, CARD.width / 2];
const FLOOR = CARD.height - SQUARE * 8;
const clamp = (v) => Math.max(0, Math.min(1, v));
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const ease = (t) => t * t * (3 - 2 * t);

/** What a CSS gradient does: a list of [place, color] and somewhere along it. */
const along = (stops, t) => {
  const next = stops.findIndex(([at]) => at >= t);
  if (next < 1) return stops.at(next).at(1);
  const [[a, from], [b, to]] = [stops[next - 1], stops[next]];
  return mix(from, to, (t - a) / (b - a));
};
const stops = (...list) => list.map(([at, hex]) => [at, hexToRgb(hex)]);
const WALL = stops([0, "#7e7dba"], [0.05, "#6463a0"], [0.14, "#5a5a94"], [0.28, "#4e4f83"], [0.49, "#40426b"], [0.74, "#2f325a"], [1, "#1f244b"]);
const BOARDS = stops([0, "#573726"], [0.6, "#3a241a"], [1, "#2a1a14"]);
const BRASS = stops([0, "#d9b571"], [0.3, "#ffdf9a"], [0.52, "#ebd19b"], [1, "#e7cf9f"]);
const [NIGHT, WARM, BULB, DUSK, WOODLIGHT] = ["#101838", "#ffe0a0", "#ffecb4", "#0b0e3a", "#e2a060"].map(hexToRgb);

/** How much of a soft-edged box covers this spot. */
const smooth = (v) => 1 / (1 + Math.exp(-1.7 * v));
const glow = (x, y, [left, top, right, bottom], soft) =>
  (smooth((x - left) / soft) - smooth((x - right) / soft)) * (smooth((y - top) / soft) - smooth((y - bottom) / soft));

function wall(x, y) {
  let c = along(WALL, Math.hypot((x - X) / 912, (y - LAMP) / 660));
  // The light falls from the whole length of the bar, and hardly any goes up.
  c = mix(c, NIGHT, ease(clamp(((Math.atan2(Math.abs(x - X), y - LAMP + BAR * 0.42) * 180) / Math.PI - 44) / 43)));
  c = mix(c, NIGHT, ease(clamp((LAMP + 32 - y) / 72)));
  const near = Math.hypot((x - X) / (BAR * 0.78), (y - LAMP) / 64);
  return mix(c, WARM, near < 0.55 ? 0.4 - (near / 0.55) * 0.28 : clamp((1 - near) / 0.45) * 0.12);
}

function floor(x, y) {
  const down = (y - FLOOR) / (CARD.height - FLOOR);
  let c = along(BOARDS, down);
  if (down < 0.05) c = mix(c, [0, 0, 0], 0.6 * (1 - down / 0.05));
  if ((down > 0.21 && down < 0.23) || (down > 0.52 && down < 0.54)) c = mix(c, [0, 0, 0], 0.27);
  return mix(c, WOODLIGHT, 0.36 * clamp(1 - Math.hypot((x - X) / 528, down / 1.3)));
}

function lamp(c, x, y) {
  const bulb = [X - BAR * 0.46, LAMP, X + BAR * 0.46, LAMP + 12], side = Math.abs(x - X);
  c = mix(c, BULB, 0.5 * glow(x, y, [bulb[0], bulb[1] + 14, bulb[2], bulb[3] + 14], 30));
  c = mix(c, BULB, 0.8 * glow(x, y, [bulb[0] - 6, bulb[1] - 6, bulb[2] + 6, bulb[3] + 6], 9));
  if (side < 6.5 && y < LAMP) c = mix(hexToRgb("#a98b58"), hexToRgb("#7a6540"), (x - X + 6.5) / 13);
  if (side < BAR / 2 && y >= LAMP - 29 && y < LAMP) c = along(BRASS, (y - LAMP + 29) / 29);
  return x >= bulb[0] && x < bulb[2] && y >= bulb[1] && y < bulb[3] ? [255, 255, 255] : c;
}

/** The light's above him, so he's brighter at the top. */
function owl(c, x, y) {
  const [left, top] = [X - SQUARE * 16, CARD.height - SQUARE * 32], paint = OWL[Math.floor((y - top) / SQUARE)]?.[Math.floor((x - left) / SQUARE)];
  if (!PAINT[paint]) return c;
  const down = (y - top) / (SQUARE * 32);
  return mix(mix(hexToRgb(PAINT[paint]), hexToRgb("#fff2c8"), 0.2 * clamp(1 - down / 0.34)), DUSK, 0.32 * clamp((down - 0.46) / 0.54));
}

/** Every dot of the card, three bytes each. */
export function dots() {
  const { width, height } = CARD, out = Buffer.alloc(width * height * 3);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const c = owl(lamp((y < FLOOR ? wall : floor)(x + 0.5, y + 0.5), x + 0.5, y + 0.5), x, y);
      for (let i = 0; i < 3; i += 1) out[(y * width + x) * 3 + i] = Math.round(c[i]);
    }
  }
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const card = encodePng(CARD.width, CARD.height, dots());
  await writeFile(new URL("../public/app/card.png", import.meta.url), card);
  console.log(`public/app/card.png  ${card.length} bytes`);
  for (const [name, rows] of Object.entries({ ...LAYERS, all: OWL })) console.log(`${name}: ${url(rows)}`);
}
