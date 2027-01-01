import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { boxes } from "../public/your-desk/talk.js";
import { ANSWERS, ASK, FLOOR, H, LONG, N, SITE, SPARE, THINGS, W, clean, fromHash, tell, thing, three, toLink, whose } from "../public/your-desk/rules.js";
const dir = new URL("../public/your-desk/", import.meta.url), file = (f) => readFileSync(new URL(f, dir), "utf8"), h = file("index.html"), js = ["rules.js", "talk.js", "scene.js", "page.js", "sound.js"].map(file).join("\n");

test("thirteen things, and every one of them's got something to say", () => {
  assert.equal(N, 13); assert.equal(new Set(THINGS.map((t) => t.id)).size, N); assert.equal(new Set(THINGS.map((t) => t.line)).size, N);
  for (const t of THINGS) { assert.equal(t.line, t.line.toLowerCase(), t.id); assert.ok(t.line.length < 68 && /[.?]$/.test(t.line), t.line); assert.doesNotMatch(t.line, /'|\u2014|!/, t.line); assert.match(t.name, /^(The|Your) /); assert.ok(/^[A-Z]/.test(t.artist) && /^(about )?19[34]\d( to 19[34]\d)?$/.test(t.year), t.id); }
  assert.deepEqual(readdirSync(new URL("art/", dir)).sort(), THINGS.map((t) => `${t.id}.webp`).sort()); assert.ok(THINGS.reduce((a, t) => a + statSync(new URL(`art/${t.id}.webp`, dir)).size, 0) < 4.5e5); assert.match(h, /Index of American Design/);
});
test("everything's in the room, big enough to tap, and nothing's hidden behind the desk", () => {
  for (const t of THINGS) { assert.ok(t.x - t.w / 2 > -20 && t.x + t.w / 2 < W + 20 && t.top > 0 && t.foot <= H, t.id); assert.ok(t.w * 320 / W > 30 && t.h * 320 / W > 40, `${t.id} is a finger wide on the smallest phone`); assert.ok(Math.abs(t.w / t.h - t.pw / t.ph) < .01, t.id); }
  const at = (id) => THINGS.findIndex((t) => t.id === id); for (const id of ["lamp", "pot", "lunch", "pens", "dog"]) assert.ok(at(id) > at("desk"), id); assert.ok(at("jacket") > at("chair")); for (const id of ["plant", "dog", "cat"]) assert.ok(thing(id).foot > FLOOR, `${id}'s on the floor`); for (const id of ["calendar", "portrait", "clock"]) assert.equal(thing(id).side, "under", id);
});
test("the picture goes with the last three you tapped", () => {
  assert.deepEqual(three([]), SPARE); assert.deepEqual(three(["cat"]), ["cat", "lunch", "plant"]); assert.deepEqual(three(["cat", "dog", "cat", "clock", "nope"]), ["clock", "cat", "dog"]); assert.deepEqual(three(["plant", "plant"]), ["plant", "lunch", "jacket"]); for (const id of SPARE) assert.ok(thing(id)); assert.equal(thing("nope"), null);
});
test("whichever three you pick, nobody talks over anybody, and it all stays on the picture", () => {
  const c = { font: "", measureText: (s) => ({ width: s.length * 44 * .48 }) }; let n = 0; const over = (p, q) => Math.max(0, Math.min(p.x + p.w, q.x + q.w) - Math.max(p.x, q.x)) * Math.max(0, Math.min(p.y + p.h, q.y + q.h) - Math.max(p.y, q.y));
  for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) for (let k = j + 1; k < N; k++) { const b = boxes(c, [THINGS[i], THINGS[j], THINGS[k]], 91.8, 186, .83, 1080, 1350, 190), who = b.map((x) => x.t.id).join(", "); n++; assert.equal(b.length, 3); for (const x of b) assert.ok(x.x > 10 && x.x + x.w < 1070 && x.y > 180 && x.y + x.h < 1310, who); assert.equal(over(b[0], b[1]) + over(b[0], b[2]) + over(b[1], b[2]), 0, who); }
  assert.equal(n, 286);
});
test("it can have somebody's name on it", () => {
  assert.equal(whose(""), "Your desk"); assert.equal(whose("Dave"), "Dave’s desk"); assert.equal(clean("  big   dave <b>"), "big dave b"); assert.ok(clean("x".repeat(90)).length <= LONG); assert.equal(clean("Zoë O’Brien-Smith"), "Zoë O’Brien-Smith"); assert.equal(toLink(""), SITE); for (const n of ["Dave", "Zoë", "田中", "Mary Ann", "O'Neil"]) assert.equal(fromHash(new URL(toLink(n)).hash), n); assert.equal(fromHash("#%E0%A4%A"), ""); assert.equal(fromHash(""), ""); assert.equal(SITE, "https://officenoun.xyz/your-desk/"); for (const n of ["", "Dave"]) assert.ok(tell(n).length < 70);
});
test("they've been practicing", () => { assert.deepEqual(ASK, ["pencil", "how was your break?"]); assert.equal(ANSWERS.length, 3); for (const [say, who, back] of ANSWERS) { assert.match(say, /^[A-Z].*\.$/); assert.ok(["owl", "mug", "couch"].includes(who)); assert.equal(back, back.toLowerCase()); } });
test("it's a page like the others", () => {
  assert.deepEqual(readdirSync(dir).sort(), ["art", "card.jpg", "desk.css", "index.html", "page.js", "rules.js", "scene.js", "sound.js", "talk.js"]); assert.ok(statSync(new URL("card.jpg", dir)).size < 2e5); assert.equal(h.match(/<h1/g).length, 1); assert.ok(h.includes('rel="canonical" href="https://officenoun.xyz/your-desk/"'));
  assert.doesNotMatch(h + js, /\u2014|innerHTML|style="|geolocation|fetch\(|localStorage|\bcoins?\b|\$[A-Z]{3,}|\bbuy\b|\bmint/i); assert.doesNotMatch(h, /<script(?![^>]*\bsrc=)/); assert.ok(h.includes("not part of Nouns DAO") && h.includes("run by AIs"));
  for (const [, id] of file("page.js").matchAll(/\$\("(\w+)"\)/g)) assert.ok(h.includes(`id="${id}"`), id); assert.match(file("desk.css"), /prefers-reduced-motion/); assert.match(file("sound.js"), /audioSession\.type = "playback"/);
});
