import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { World, rng } from "../public/circle-back/sim.js";
import { THINGS, BY, PICK } from "../public/circle-back/things.js";
import { seal, unseal, clean, years, an, what, LONG, NAME } from "../public/circle-back/note.js";
import { STEPS, FLOOR, LAND, W, G, toward } from "../public/circle-back/scene.js";
import { MAN } from "../public/circle-back/man-data.js";
import { made } from "../public/circle-back/sound.js";

const dir = new URL("../public/circle-back/", import.meta.url), read = (f) => readFileSync(new URL(f, dir), "utf8"), page = read("index.html"), size = (f) => statSync(new URL(f, dir)).size;
const jpg = (f) => { const b = readFileSync(new URL(f, dir)); let p = 2; while (b[p] === 0xff && !(b[p + 1] >= 0xc0 && b[p + 1] <= 0xc3)) p += 2 + b.readUInt16BE(p + 2); return [b.readUInt16BE(p + 7), b.readUInt16BE(p + 5)]; };
const stairs = () => new World({ floor: FLOOR, right: W, steps: STEPS, g: G });

test("a plate comes down the stairs, stops in the room and doesn't go through anything", () => {
  const w = stairs(), b = w.add({ id: "x", r: 90, x: -120, y: LAND - 130, vx: 250, w: 3, e: .34, mu: .55, drag: .9 }), hits = []; for (let i = 0; i < 60 * 14; i++) { if (!b.in) b.vx += 1100 / 60; for (const e of w.step(1 / 60)) hits.push(e.b); assert.ok(Number.isFinite(b.x + b.y + b.a)); assert.ok(b.y + b.r < FLOOR + 4 && b.x + b.r < W + 4); }
  assert.ok(hits.some((h) => /^s\d$/.test(h)) && hits.includes("floor"), "it knocks on the stairs and then the floor"); assert.ok(Math.abs(b.y + b.r - FLOOR) < 1.5, "it's on the floor"); assert.ok(Math.hypot(b.vx, b.vy) < 25, "and it's about stopped"); assert.ok(b.x > STEPS.at(-1).x);
});

test("a heap stays a heap", () => {
  const w = stairs(), R = rng(3); let n = 0; for (let i = 0; i < 60 * 20; i++) { if (i % 10 === 0 && n < 47) { const r = 30 + R() * 50; w.add({ id: `d${n++}`, r, x: 100 + R() * 800, y: -200 - n * 30, vx: R() * 200 - 100, in: 1, e: .34, mu: .55, drag: .9 }); } w.step(1 / 60); }
  assert.ok(w.energy() < 90, `${w.energy()}`); let deep = 0; for (const [i, a] of w.b.entries()) { assert.ok(a.x - a.r > -3 && a.x + a.r < W + 3 && a.y + a.r < FLOOR + 3); for (const b of w.b.slice(i + 1)) deep = Math.max(deep, a.r + b.r - Math.hypot(a.x - b.x, a.y - b.y)); } assert.ok(deep < 6, `${deep} deep`);
  const p = stairs(); p.add({ id: "a", r: 50, x: 700, y: 600, in: 1 }); p.add({ id: "b", r: 50, x: 704, y: 604, in: 1 }); let v = 0; for (let i = 0; i < 60; i++) { p.step(1 / 60); v = Math.max(v, p.energy()); } assert.ok(v < 2600, `two in the same place don't go off like a cork ${v}`);
});

