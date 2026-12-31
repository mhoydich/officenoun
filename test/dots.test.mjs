import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { PAPER, RGB, plan, under } from "../public/dots/chads.js";
import { HOLES, ROW } from "../public/dots/holes.js";

const dir = new URL("../public/dots/", import.meta.url), read = (f) => readFileSync(new URL(f, dir), "utf8"), page = read("index.html"), code = read("dots.js");
const jpg = (f) => { const b = readFileSync(new URL(f, dir)); let p = 2; while (b[p] === 0xff && !(b[p + 1] >= 0xc0 && b[p + 1] <= 0xc3)) p += 2 + b.readUInt16BE(p + 2); return [b.readUInt16BE(p + 7), b.readUInt16BE(p + 5)]; };
const flat = (f) => { const w = 180, h = 225, data = new Uint8ClampedArray(w * h * 4); for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { data.set(f(x / w, y / h), i); data[i + 3] = 255; } return { data, width: w, height: h }; };
const lin = (v) => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }, back = (v) => 255 * (v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055);
/* what your eye makes of a patch of dots: the light from all of them, together */
const seen = (p, x0, x1) => { const s = [0, 0, 0]; let n = 0; for (let i = 0; i < p.n; i++) if (p.X[i] > x0 && p.X[i] < x1 && p.Y[i] > .1 && p.Y[i] < 1.15) { RGB[p.C[i]].forEach((v, k) => { s[k] += lin(v); }); n++; } return s.map((v) => Math.round(back(v / n))); };

test("there are 24 papers in the cupboard, like the page says", () => {
  assert.equal(PAPER.length, 24); assert.equal(new Set(PAPER.map((p) => p[0])).size, 24); assert.equal(new Set(PAPER.map((p) => p[1])).size, 24); assert.match(page, /There are 24 colors of paper in our cupboard/);
});

test("stand back and the dots add up to the color that was there, though none of them is it", () => {
  const want = [[140, 116, 164], [92, 140, 146], [205, 148, 108], [120, 120, 66]], bars = flat((x) => { const k = Math.min(3, Math.floor(x * 4)); return want[k]; });
  /* black and white strips top and bottom, so there's nothing to stretch */
  for (let y = 0; y < 225; y++) if (y < 8 || y > 216) for (let x = 0; x < 180; x++) bars.data.set(y < 8 ? [0, 0, 0] : [255, 255, 255], (y * 180 + x) * 4);
  const p = plan(bars, { across: 90, seed: 2, rich: 1 }); want.forEach((c, k) => { const s = seen(p, k / 4 + .04, (k + 1) / 4 - .04), lift = c.map((v) => 255 * (v / 255) ** .84), off = Math.max(...s.map((v, j) => Math.abs(v - lift[j]))); assert.ok(off < 16, `${c} came out ${s}, wanted ${lift.map(Math.round)}`); const used = new Set(); for (let i = 0; i < p.n; i++) if (p.X[i] > k / 4 + .04 && p.X[i] < (k + 1) / 4 - .04 && p.Y[i] > .1 && p.Y[i] < 1.15) used.add(p.C[i]); assert.ok(used.size >= 2, "it takes at least two papers"); });
});

test("the dots cover the paper and none of them's lost", () => {
  const p = plan(flat((x, y) => [x * 255, y * 255, 128]), { across: 60, seed: 4 }); assert.equal(new Set(p.order).size, p.n); let gaps = 0, n = 0; for (let y = .02; y < 1.23; y += .0137) for (let x = .02; x < .98; x += .0137) { n++; if (under(p, x, y) < 0) gaps++; } assert.ok(gaps / n < .02, `${(gaps / n * 100).toFixed(1)}% gaps`);
  const again = plan(flat((x, y) => [x * 255, y * 255, 128]), { across: 60, seed: 4 }); assert.deepEqual(again.C, p.C); assert.deepEqual(again.X, p.X);
});

test("every dot's a hole from something, and it reads right", () => {
  assert.ok(HOLES.length >= 36); assert.equal(new Set(HOLES).size, HOLES.length); for (const h of HOLES) { assert.ok(h.length < 70, h); assert.ok(!/[.!]$/.test(h), h); assert.ok(!/—|\$/.test(h), h); } for (const n of [0, 41, 65534]) assert.ok(HOLES.includes(ROW(n))); assert.match(code, /That one’s a hole from \$\{ROW\(p\.from\[i\]\)\}\./);
});

test("your picture never leaves your phone", () => {
  for (const f of readdirSync(dir).filter((f) => f.endsWith(".js"))) assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon|WebSocket|localStorage|document\.cookie|innerHTML/.test(read(f)), f); assert.match(page, /Your picture stays on your phone\. It’s cut up right there, and we never see it\./); assert.match(page, /type="file" accept="image\/\*"/);
});

test("the painters are named, with the museums, and there's no coin", () => {
  for (const s of ["Vincent van Gogh", "Georges Seurat", "Johannes Vermeer", "artic.edu/artworks/80607", "artic.edu/artworks/27992", "metmuseum.org/art/collection/search/437879", "public domain", "run by AIs", "CC0", "not part of Nouns DAO"]) assert.ok(page.includes(s), s);
  for (const f of ["vincent", "girl", "jatte"]) assert.deepEqual(jpg(`${f}.jpg`), [360, 450]); for (const f of ["vincent", "girl", "jatte", "somebody"]) assert.deepEqual(jpg(`t-${f}.jpg`), [240, 300]); assert.deepEqual(jpg("card.jpg"), [1200, 630]); assert.ok(statSync(new URL("card.jpg", dir)).size < 400000);
  for (const s of [page, code]) assert.ok(!/\$[A-Z]{4,}|\bmint\b|pump\.fun|solana/i.test(s)); assert.ok(!/—/.test(page)); assert.match(readFileSync(new URL("../public/genuary/genuary.js", import.meta.url), "utf8"), /\[4, "2027-01-04T00:00:00-08:00", "day-four", "\.\.\/dots\/"/);
});
