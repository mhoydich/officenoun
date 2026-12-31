import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { hand, far, breath, puffs, BOX } from "../public/all-hands/hands.js";
import { OCHRE, MOST, NAME, TITLE, clean, pose, spot, seal, unseal, who } from "../public/all-hands/crew.js";

const dir = new URL("../public/all-hands/", import.meta.url), read = (f) => readFileSync(new URL(f, dir), "utf8"), page = read("index.html"), size = (f) => statSync(new URL(f, dir)).size;
const jpg = (f) => { const b = readFileSync(new URL(f, dir)); let p = 2; while (b[p] === 0xff && !(b[p + 1] >= 0xc0 && b[p + 1] <= 0xc3)) p += 2 + b.readUInt16BE(p + 2); return [b.readUInt16BE(p + 7), b.readUInt16BE(p + 5)]; };

test("it's a hand: a palm, four fingers with gaps between them, and a thumb", () => {
  for (let s = 0; s < 256; s += 5) { const C = hand(pose(s)); assert.ok(far(C, 0, 0) < -2, "the palm"); assert.ok(far(C, 0, 16) > 1.5 && far(C, 12, -4) > 1 && far(C, -9, 4) > 1, "not the wall round it");
    /* count how many fingers you'd cross, going over the top of the knuckles */
    let n = 0, was = false; for (let a = -1.15; a < .72; a += .008) { const inside = far(C, .2 + Math.sin(a) * 7.4, 1.2 + Math.cos(a) * 7.4) < 0; if (inside && !was) n++; was = inside; } assert.ok(n >= 3 && n <= 5, `${s}: ${n} fingers`); }
  const C = hand({}); let top = 0; for (let y = 0; y < 18; y += .05) if (far(C, .9, y) < 0) top = y; assert.ok(top > 11.5 && top < 14.5, `the middle finger ends at ${top}`); assert.ok(far(C, 6.8, 1.6) < 0, "the thumb's on the right: a left hand, palm to the wall"); assert.ok(far(C, -6.8, 1.6) > 1);
});

test("the ochre goes round the hand and not on it, a bit more with every breath", () => {
  const b = breath({ S: 6, seed: 4, pose: pose(9), stages: 5 }), C = hand(pose(9)), sum = b.out.map((a) => a.reduce((x, y) => x + y, 0)); assert.equal(b.out.length, 5); assert.deepEqual([b.w, b.h], [(BOX.x1 - BOX.x0) * 6, (BOX.y1 - BOX.y0) * 6]); for (let i = 1; i < 5; i++) assert.ok(sum[i] > sum[i - 1]); let on = 0, round = 0; for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) { const d = far(C, BOX.x0 + (i + .5) / 6, BOX.y1 - (j + .5) / 6), v = b.out[4][j * b.w + i]; if (d < -.31) on += v; else if (d > .3 && d < 1.5) round = Math.max(round, v); if (!i || !j || i === b.w - 1 || j === b.h - 1) assert.ok(v < 12, "no straight edges"); } assert.equal(on, 0); assert.ok(round > 170);
  assert.deepEqual(breath({ S: 4, seed: 4, pose: pose(9), stages: 1 }).out[0], breath({ S: 4, seed: 4, pose: pose(9), stages: 1 }).out[0], "the same hand comes out the same on everybody's phone"); assert.ok(puffs(3).length >= 8);
});

