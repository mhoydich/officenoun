import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { person, stand, bow, KNOT, PARTS } from "../public/is-this-the-line/people.js";
import { crowd, lineup, stops } from "../public/is-this-the-line/crowd.js";
import { WITH, ANY, AGAIN, FIRST, MOVING } from "../public/is-this-the-line/talk.js";
import { Line } from "../public/is-this-the-line/scene.js";
import { flow } from "../public/is-this-the-line/lace.js";
import { rows, snake } from "../public/is-this-the-line/poster.js";

const dir = new URL("../public/is-this-the-line/", import.meta.url), read = (f) => readFileSync(new URL(f, dir), "utf8"), page = read("index.html");
const jpg = (f) => { const b = readFileSync(new URL(f, dir)); let p = 2; while (b[p] === 0xff && !(b[p + 1] >= 0xc0 && b[p + 1] <= 0xc3)) p += 2 + b.readUInt16BE(p + 2); return [b.readUInt16BE(p + 7), b.readUInt16BE(p + 5)]; };
const long = (p) => p.reduce((s, q, i) => i ? s + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0, 0);

test("it really is one line", () => {
  for (const seed of [1, 3, 8, 21, 400]) { const l = new Line(seed, 40), { pts } = l.path(2, -400, 20000); assert.ok(pts.length > 1800); assert.equal(pts.at(-1)[1], 0, "it finishes on the ground, behind whoever's last"); assert.ok(pts.at(-1)[0] > l.l.at(-1).x); assert.ok(pts.every(([x, y]) => Number.isFinite(x) && Number.isFinite(y)));
    let was = null; for (const [x, y] of pts) { if (was && Math.hypot(x - was[0], y - was[1]) > 380) assert.ok(was[1] > -8 && y > -8, `${seed}: it only goes a long way along the ground, not ${was} to ${x},${y}`); was = [x, y]; } }
});

test("everybody has their feet on the ground, and nobody's standing on anybody", () => {
  const seen = new Set(); for (let s = 1; s <= 60; s++) { const l = lineup(crowd(s, 40)); l.forEach((p, i) => { assert.ok(p.pts.every((q) => q[1] <= .01)); assert.equal(p.pts[0][1], 0); assert.equal(p.pts.at(-1)[1], 0); assert.ok(p.pts[0][2] && p.pts.at(-1)[2]); assert.ok(p.top < -150 && p.top > -860, `${p.top}`); if (i) assert.ok(p.x + p.x0 > l[i - 1].x + l[i - 1].x1 + 5, `${s}:${i}`); assert.ok(Math.abs(p.pts[0][0] - p.pts.at(-1)[0]) < 9, "the line comes back to where it left the ground"); seen.add(JSON.stringify(p.pts)); }); }
  assert.ok(seen.size > 2150, `${seen.size} different people out of 2400`); assert.deepEqual(crowd(7, 30), crowd(7, 30));
  for (const hair of PARTS.HAIR) for (const prop of PARTS.PROP) { const p = person({ hair, prop }); assert.ok(p.pts.length > 60 && p.pts.every((q) => q.slice(0, 2).every(Number.isFinite)), `${hair} ${prop}`); }
});

test("they can look round and take a step without coming apart", () => {
  const p = { ...person({ hair: "pony", prop: "cake" }), x: 500, seed: 3 }; for (const o of [{ turn: 1 }, { turn: .5 }, { step: .2 }, { step: .7 }, { dx: -40, tip: 20 }]) { const q = stand(p, 4, o); assert.equal(q.length, p.pts.length); q.forEach(([x, y], i) => { assert.ok(Math.abs(x - 500 - p.pts[i][0]) < 260 && Math.abs(y - p.pts[i][1]) < 20); }); } const a = stand(p, 0, { still: true }), b = stand(p, 0, { still: true, step: .999 }); assert.ok(Math.abs(a[0][0] - b[0][0] - 44) < 1.5, "a step's a step");
});

