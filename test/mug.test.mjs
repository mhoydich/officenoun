import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { Sheet } from "../public/mug/sheet.js";
import { SEAT } from "../public/mug/wet.js";
import { DRAWN } from "../public/mug/drawings.js";
import { MOST, pack, unpack } from "../public/mug/link.js";

const dir = new URL("../public/mug/", import.meta.url), read = (f) => readFileSync(new URL(f, dir), "utf8"), page = read("index.html"), code = read("mug.js");
const jpg = (f) => { const b = readFileSync(new URL(f, dir)); let p = 2; while (b[p] === 0xff && !(b[p + 1] >= 0xc0 && b[p + 1] <= 0xc3)) p += 2 + b.readUInt16BE(p + 2); return [b.readUInt16BE(p + 7), b.readUInt16BE(p + 5)]; };
const spill = { kind: "spill", x: 110, y: 110, r: 46, tilt: null, seed: 4 };
/* how brown the paper is, by how far in from the edge of the spill you are */
function bands(s, q) { const { W, D } = s, wet = new Set(q.on), far = new Map(); let ring = q.on.filter((i) => [1, -1, W, -W].some((d) => !wet.has(i + d))), n = 0; const seen = new Set(ring), out = []; while (ring.length) { for (const i of ring) far.set(i, n); const next = []; for (const i of ring) for (const d of [1, -1, W, -W]) if (wet.has(i + d) && !seen.has(i + d)) { seen.add(i + d); next.push(i + d); } ring = next; n++; } const sum = [], count = []; return { read: () => { sum.length = count.length = 0; for (const [i, k] of far) { sum[k] = (sum[k] || 0) + D[i]; count[k] = (count[k] || 0) + 1; } out.length = 0; for (let k = 0; k < sum.length; k++) out.push(sum[k] / count[k]); return out.slice(); } }; }

