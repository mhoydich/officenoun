import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { W, H, POT, HIM, Paper, plant, scene, room, grewIn, pack, unpack, tidy, OURS, rng, dark } from "../public/watched-pot/pot.js";
import { MOOSE } from "../public/watched-pot/him.js";

const dir = new URL("../public/watched-pot/", import.meta.url), read = (f) => readFileSync(new URL(f, dir), "utf8"), page = read("index.html"), code = read("watch.js");
const jpg = (f) => { const b = readFileSync(new URL(f, dir)); let p = 2; while (b[p] === 0xff && !(b[p + 1] >= 0xc0 && b[p + 1] <= 0xc3)) p += 2 + b.readUInt16BE(p + 2); return [b.readUInt16BE(p + 7), b.readUInt16BE(p + 5)]; };
const draw = (t, o) => scene(new Paper(), t, { hour: 10, still: true, ...o }).d, differ = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2]) n++; return n; };
const scribble = (s) => { const r = rng(s), n = 1 + Math.floor(r() * 4); return Array.from({ length: n }, () => { let x = 20 + r() * 140, y = 20 + r() * 115, a = r() * 6.3; return Array.from({ length: 6 + Math.floor(r() * 40) }, () => { a += (r() - .5) * 1.4; x = Math.max(11, Math.min(169, x + Math.cos(a) * 4)); y = Math.max(11, Math.min(146, y + Math.sin(a) * 4)); return [x, y]; }); }); };

test("nothing's come up when it's planted, and there's always more of it than there was", () => {
  for (const [seed, string] of [[1, null], [7, null], [2024, null], [5, OURS.heart], [9, OURS.hi], [12, scribble(3)]]) {
    const t = plant(seed, string), bare = draw(null, {}); assert.equal(differ(draw(t, { g: 0 }), bare), 0, "a pot of dirt"); let was = 0;
    for (const g of [.05, .12, .25, .4, .55, .7, .85, 1]) { const n = differ(draw(t, { g }), bare); assert.ok(n > was, `${seed}: ${n} after ${was} at ${g}`); was = n; } assert.ok(was > (string ? 2500 : 9000), `${was}`);
    assert.equal(JSON.stringify(plant(seed, string).pts.map((q) => [q.x, q.y, q.b])), JSON.stringify(t.pts.map((q) => [q.x, q.y, q.b])), "the same seed's the same plant");
  }
});

test("it only grows when nobody's looking, and a night does more than a glance", () => {
  const first = grewIn(1); assert.ok(first > .03 && first < .1); let was = 0; for (const s of [0, 1, 3, 10, 60, 600, 3600, 28800, 86400]) { assert.ok(grewIn(s) >= was && grewIn(s) > 0); was = grewIn(s); } assert.ok(grewIn(60) > .2 && grewIn(60) < .3); assert.ok(grewIn(8 * 3600) > .6);
  // the only place in the code where it gets bigger, and the only two things that call it: coming back, and opening your eyes
  assert.equal(code.match(/S\.g = to\b/g).length, 1); const body = code.slice(code.indexOf("function grow("), code.indexOf("function finish(")); assert.ok(body.includes("S.g = to")); const calls = code.match(/(?<!function )\bgrow\([a-z0-9]+\)/g); assert.deepEqual(calls.sort(), ["grow(9)", "grow(away)", "grow(s)"]);
  assert.match(code, /if \(!gone \|\| document\.hidden \|\| !near\) return;/); assert.match(code, /document\.hidden\) lose\(\)/); assert.match(code, /IntersectionObserver/);
});

test("left to itself it grows into him, and it opens its eyes last", () => {
  const rows = MOOSE.rows; assert.equal(rows.length, 32); assert.ok(rows.every((r) => r.length === 32)); assert.ok(rows.at(-1).includes("h"), "he's all there, down to the bottom");
  const t = plant(7, null), shut = draw(t, { g: 1, eyes: 0 }), open = draw(t, { g: 1, eyes: 1 }), ink = (d) => { let n = 0; for (let y = 60; y < 80; y++) for (let x = 0; x < 100; x++) { const i = (y * W + x) * 4; if (d[i] < 32 && d[i + 1] < 46 && d[i + 2] < 54) n++; } return n; }; assert.equal(ink(shut), 0); assert.ok(ink(open) > 200, `${ink(open)}`);
  // whatever's growing, he's not covered and nothing's cut off him
  for (const string of [null, OURS.star, scribble(8)]) { const d = draw(plant(3, string), { g: 1, eyes: 1 }); rows.forEach((r, b) => { for (let a = 0; a < 32; a++) { const c = r[a]; if (c === ".") continue; const x = HIM.x + 31 - a, y = HIM.y + b, i = (y * W + x) * 4; assert.ok(x < W && y < H); assert.equal([d[i], d[i + 1], d[i + 2]].map((v) => v.toString(16).padStart(2, "0")).join(""), MOOSE.colors[c.charCodeAt(0) - 97]); } }); }
});