test("what they think it's for", () => {
  for (const k in WITH) assert.ok(WITH[k].length, k); for (const k of Object.keys(PARTS.PROP)) assert.ok(WITH[PARTS.PROP[k]], PARTS.PROP[k]); const all = [...ANY, ...AGAIN, ...FIRST, ...MOVING, ...Object.values(WITH).flat()]; for (const s of all) { assert.ok(s === s.toLowerCase() && s.length < 48 && /[.?!…]$/.test(s) && !/'/.test(s), s); assert.ok(!/shoe|lace/.test(s), `don't give it away: ${s}`); } assert.equal(new Set(ANY).size, ANY.length); assert.ok(ANY.length >= 40);
  for (let s = 1; s <= 80; s++) for (const p of crowd(s, 40)) assert.ok(p.says.length && p.says.every((t) => typeof t === "string" && t));
});

test("he pulls it, and they all go", () => {
  const l = new Line(5, 30); let was = Infinity; for (let n = 30; n >= 0; n -= .25) { l.tail = n; const { pts, tip } = l.path(0, -400, 20000), k = long(flow(pts)); assert.ok(k <= was + 1, `${n}`); if (n > 0 && n < 30) assert.ok(tip); was = k; } l.l = []; l.tail = 0; l.bow = 1; const { pts } = l.path(0, -400, 1400); assert.ok(pts.length > 70 && pts.every((p) => p[0] > -200 && p[0] < 420), "and then there's only him"); const b = bow(1); assert.deepEqual(b[0].slice(0, 2), KNOT); assert.deepEqual(b.at(-1).slice(0, 2), KNOT); assert.ok(b.some((p) => p[0] < KNOT[0] - 40) && b.some((p) => p[0] > KNOT[0] + 40), "two loops");
  l.up = 1; assert.ok(Math.min(...l.path(0, -400, 1400).pts.map((p) => p[1])) < -480, "he can stand up"); const y = Line.first(9); assert.equal(y.l.length, 1); assert.ok(y.you.you && !y.man); y.more(12); assert.equal(y.l.length, 13);
});

test("the more people there are, the more people stop", () => { assert.ok(Math.abs(stops(1) - .04) < 1e-9); assert.ok(Math.abs(stops(15) - .4) < 1e-9); for (let n = 1; n < 60; n++) assert.ok(stops(n + 1) >= stops(n)); assert.equal(stops(400), stops(15)); });

test("everybody gets in the picture", () => {
  for (const n of [1, 6, 40, 200]) { const l = Line.first(4); l.more(n); for (const k of [.5, .3, .12]) { const R = rows(l.l, k, 1080, 74); assert.deepEqual(R.flat().map((q) => q.p.i), l.l.map((p) => p.i)); const s = snake(l.l, k, 1080, 74, 170); assert.equal(s.n, R.length); assert.ok(s.pts.every(([x, y]) => x > 4 && x < 1076 && y > 120 && y <= s.end + 1), `${n} at ${k}`); } }
});

test("the words on the page", () => {
  assert.equal(page.match(/<h1/g).length, 1); for (const s of ["Is this the line?", "Nobody knows what it’s for", "The drawing power of crowds", "In 1969 three psychologists", "4 in every 100", "it was 40", "Stanley Milgram, Leonard Bickman and Lawrence Berkowitz", "https://doi.org/10.1037/h0028070", "we’ve drawn a straight line", "run by AIs", "CC0", "It doesn’t tell us", 'rel="canonical" href="https://officenoun.xyz/is-this-the-line/"']) assert.ok(page.includes(s), s); assert.ok(!/shoelace/i.test(page), "nor does the page give it away");
  for (const f of ["index.html", "queue.js", "talk.js", "people.js"]) { assert.ok(!/\$[A-Z]{4,}|\bmint\b|pump\.fun|solana/i.test(read(f)), f); assert.ok(!/—/.test(read(f)), f); } assert.ok(!/<style|<script>|\sstyle=|\son[a-z]+=/.test(page), "nothing inline");
  for (const f of readdirSync(dir).filter((f) => f.endsWith(".js"))) assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon|WebSocket|document\.cookie|innerHTML|prompt\(/.test(read(f)), f);
  assert.deepEqual(readdirSync(dir).sort(), ["card.jpg", "crowd.js", "index.html", "lace.js", "line.css", "people.js", "poster.js", "queue.js", "scene.js", "sound.js", "talk.js"]); assert.deepEqual(jpg("card.jpg"), [1200, 630]); assert.ok(statSync(new URL("card.jpg", dir)).size < 400000); assert.match(readFileSync(new URL("../public/genuary/genuary.js", import.meta.url), "utf8"), /\[10, "2027-01-10T00:00:00-08:00", "day-ten", "\.\.\/is-this-the-line\/"/);
});
