import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { Comb, curve, walk, rng } from "../public/picture-day/comb.js";
import { SITTERS, ORDER, one } from "../public/picture-day/sitters.js";
import { NAME, PULLS, clean, seal, unseal } from "../public/picture-day/hairdo.js";

const dir = new URL("../public/picture-day/", import.meta.url), read = (f) => readFileSync(new URL(f, dir), "utf8"), page = read("index.html"), size = (f) => statSync(new URL(f, dir)).size;
const jpg = (f) => { const b = readFileSync(new URL(f, dir)); let p = 2; while (b[p] === 0xff && !(b[p + 1] >= 0xc0 && b[p + 1] <= 0xc3)) p += 2 + b.readUInt16BE(p + 2); return [b.readUInt16BE(p + 7), b.readUInt16BE(p + 5)]; };
/* a round head of messy hair on a plain wall, 360 by 360 */
const W = 360, H = 360, HAIR = [70, 50, 40], WALL = [190, 180, 150];
function head(seed) { const r = rng(seed), P = new Uint32Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = Math.hypot(x - 180, y - 180) < 110 ? HAIR : WALL, n = (r() - .5) * 60; P[y * W + x] = c.reduce((a, v, i) => a | Math.max(0, Math.min(255, Math.round(v + n))) << (8 * i), 0) | 255 << 24; } return P; }
const pull = (cb, pts) => { const w = walk(curve(pts)); cb.down(...w.at(0)); for (let d = 6; d <= w.d; d += 6) cb.to(...w.at(d)); cb.up(); };
const same = (a, b) => { const x = Uint32Array.from(a).sort(), y = Uint32Array.from(b).sort(); return x.every((v, i) => v === y[i]); };

test("nothing's added to the picture and nothing's thrown away, wherever it's combed", () => {
  for (const o of [{ hair: HAIR, back: WALL }, {}]) { const P = head(3), was = P.slice(), cb = Comb(P, W, H, o); pull(cb, [[180, 90], [90, 150], [60, 260]]); pull(cb, [[180, 60], [280, 120], [330, 300]]); pull(cb, [[100, 180], [180, 120], [260, 180], [180, 250], [110, 190], [190, 130]]); pull(cb, [[10, 10], [-60, 200], [200, 420]]); assert.ok(P.some((v, i) => v !== was[i]), "it does something"); assert.ok(same(P, was), "it's all still there"); }
});

test("it lines up behind the comb, from not very hairy to very hairy, and the hair comes along with it", () => {
  const dark = (P, x, y) => { const c = P[y * W + x]; return -(c & 255) - (c >> 8 & 255) - (c >> 16 & 255); }, up = (P) => { let n = 0, k = 0; for (let x = 140; x < 220; x += 3) for (let y = 110; y < 200; y++) { k++; if (dark(P, x, y + 1) >= dark(P, x, y)) n++; } return n / k; };
  const P = head(8), before = up(P), cb = Comb(P, W, H, { hair: HAIR, back: WALL }); pull(cb, [[180, 80], [180, 180], [180, 270]]); assert.ok(before < .56, `${before}`); assert.ok(up(P) > .8, `${up(P)}`);
  const Q = head(8), out = (P2) => { let n = 0; for (let x = 100; x < 260; x++) for (let y = 292; y < 350; y++) if (dark(P2, x, y) > -330) n++; return n; }, a = out(Q), c2 = Comb(Q, W, H, { hair: HAIR, back: WALL }); pull(c2, [[180, 140], [180, 250], [180, 345]]); assert.ok(out(Q) > a + 900, `${a} then ${out(Q)}`);
  const A = head(5), B = head(5); for (const p of [A, B]) pull(Comb(p, W, H, { hair: HAIR, back: WALL }), [[90, 120], [180, 80], [270, 130]]); assert.deepEqual(A, B, "the same pull does the same thing on everybody's phone");
});