test("a spill dries darker round the edge, and nobody drew the edge on", () => {
  const s = new Sheet(220, 220), q = s.land(spill).reduce((a, b) => (b.n > a.n ? b : a)), b = bands(s, q), start = b.read(); assert.ok(Math.max(...start) < .12, "it starts off even"); s.finish(.05); const end = b.read(), edge = Math.max(end[0], end[1], end[2]), middle = end.slice(8, -6).reduce((x, y) => x + y) / (end.length - 14);
  assert.ok(edge > middle * 4, `edge ${edge.toFixed(2)}, middle ${middle.toFixed(2)}`); assert.ok(middle > .05, "but the middle keeps a bit"); assert.ok(!/edge|dark/i.test(read("sheet.js").replace(/\/\*[\s\S]*?\*\//g, "")), "there's no line in the code that darkens an edge");
});

test("the coffee flows out, and the last ones go fastest", () => {
  const s = new Sheet(220, 220), q = s.land(spill).reduce((a, b) => (b.n > a.n ? b : a)), cx = q.X.reduce((a, b) => a + b) / q.count, cy = q.Y.reduce((a, b) => a + b) / q.count, r0 = Float64Array.from({ length: q.count }, (_, i) => Math.hypot(q.X[i] - cx, q.Y[i] - cy)), speed = [];
  let px = q.X.slice(), py = q.Y.slice(); while (!q.over) { const before = q.stuck.slice(); s.step(.05); let v = 0, n = 0; if (q.stuck) for (let i = q.us; i < q.count; i++) if (!q.stuck[i] && !before[i]) { v += Math.hypot(q.X[i] - px[i], q.Y[i] - py[i]) / .05; n++; } if (n > 20) speed.push(v / n); if (q.over) break; px = q.X.slice(); py = q.Y.slice(); }
  const part = (a, b) => { const x = speed.slice(Math.floor(speed.length * a), Math.floor(speed.length * b)); return x.reduce((m, n) => m + n) / x.length; }; assert.ok(part(.92, 1) > part(.1, .5) * 1.8, `${part(.1, .5).toFixed(1)} then ${part(.92, 1).toFixed(1)}`);
  let out = 0; for (let i = q.us; i < q.count; i++) if (Math.hypot(px[i] - cx, py[i] - cy) > r0[i]) out++; assert.ok(out / (q.count - q.us) > .85, "nearly everybody ends up further out than they started");
});

test("everybody gets a place to stand, and it's on the coffee", () => {
  const s = new Sheet(220, 220), q = s.land(spill).reduce((a, b) => (b.n > a.n ? b : a)), wet = new Set(q.on), { us } = q; assert.ok(us > 300); s.finish(.05); assert.equal(q.X.length, us); assert.ok(q.done && !q.cells, "the working out is thrown away once it's dry");
  let close = 0; for (let i = 0; i < us; i++) { assert.ok(wet.has(Math.round(q.Y[i] + q.oy) * 220 + Math.round(q.X[i] + q.ox)) || [-1, 0, 1].some((a) => [-1, 0, 1].some((b) => wet.has((Math.round(q.Y[i] + q.oy) + b) * 220 + Math.round(q.X[i] + q.ox) + a))), `somebody's off the edge: ${i}`); for (let j = 0; j < i; j++) if (Math.hypot(q.X[i] - q.X[j], q.Y[i] - q.Y[j]) < SEAT * .4) close++; } assert.ok(close < us * .02, `${close} on somebody's toes`);
});

test("the same mug in the same place leaves the same mark", () => {
  const a = new Sheet(260, 260), b = new Sheet(260, 260), m = { kind: "ring", x: 130, y: 130, r: 62, tilt: null, seed: 9 }; a.land(m); b.land(m); a.finish(.05); b.finish(.05); assert.deepEqual(a.D, b.D);
  const lean = new Sheet(260, 260); let right = 0, left = 0; for (const q of lean.land({ ...m, tilt: 0 })) for (const i of q.on) if (i % 260 > 130) right++; else left++; assert.ok(right > 400 && left < right * .12, "lean it to the right and only the right side touches");
});

test("a drawing fits in a link and comes back out", () => {
  for (const [name, d] of Object.entries(DRAWN)) { assert.ok(d.length <= MOST); const p = pack(d); assert.equal(p.length, 1 + 7 * d.length); assert.match(p, /^[\w-]+$/); const u = unpack(p); assert.equal(u.length, d.length, name); u.forEach((s, i) => { assert.equal(s.x, d[i].x); assert.equal(s.y, d[i].y); assert.equal(s.seed, d[i].seed); assert.equal(s.kind, d[i].kind); assert.ok(Math.abs(s.r - d[i].r) < 2, `${name} ${i}`); if (d[i].tilt === null) assert.equal(s.tilt, null); else assert.ok(Math.cos(s.tilt - d[i].tilt) > .97); }); }
  for (const bad of ["", "a", "b1234567", "a123456", "a<script>", "a_______", null]) assert.equal(unpack(bad), null, String(bad)); assert.equal(unpack("a" + pack(DRAWN.owl).slice(1).repeat(9)).length, MOST);
});

test("our own drawings only use the mugs on the page", () => {
  assert.deepEqual(Object.keys(DRAWN).sort(), [...page.matchAll(/<button type="button" value="([a-z]{3,})"><img/g)].map((m) => m[1]).sort()); const sizes = [...page.matchAll(/<button type="button" value="(\d+)"/g)].map((m) => +m[1]).filter(Boolean);
  for (const d of Object.values(DRAWN)) for (const s of d) { if (s.kind === "ring") assert.ok(sizes.includes(s.r)); else assert.ok(s.r >= 8 && s.r <= 62); assert.ok(s.x > 0 && s.x < 900 && s.y > 0 && s.y < 1125); }
  for (const k of Object.keys(DRAWN)) assert.deepEqual(jpg(`${k}.jpg`), [300, 300]);
});

test("what you draw stays with you", () => {
  for (const f of readdirSync(dir).filter((f) => f.endsWith(".js"))) assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon|WebSocket|localStorage|document\.cookie|innerHTML/.test(read(f)), f); assert.match(page, /What you draw stays on your phone, unless you send it to somebody/);
});

test("the page says where the science is from, and has no coin on it", () => {
  assert.match(page, /doi\.org\/10\.1038\/39827/); assert.match(page, /utwente\.nl/); assert.match(page, /run by AIs/); assert.match(page, /CC0/); assert.match(page, /not part of Nouns DAO/); assert.deepEqual(jpg("card.jpg"), [1200, 630]); assert.ok(statSync(new URL("card.jpg", dir)).size < 300000);
  for (const s of [page, code]) assert.ok(!/\$[A-Z]{4,}|\bmint\b|pump\.fun|solana/i.test(s)); assert.ok(!/—/.test(page)); assert.match(readFileSync(new URL("../public/genuary/genuary.js", import.meta.url), "utf8"), /\[3, "2027-01-03T00:00:00-08:00", "day-three", "\.\.\/mug\/"/);
});
