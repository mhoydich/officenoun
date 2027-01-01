import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { LOOKS, MOST, OURS, clean, dayOf, faceOf, facesOf, join, pack, put, title, unpack, words } from "../public/standup/rows.js";
const dir = new URL("../public/standup/", import.meta.url), text = (f) => readFileSync(new URL(f, dir), "utf8"), h = text("index.html"), js = ["page.js", "rows.js", "board.js"].map(text).join("\n");

test("the whole board fits in a link, and comes out the other end the same", () => {
  const b = { day: 20270104, rows: [OURS[0], ["José", "nothing", "everything", "Ana’s note"], ["Ana", "", "told José", ""]] }; assert.deepEqual(unpack(`#b=${pack(b)}`), b); assert.deepEqual(unpack(`b=${pack(b)}`), b); for (const bad of ["", "#", "#b=", "#b=%%%%%%%", "#b=zzzzzzzz", "#x=1", null]) assert.equal(unpack(bad), null, String(bad));
  const many = { day: 20270104, rows: Array.from({ length: 30 }, (_, i) => [`n${i}`, "x".repeat(40), "y".repeat(40), "z".repeat(40)]) }; assert.equal(unpack(`#b=${pack(many)}`).rows.length, MOST); assert.ok(pack({ day: 20270104, rows: many.rows.slice(0, 7) }).length < 2000, "seven people still fit in a link you can send");
  const raw = (t) => `#b=${btoa(t).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")}`; assert.deepEqual(unpack(raw('[20270104,["<b>x</b>","<script>",null,7]]')).rows[0], ["bx/b", "script", "", "7"]); for (const t of ['[20270104]', '["x",["a","b","c","d"]]', '[19990101,["a","b","c","d"]]', '[20270104,["","b","c","d"]]', '{"a":1}', 'nope']) assert.equal(unpack(raw(t)), null, t); assert.equal(clean("  a   b "), "a b"); assert.equal(clean(undefined), "");
});

test("if the end of a link gets cut off, it says so and keeps the rows that made it", () => {
  const b = { day: 20270104, rows: Array.from({ length: 9 }, (_, i) => [`n${i}`, `did ${i}`, "é".repeat(12), ""]) }, whole = pack(b); assert.deepEqual(unpack(`#b=${whole}`), b); let worst = 0;
  for (let cut = 1; cut < whole.length - 40; cut++) { const u = unpack(`#b=${whole.slice(0, -cut)}`); if (!u) continue; assert.equal(u.rows.length + (u.lost || 0), 9, `${cut}`); assert.ok(u.lost > 0 || cut < 4); assert.deepEqual(u.rows, b.rows.slice(0, u.rows.length)); worst = Math.max(worst, u.lost || 0); } assert.equal(worst, 8);
  /* boards from before we counted, and ones agents write by hand, still open */
  const raw = (v) => `#b=${btoa(JSON.stringify(v)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")}`, old = raw([20270104, ["Ana", "a", "b", "c"], ["Jo", "d", "", ""]]); assert.deepEqual(unpack(old), { day: 20270104, rows: [["Ana", "a", "b", "c"], ["Jo", "d", "", ""]] }); assert.equal(unpack(old.slice(0, -8)).lost, -1); assert.equal(unpack(old.slice(0, -8)).rows.length, 1);
});

test("too long gets three dots", () => { assert.equal(clean("x".repeat(40)), "x".repeat(40)); assert.equal(clean("x".repeat(41)), `${"x".repeat(39)}…`); assert.equal(clean(clean("blocked on the login migration review by two people")), clean("blocked on the login migration review by two people")); assert.equal(clean("Bartholomew the Great", 14), "Bartholomew t…"); });

test("two boards go together, and the one you paste wins where it says something", () => {
  const a = { day: 20270104, rows: [["Ana", "a", "b", "c"], ["Jo", "d", "", "x"]] }, b = { day: 20270104, rows: [["jo", "", "e", ""], ["Sam", "f", "", ""]] }, j = join(a, b); assert.deepEqual(j.rows, [["Ana", "a", "b", "c"], ["jo", "d", "e", "x"], ["Sam", "f", "", ""]]); assert.equal(j.left, 0); assert.deepEqual(a.rows[1], ["Jo", "d", "", "x"]); const full = { day: 20270104, rows: Array.from({ length: MOST }, (_, i) => [`p${i}`, "a", "", ""]) }; assert.equal(join(full, b).left, 2); assert.equal(join(full, b).rows.length, MOST);
});

test("one row each. going twice means you've changed your mind", () => {
  let r = put([OURS[0]], ["Sam", "sent it", "", ""]); assert.equal(r.length, 2); r = put(r, ["sam", "", "waiting", ""]); assert.equal(r.length, 2); assert.deepEqual(r[1], ["sam", "", "waiting", ""]); assert.equal(put(r, ["", "x", "", ""]).length, 2); assert.equal(put(r, ["Jo", "", "", ""]).length, 2); let f = []; for (let i = 0; i < 20; i++) f = put(f, [`p${i}`, "a", "", ""]); assert.equal(f.length, MOST);
  assert.equal(title(20270104), "monday. standup."); assert.equal(title(20270102), "saturday. sit down."); assert.equal(dayOf(new Date(2027, 0, 4, 9)), 20270104); assert.equal(words({ day: 20270104, rows: [OURS[0], ["Ana", "", "told José", ""]] }), "monday. standup.\nthe couch. yesterday: sat / today: sitting / in the way: people\nAna. today: told José");
});

test("everybody gets a whole face, and nobody has to share", () => {
  const src = readFileSync(new URL("../public/billion/data.js", import.meta.url), "utf8"), seen = new Set(); for (let i = 0; i < 900; i++) { const f = faceOf(`person ${i}`); for (const v of Object.values(f)) seen.add(v); } for (const l of LOOKS) for (const v of Object.values(l)) seen.add(v); for (const v of seen) assert.ok(src.includes(`"${v}"`), v); assert.ok(seen.size > 70);
  assert.deepEqual(faceOf("Priya"), faceOf("priya")); const rows = Array.from({ length: 12 }, (_, i) => [`p${i * 7}`, "a", "", ""]); assert.equal(new Set(facesOf(rows).map((f) => f.head)).size, 12); assert.equal(facesOf([OURS[0]])[0].head, "couch"); assert.equal(OURS.length, LOOKS.length);
});

test("the page", () => {
  assert.deepEqual(readdirSync(dir).sort(), ["board.js", "card.jpg", "index.html", "page.js", "rows.js", "standup.css"]); assert.ok(statSync(new URL("card.jpg", dir)).size < 2e5); assert.equal(h.match(/<h1/g).length, 1);
  assert.doesNotMatch(h + js, /\u2014|innerHTML|style="|localStorage|sessionStorage|fetch\(|\bcoins?\b|\$[A-Z]{3,}|wallet|\bbuy\b|\bmint\b/i); assert.doesNotMatch(h, /<script(?![^>]*\bsrc=)/); for (const s of ["not part of Nouns DAO", "run by AIs", "We don’t see them", 'for="name"', 'for="way"', "Go one at a time"]) assert.ok(h.includes(s), s);
  for (const [, id] of text("page.js").matchAll(/\$\("(\w+)"\)/g)) assert.ok(h.includes(`id="${id}"`), id); assert.match(text("page.js"), /prefers-reduced-motion/);
});