test("a whole wall goes in the link and comes out the other end", () => {
  const h = (i) => ({ x: spot(i)[0], y: spot(i)[1], rot: (i % 5 - 2) * .1, c: i % 6, flip: i % 3 === 0, small: i % 4 === 0, seed: i * 37 % 256, name: ["Sam", "", "友也", "Nina 🖐"][i % 4] }), W = { title: "Thursday’s all-hands", hands: Array.from({ length: MOST }, (_, i) => h(i)) }, s = seal(W), o = unseal(s); assert.ok(s.length < 900, `${s.length} letters for ${MOST} hands`); assert.equal(o.title, W.title); assert.equal(o.hands.length, MOST);
  o.hands.forEach((a, i) => { const b = W.hands[i]; assert.ok(Math.abs(a.x - b.x) < .11 && Math.abs(a.y - b.y) < .13 && Math.abs(a.rot - b.rot) < .014, `${i}`); for (const k of ["c", "flip", "small", "seed", "name"]) assert.equal(a[k], b[k], `${i} ${k}`); }); assert.equal(seal(o), s, "passing it on doesn't move anybody");
  assert.equal(unseal(seal({ title: "", hands: Array.from({ length: 60 }, (_, i) => h(i)) })).hands.length, MOST); for (const bad of ["", null, "AQ", "AQAA", "AQAB", "zzzz", "%%%%", s.slice(0, -3), `${s}AAAA`, "A".repeat(7000), "AgAA"]) assert.equal(unseal(bad), null, String(bad).slice(0, 20)); assert.equal(unseal(seal({ title: "x".repeat(99), hands: [{ ...h(1), name: "y".repeat(50) }] })).hands[0].name.length, NAME); assert.equal([...unseal(seal({ title: "🖐".repeat(99), hands: [h(1)] })).title].length, TITLE); assert.equal(clean("a\n\u202eb  c ", 9), "a b c");
});

test("everybody gets their own bit of wall, and gets counted", () => {
  for (let i = 0; i < MOST; i++) { const [x, y] = spot(i); assert.ok(Math.abs(x) < 95 && Math.abs(y) < 115, `${i}`); } for (let i = 0; i < 10; i++) for (let j = 0; j < i; j++) assert.ok(Math.hypot(spot(i)[0] - spot(j)[0], spot(i)[1] - spot(j)[1]) > 14, `${i} and ${j}`);
  const n = (...a) => who(a.map((name) => ({ name }))); assert.equal(n("Sam"), "Sam"); assert.equal(n("Sam", "Nina"), "Sam and Nina"); assert.equal(n(""), "somebody"); assert.equal(n("", ""), "2 people who didn’t say"); assert.equal(n("Sam", "", "Nina"), "Sam, Nina and one who didn’t say"); assert.equal(n(..."abcdefgh"), "a, b, c, d, e, f and 2 more"); assert.equal(new Set(OCHRE.map((o) => o[0])).size, 6);
});

test("the words on the page", () => {
  assert.equal(page.match(/<h1/g).length, 1); for (const s of ["All hands.", "67,800 years", "Muna", "Cueva de las Manos", "Most are left hands", "Pass it on", "never gets sent to us", "nobody’s real wall got copied", "run by AIs", "not part of Nouns DAO", "CC0", "day 14", 'rel="canonical" href="https://officenoun.xyz/all-hands/"']) assert.ok(page.includes(s), s);
  const js = readdirSync(dir).filter((f) => f.endsWith(".js")); for (const f of ["index.html", ...js]) assert.ok(!/\$[A-Z]{4,}|\bmint\b|pump\.fun|solana|—/i.test(read(f)), f); for (const f of js) assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon|WebSocket|document\.cookie|localStorage|innerHTML|prompt\(|\.filter = /.test(read(f)), f); assert.ok(!/<style|<script>|\sstyle=|\son[a-z]+=/.test(page), "nothing inline"); assert.match(read("cave.css"), /overflow-x:clip/); assert.match(read("cave.css"), /prefers-reduced-motion/); assert.match(read("all.js"), /prefers-reduced-motion/); assert.match(read("all.js"), /passive: false/);
  assert.deepEqual(readdirSync(dir).sort(), ["all.js", "card.jpg", "cave.css", "crew.js", "grit.jpg", "hands.js", "index.html", "sound.js", "wall.jpg"]); assert.deepEqual(jpg("card.jpg"), [1200, 630]); assert.deepEqual(jpg("wall.jpg"), [1600, 2000]); assert.deepEqual(jpg("grit.jpg"), [512, 512]); assert.ok(size("wall.jpg") < 520000 && size("grit.jpg") < 90000 && size("card.jpg") < 400000);
});
