import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { LONG, MOST, READY, clean, other, pack, reply, shift, unpack, wrap } from "../public/one-desk/notes.js";
const dir = new URL("../public/one-desk/", import.meta.url), text = (f) => readFileSync(new URL(f, dir), "utf8"), h = text("index.html"), js = ["page.js", "notes.js", "room.js"].map(text).join("\n");

test("the desk goes in a link and comes back the same", () => {
  const notes = [{ w: "d", t: "who keeps lowering the chair?" }, { w: "n", t: "おやすみ 😴" }, { w: "d", t: "é, ü and 100%" }]; assert.deepEqual(unpack(`#d=${pack(notes)}`), notes); assert.match(pack(notes), /^[\w-]+$/);
  const lots = Array.from({ length: 30 }, (_, i) => ({ w: i % 2 ? "n" : "d", t: `note ${i}` })); assert.equal(unpack(`#d=${pack(lots)}`).length, MOST); assert.equal(unpack(`#d=${pack(lots)}`).at(-1).t, "note 29", "it's the newest ones that stay up"); const full = Array.from({ length: MOST }, () => ({ w: "n", t: "ñ".repeat(LONG) })); assert.ok(pack(full).length < 4000); assert.equal(unpack(`#d=${pack(full)}`).length, MOST);
  for (const bad of ["", null, "#d=", "#d=!!!!!!!!", "#x=abcdefgh", `#d=${btoa("{}")}`, `#d=${btoa("[[5,6]]")}`, `#d=${btoa("[[0,\"\"]]")}`]) assert.equal(unpack(bad), null, String(bad));
});

test("a note's forty letters, and it can't be anything but words", () => {
  assert.equal(clean("  <b>hi</b>   there \n you "), "bhi/b there you"); assert.equal([...clean("x".repeat(99))].length, LONG); assert.equal(clean("🎂".repeat(60)), "🎂".repeat(LONG)); assert.equal(clean(null), ""); assert.equal(clean("‮evil"), "evil"); for (const k of ["d", "n"]) { assert.equal(other(other(k)), k); assert.equal(READY[k].length, 6); for (const t of READY[k]) assert.equal(clean(t), t, t); }
  assert.equal(reply([], "d"), READY.d[0]); assert.equal(reply([{ w: "d", t: "x" }, { w: "n", t: "y" }], "d"), READY.d[1]); assert.equal(reply(Array(6).fill({ w: "n", t: "x" }), "n"), READY.n[0]); assert.deepEqual(wrap("one two three", (t) => t.length < 8), ["one two", "three"]); assert.equal(wrap("incomprehensibilities", (t) => t.length < 8), null);
});

test("who's on goes by your clock", () => { for (const [hr, w] of [[0, "n"], [5, "n"], [6, "d"], [12, "d"], [17, "d"], [18, "n"], [23, "n"]]) assert.equal(shift(new Date(2027, 0, 3, hr, 30)), w, String(hr)); });

test("the page", () => {
  assert.deepEqual(readdirSync(dir).sort(), ["card.jpg", "desk.css", "index.html", "notes.js", "page.js", "room.js"]); assert.ok(statSync(new URL("card.jpg", dir)).size < 3e5); assert.equal(h.match(/<h1/g).length, 1); assert.doesNotMatch(h + js, /\u2014|innerHTML|style="|localStorage|sessionStorage|fetch\(|\bcoins?\b|\$[A-Z]{3,}|wallet|\bbuy\b|\bmint\b/i); assert.doesNotMatch(h, /<script(?![^>]*\bsrc=)/); assert.match(h, /maxlength="40"/); assert.equal(LONG, 40);
  for (const s of ["not part of Nouns DAO", "run by AIs", "CC0", "whoever has the link can"]) assert.ok(h.includes(s), s); for (const [, id] of text("page.js").matchAll(/\$\("(\w+)"\)/g)) assert.ok(h.includes(`id="${id}"`), id); assert.match(text("page.js"), /prefers-reduced-motion/); assert.match(text("page.js"), /noindex|textContent/); const src = readFileSync(new URL("../public/billion/data.js", import.meta.url), "utf8"); for (const k of ["redpinkish", "chicken", "square red", "slimegreen", "owl", "square yellow saturated"]) assert.ok(src.includes(`"${k}"`), k);
});