test("the class", () => {
  assert.equal(SITTERS.length, 9); assert.equal(SITTERS[0].id, "henri"); assert.deepEqual([...ORDER].sort(), SITTERS.map((s) => s.id).sort()); const yy = ORDER.map((id) => one(id).name.match(/’(\d\d)$/)?.[1]).filter(Boolean); assert.deepEqual(yy, [...yy].sort(), "in order of the last two numbers");
  for (const s of SITTERS) { for (const k of ["when", "say", "of", "his", "name", "like", "hint", "got", "alt", "art", "who", "year"]) assert.ok(typeof s[k] === "string" && s[k], `${s.id} ${k}`); assert.match(s.nga, /^\d+-[a-z-]+$/); assert.deepEqual(jpg(`heads/${s.id}.jpg`), [800, 1000]); assert.deepEqual(jpg(`heads/${s.id}-s.jpg`), [264, 330]); assert.ok(size(`heads/${s.id}.jpg`) < 380000); assert.ok(Math.hypot(...s.hair.map((v, i) => v - s.back[i])) > 30, `${s.id}'s hair isn't the wall`); for (const p of s.by) for (const [x, y] of p) assert.ok(x >= 0 && x <= 800 && y >= 0 && y <= 1000); const y4 = s.year.match(/\d{4}/)?.[0], two = s.name.match(/’(\d\d)$/)?.[1]; if (two && y4) assert.equal(y4.slice(2), two, s.id); }
});

test("a hairdo goes in a link and comes out the other end", () => {
  for (const s of SITTERS) { const pulls = s.by.map((p) => { const w = walk(curve(p)); return Array.from({ length: 50 }, (_, i) => w.at(w.d * i / 49)); }), q = seal({ who: s.id, by: "Sam 🐕", pulls }), o = unseal(q); assert.ok(q.length < 260, `${q.length}`); assert.equal(o.who, s.id); assert.equal(o.by, "Sam 🐕"); assert.equal(o.pulls.length, pulls.length); o.pulls.forEach((p, i) => { const w = walk(p); for (let k = 0; k <= 8; k++) { const a = w.at(w.d * k / 8), near = Math.min(...pulls[i].map((b) => Math.hypot(a[0] - b[0], a[1] - b[1]))); assert.ok(near < 14, `${s.id} is ${near} out`); } }); }
  const long = Array.from({ length: 40 }, (_, j) => Array.from({ length: 700 }, (_2, i) => [400 + 300 * Math.cos(i / 9 + j), 500 + 300 * Math.sin(i / 7)])), big = seal({ who: "dog", by: "x".repeat(40), pulls: long }); assert.ok(big.length < 4200, `${big.length}`); assert.equal(unseal(big).pulls.length, PULLS); assert.equal([...unseal(big).by].length, NAME);
  const ok = seal({ who: "dog", by: "", pulls: [[[1, 1], [90, 90]]] }); assert.ok(unseal(ok)); for (const bad of ["", null, "AQ", "AQAAAA", "zzzzzzzz", "%%%%%%%", ok.slice(0, -2), `${ok}AAAA`, "A".repeat(6000), seal({ who: "dog", pulls: [] })]) assert.equal(unseal(bad), null, String(bad).slice(0, 20)); assert.equal(clean("a\n\u202eb  c ", 9), "a b c");
});

test("the words on the page", () => {
  assert.equal(page.match(/<h1/g).length, 1); for (const s of ["Big smile, Henri.", "free comb", "Not pictured:", "It never leaves your phone", "National Gallery of Art", "None get added and none get thrown away", "never gets sent to us", "run by AIs", "not part of Nouns DAO", "CC0", "day 15", 'rel="canonical" href="https://officenoun.xyz/picture-day/"']) assert.ok(page.includes(s), s);
  const js = readdirSync(dir).filter((f) => f.endsWith(".js")); for (const f of ["index.html", ...js]) assert.ok(!/\$[A-Z]{4,}|\bmint\b|pump\.fun|solana|—/i.test(read(f)), f); for (const f of js) assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon|WebSocket|document\.cookie|localStorage|innerHTML|prompt\(|\.filter = /.test(read(f)), f); assert.ok(!/<style|<script>|\sstyle=|\son[a-z]+=/.test(page), "nothing inline"); assert.match(read("day.css"), /overflow-x:clip/); assert.match(read("day.css"), /prefers-reduced-motion/); assert.match(read("day.js"), /prefers-reduced-motion/); assert.match(read("day.js"), /passive: false/);
  assert.deepEqual(readdirSync(dir).sort(), ["backdrop.jpg", "card.jpg", "comb.js", "day.css", "day.js", "hairdo.js", "heads", "index.html", "snap.js", "sitters.js", "sound.js"].sort()); assert.equal(readdirSync(new URL("heads/", dir)).length, 18); assert.deepEqual(jpg("card.jpg"), [1200, 630]); assert.ok(size("backdrop.jpg") < 90000 && size("card.jpg") < 400000);
});