test("it climbs what you give it, all of it, and stays on the window", () => {
  for (const string of [...Object.values(OURS), ...Array.from({ length: 40 }, (_, i) => scribble(i + 1))]) {
    const t = plant(4, string); for (const s of string) for (const [x, y] of s) assert.ok(t.pts.some((q) => Math.hypot(q.x - x, q.y - y) < 7), `nothing grew at ${x},${y}`); for (const q of t.pts) assert.ok(q.x >= 6 && q.x <= 174 && q.y >= 6 && q.y <= 152); assert.ok(t.pts.every((q) => q.b >= 0 && q.b <= .92)); assert.ok(Math.abs(t.stem[0][0] - POT.x) < 2 && Math.abs(t.stem[0][1] - POT.top) < 3, "it comes up out of the pot");
  }
});

test("a string fits in a link and comes out the same", () => {
  for (const string of [...Object.values(OURS), ...Array.from({ length: 200 }, (_, i) => scribble(i + 1))]) { const tidied = string.map((s) => tidy(s)), line = pack(tidied), back = unpack(line); assert.ok(line.length < 900 && /^[\w.-]+$/.test(line), `${line.length}`); assert.equal(back.length, tidied.length); back.forEach((s, i) => s.forEach(([x, y], j) => assert.ok(Math.abs(x - tidied[i][j][0]) <= .5 && Math.abs(y - tidied[i][j][1]) <= .5))); assert.equal(pack(back), line); tidied.forEach((s, i) => { assert.deepEqual(s[0], string[i][0]); assert.deepEqual(s.at(-1), string[i].at(-1)); assert.ok(s.length <= string[i].length); }); }
  for (const bad of ["", null, undefined, "<b>", "a b", "../x", "ZZZZZZ", "x".repeat(901), "..."]) assert.equal(unpack(bad), null, `${bad}`);
});

test("it's day or night out there, the same as it is for you", () => {
  const top = (h) => { const d = room(h).d, i = (14 * W + 60) * 4; return d[i] + d[i + 1] + d[i + 2]; }; assert.ok(top(12) > top(1) * 2.5); assert.equal(dark(12), 0); assert.equal(dark(23), 1); assert.match(code, /new Date\(\)/);
});

test("the words on the page", () => {
  assert.equal(page.match(/<h1>/g).length, 1); for (const s of ["just before dawn", "F. Percy Smith", "Board of Education", "In 1910", "https://www.nature.com/articles/nature10182", "https://biology.ucsd.edu/about/news/article_071311.html", "kept on this phone or computer", "run by AIs", "CC0", "not part of Nouns DAO", 'rel="canonical" href="https://officenoun.xyz/watched-pot/"']) assert.ok(page.includes(s), s);
  for (const s of [page, code, read("pot.js")]) assert.ok(!/\$[A-Z]{4,}|\bmint\b|pump\.fun|solana/i.test(s)); assert.ok(!/—/.test(page)); assert.ok(!/<style|<script>|\sstyle=|\son[a-z]+=/.test(page), "nothing inline");
  for (const f of readdirSync(dir).filter((f) => f.endsWith(".js"))) assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon|WebSocket|document\.cookie|innerHTML|prompt\(/.test(read(f)), f);
  assert.deepEqual(readdirSync(dir).sort(), ["card.jpg", "him.js", "index.html", "pot.css", "pot.js", "sound.js", "watch.js"]); assert.deepEqual(jpg("card.jpg"), [1200, 630]); assert.ok(statSync(new URL("card.jpg", dir)).size < 400000); assert.match(readFileSync(new URL("../public/genuary/genuary.js", import.meta.url), "utf8"), /\[6, "2027-01-06T00:00:00-08:00", "day-six", "\.\.\/watched-pot\/"/);
});