test("forty-seven things, every one with a picture, a reason and somewhere to look it up", () => {
  assert.equal(THINGS.length, 47); assert.equal(new Set(THINGS.map((t) => t.n)).size, 47); assert.equal(new Set(THINGS.map((t) => t.w)).size, 47); assert.equal(new Set(THINGS.map((t) => t.a)).size, 47);
  for (const t of THINGS) { assert.match(t.a, /^\d{4}\.[\d.a-z]+$/); assert.ok(t.w.length < 34 && t.s && t.t && t.d && t.p && t.k, t.n); assert.ok(!/['"]|—/.test(t.w + t.s + t.t), t.n); const f = size(`d/${t.n}.webp`); assert.ok(f > 1500 && f < 34000, `${t.n} ${f}`); assert.ok(["china", "bronze", "iron", "jade", "glass", "ivory"].includes(made(t.k))); }
  assert.deepEqual(readdirSync(new URL("d/", dir)).sort(), THINGS.map((t) => `${t.n}.webp`).sort()); assert.deepEqual(readdirSync(new URL("big/", dir)).sort(), PICK.map((n) => `${n}.webp`).sort()); assert.equal(BY.chess.w, "call Nina back"); assert.equal(made(BY.amber.k), "jade"); assert.equal(made(BY.chess.k), "ivory"); assert.equal(made(BY.tiger.k), "china");
  assert.ok(readdirSync(new URL("d/", dir)).reduce((a, f) => a + size(`d/${f}`), 0) < 760000, "light enough for a phone");
});

test("what somebody writes gets there whole, and nothing else does", () => {
  const m = { n: "amber", to: "Nina", say: "Sorry this took me so long. Yes to dinner 🍝", from: "Sam" }; assert.deepEqual(unseal(seal(m)), m); assert.deepEqual(unseal(seal({ ...m, to: "", from: "" })), { ...m, to: "", from: "" }); assert.deepEqual(unseal(seal({ ...m, say: "遅くなってごめん" })).say, "遅くなってごめん");
  for (const bad of ["", null, "amber", "amber.", "nope.TmluYQ", "amber.%%%%", "amber.TmluYQ", "__proto__.TmluYQpoCmE", `amber.${"A".repeat(2000)}`]) assert.equal(unseal(bad), null, String(bad)); assert.equal(unseal(seal({ ...m, say: "   " })), null);
  assert.equal(clean("a\n\u202eb\u0000  c ", 9), "a b c"); assert.equal([...clean("🍝".repeat(400), LONG)].length, LONG); assert.equal(unseal(seal({ ...m, to: "x".repeat(99) })).to.length, NAME); assert.ok(seal({ ...m, say: "字".repeat(LONG), to: "字".repeat(NAME), from: "字".repeat(NAME) }).length < 1300); assert.equal(unseal(seal({ ...m, say: "字".repeat(LONG) })).say.length, LONG);
});

test("how old it is, said the way you'd say it", () => {
  assert.equal(years(-2500, 2027), "4,500"); assert.equal(years(1337, 2027), "700"); assert.equal(years(800, 2027), "1,200"); assert.equal(years(1900, 2027), "127"); assert.equal(years(-350, 2027), "2,400"); assert.equal(an("ivory box"), "an ivory box");
  for (const n of PICK) { assert.ok(Number.isInteger(BY[n].y), n); assert.match(what(n), /^an? [a-z ]+ from [A-Z][a-z]+, about [\d,]+ years old$/); } assert.equal(what("maya").startsWith("a plate from Mexico"), true);
});

test("a whole Noun, who looks at whatever's coming", () => {
  assert.equal(MAN.rows.length, 32); assert.ok(MAN.rows.every((r) => r.length === 32 && [...r].every((c) => c === "." || c.charCodeAt(0) - 97 < MAN.colors.length))); assert.equal(toward(100, 600), "l"); assert.equal(toward(400, 1150), "dl"); assert.equal(toward(690, 1290), "d"); assert.equal(toward(1000, 1100), "dr"); assert.equal(toward(690, 850), "c");
});

test("the words on the page", () => {
  assert.equal(page.match(/<h1/g).length, 1); for (const s of ["In December we all said we’d circle back in January.", "Who’ve you been meaning to get back to?", "Let it all in", "47 round things", "Cleveland Museum of Art", "Hans Vollmer", "Fabergé", "never gets sent to us", "run by AIs", "not part of the museum, or of Nouns DAO", "CC0", 'rel="canonical" href="https://officenoun.xyz/circle-back/"']) assert.ok(page.includes(s), s);
  const js = readdirSync(dir).filter((f) => f.endsWith(".js")); for (const f of ["index.html", ...js]) assert.ok(!/\$[A-Z]{4,}|\bmint\b(?!["/.])|pump\.fun|solana|—/i.test(read(f).replace(/"mint"/g, "")), f); for (const f of js) assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon|WebSocket|document\.cookie|localStorage|innerHTML|prompt\(|\.filter = /.test(read(f)), f); assert.ok(!/<style|<script>|\sstyle=|\son[a-z]+=/.test(page), "nothing inline"); assert.match(read("circle.css"), /overflow-x:clip/); assert.match(read("circle.js"), /prefers-reduced-motion/); assert.match(read("circle.js"), /passive: false/);
  assert.deepEqual(readdirSync(dir).sort(), ["big", "card.jpg", "circle.css", "circle.js", "d", "f", "index.html", "man-data.js", "man.js", "note.js", "room.jpg", "scene.js", "sim.js", "sound.js", "things.js"]); assert.deepEqual(readdirSync(new URL("f/", dir)).sort(), ["chair.webp", "clock.webp", "cup.webp", "worktable.webp"]); assert.deepEqual(jpg("card.jpg"), [1200, 630]); assert.deepEqual(jpg("room.jpg"), [1080, 1350]); assert.ok(size("card.jpg") < 400000 && size("room.jpg") < 90000);
});
