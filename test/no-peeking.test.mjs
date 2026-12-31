import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { Cloth, Solid } from "../public/no-peeking/cloth.js";
import { ORDER, Parts, mark, solidShape } from "../public/no-peeking/noun.js";
import { clean, read, write } from "../public/no-peeking/link.js";

const at = (p) => new URL("../public/no-peeking/" + p, import.meta.url), file = (p) => readFileSync(at(p), "utf8");
const parts = new Parts(JSON.parse(readFileSync(new URL("../public/bots/build/traits.json", import.meta.url), "utf8")));
const doris = { body: "office-manila-folder", accessory: "office-sticky-notes", head: "ufo", glasses: "hip-rose" };

test("every part has its own four letters, so a link still works when parts are added", () => {
  for (const k of ORDER) assert.equal(new Set(parts.list[k].map(mark)).size, parts.list[k].length, k);
});

test("the whole game travels in the link, one person at a time", () => {
  const picks = {}, who = ["Sam", "Ana ~ B", "Zoë 🐈", ""];
  ORDER.forEach((k, i) => { picks[k] = doris[k]; const g = { picks, who: who.slice(0, i + 1), title: "" }, t = write(g); assert.ok(t.length < 200, t); assert.deepEqual(read("#" + t, parts), { picks: { ...picks }, who: who.slice(0, i + 1), title: "" }); });
  const done = write({ picks: doris, who, title: "Doris from Upstairs" }); assert.equal(read(done, parts).title, "Doris from Upstairs"); assert.match(done, /^[\w.~%()!'*-]+$/);
});

test("a cut-off or made-up link is said to be one", () => {
  for (const bad of ["", "#", "#1", "#1.zzzz~Sam", "#2.aaaa", "#1..", "x".repeat(900), "#1.a.b.c.d.e"]) assert.equal(read(bad, parts), null, bad);
  assert.equal(read("#1." + mark("ufo"), parts), null, "a head can't be a body");
  const odd = read(write({ picks: { body: "red" }, who: ["x"], title: "" }).replace("~x", "~%E0%A4%A"), parts); assert.deepEqual(odd.who, [""]);
  assert.equal(clean("a\u202eb\n<b>\u200b c   " + "d".repeat(40), 9), "abb c ddd"); assert.equal(Array.from(clean("🐈".repeat(30), 14)).length, 14);
});

test("a part is always tried on by somebody whole", () => {
  for (const k of ORDER) { const { from } = parts.grid({ [k]: parts.list[k][0] }, true), n = (i) => from.flat().filter((x) => x === i).length; assert.ok(n(0) + n(1) > 60 && n(2) > 100, `${k} is shown on a body and a head`); }
  const s = solidShape(parts, doris); assert.equal(s.pos.length, s.nor.length); assert.equal(s.pos.length, s.col.length); assert.ok(s.pos.length > 9000 && s.pos.every(Number.isFinite));
});

test("the towel lands on them, covers them, and doesn't go through the desk", () => {
  for (const head of ["ufo", "shark", "house", "banana"]) {
    const S = new Solid(parts.depths({ ...doris, head })), c = new Cloth(); c.solid = S; c.slip = 0.3; c.hang(50); for (let i = 0; i < 300; i += 1) c.step(1 / 60, 8);
    assert.ok(c.covering(S) > 0.9, head); let low = 9, high = 0; for (let i = 0; i < c.count; i += 1) { low = Math.min(low, c.p[i * 3 + 1]); high = Math.max(high, c.p[i * 3 + 1]); }
    assert.ok(low > 0.3 || low < -1, `${head} ${low}`); assert.ok(high > S.top - 4 && high < S.top + 3, `${head} ${high} ${S.top}`); assert.ok(c.p.every(Number.isFinite));
  }
});

test("lifting the middle and dropping it covers them again, and a good pull takes it off", () => {
  const S = new Solid(parts.depths(doris)), c = new Cloth(); c.solid = S; c.slip = 0.3; c.hang(50); for (let i = 0; i < 220; i += 1) c.step(1 / 60, 8);
  c.grab(0, S.top + 1, 0, 9); for (let i = 0; i < 40; i += 1) { c.drag(0, S.top + 1 + Math.min(13, i * 0.5), 0); c.step(1 / 60, 8); } c.drop(); for (let i = 0; i < 120; i += 1) c.step(1 / 60, 8); assert.ok(c.covering(S) > 0.9);
  c.slip = 0.02; assert.ok(c.grab(4, S.top + 1, 2, 15)); for (let i = 0; i < 60; i += 1) { const k = i / 48; c.drag(4 + k * 130, S.top + 1 + Math.sin(Math.min(1, k) * 2.7) * 44, 2 + k * 14); c.step(1 / 60, 8); } c.drop(); for (let i = 0; i < 40; i += 1) c.step(1 / 60, 8); assert.ok(c.covering(S) < 0.16, String(c.covering(S)));
});

test("nothing's kept and nothing's sent, which is what the page says", () => {
  const js = ["game.js", "scene.js", "flat.js", "cloth.js", "noun.js", "link.js", "sound.js"].map(file).join("\n"), html = file("index.html");
  assert.ok(!/localStorage|sessionStorage|sendBeacon|XMLHttpRequest|WebSocket|innerHTML|document\.cookie/.test(js)); assert.deepEqual([...js.matchAll(/fetch\(([^)]*)\)/g)].map((m) => m[1]), ["'/bots/build/traits.json'"]);
  assert.match(html, /Nothing’s saved here/); assert.ok(!/\$[A-Z]{3,}|coin|pump/i.test(html + js)); assert.ok(existsSync(at("og.jpg"))); assert.match(html, /<link rel="canonical" href="https:\/\/officenoun\.xyz\/no-peeking\/">/);
  assert.ok(existsSync(new URL("../public/hum/vendor/three.module.min.js", import.meta.url)), "the 3D library is the hum page's copy");
});

test("on december 31 it can wait for midnight, and only then", () => {
  const js = file("game.js"), line = js.match(/midnight = \((d = now\(\))\) => (\(.*? : 0\));/); assert.ok(line);
  const left = new Function("d", "return " + line[2]);
  assert.equal(left(new Date(2026, 11, 30, 23, 59)), 0); assert.equal(left(new Date(2027, 0, 1, 0, 0, 1)), 0); assert.equal(left(new Date(2026, 11, 31, 23, 59, 50)), 10000); assert.equal(left(new Date(2026, 11, 31, 0, 0, 0)), 864e5);
});
