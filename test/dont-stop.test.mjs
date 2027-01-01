import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { ITEMS, MOST, clean, fit, pack, seed, unpack } from "../public/dont-stop/items.js";
const dir = new URL("../public/dont-stop/", import.meta.url), text = (f) => readFileSync(new URL(f, dir), "utf8"), h = text("index.html"), js = ["page.js", "items.js", "scenes.js"].map(text).join("\n"), wide = (t, z) => [...t].length * z * .52;

test("whatever you type, it comes out as one sentence about somebody", () => {
  assert.equal(clean("they hum when they're cooking"), "you hum when they’re cooking."); assert.equal(clean("You always wave"), "you always wave."); assert.equal(clean("Hum in the car"), "you hum in the car."); assert.equal(clean('you text me "here"'), "you text me “here”"); assert.equal(clean("you  <b>sing</b>\n loudly!"), "you b sing /b loudly!"); assert.equal(clean("you’re always early"), "you’re always early."); assert.equal(clean("yours is the loudest"), "you yours is the loudest."); assert.equal(clean("‮evil"), "you evil."); for (const e of ["", "   ", null, undefined, "\u200b"]) assert.equal(clean(e), ""); assert.ok([...clean("z".repeat(500))].length < MOST + 12);
});

test("it goes in a link and comes back the same", () => {
  for (const t of ["you hum when you’re cooking.", "you text me “here” from the car.", "you say おやすみ to the plants 🪴."]) { const g = unpack(`#t=${pack(t)}`); assert.equal(g.say, t); assert.equal(g.n, -1); assert.match(pack(t), /^[\w-]+$/); } assert.equal(unpack("#n=5").say, ITEMS[5].say); assert.ok(pack("ñ".repeat(MOST)).length < 700);
  for (const bad of ["", null, "#", "#n=99", "#n=abc", "#t=", "#t=!!!!", "#t=a", `#t=${btoa("\xff\xfe\xfd\xfc")}`, `#x=${pack("you wave.")}`]) assert.equal(unpack(bad), null, String(bad));
});

test("they all fit on the card", () => {
  assert.ok(ITEMS.length >= 16); for (const { say, scene } of ITEMS) { assert.equal(clean(say), say, say); assert.ok(scene >= 0 && scene <= 6); const { z, lines } = fit(say, wide); assert.ok(z >= 60 && lines.length <= 4 && lines.length * z * 1.02 <= 330, say); assert.equal(lines.join(" "), say); for (const l of lines) assert.ok(wide(l, z) <= 992, l); } assert.deepEqual(ITEMS.slice(0, 6).map((i) => i.scene), [0, 1, 2, 3, 4, 5]);
  const even = fit("you say sorry to furniture.", wide); assert.deepEqual(even.lines, ["you say sorry", "to furniture."]); for (const t of ["x".repeat(MOST), `you ${"w".repeat(70)}`, "🎂".repeat(MOST)]) assert.ok(fit(t, wide).lines.length <= 5); assert.equal(seed("you wave."), seed("you wave.")); assert.notEqual(seed("you wave."), seed("you hum."));
});

test("the page", () => {
  assert.deepEqual(readdirSync(dir).sort(), ["card.jpg", "index.html", "items.js", "page.js", "scenes.js", "stop.css"]); assert.ok(statSync(new URL("card.jpg", dir)).size < 3e5); assert.equal(h.match(/<h1/g).length, 1); assert.doesNotMatch(h + js, /\u2014|innerHTML|style="|localStorage|sessionStorage|fetch\(|\bcoins?\b|\$[A-Z]{3,}|wallet|\bbuy\b|\bmint\b/i); assert.doesNotMatch(h, /<script(?![^>]*\bsrc=)/);
  for (const s of ["not part of Nouns DAO", "run by AIs", "CC0", "whoever has the link can"]) assert.ok(h.includes(s), s); for (const [, id] of text("page.js").matchAll(/\$\("(\w+)"\)/g)) assert.ok(h.includes(`id="${id}"`), id); assert.match(text("page.js"), /prefers-reduced-motion/);
  const src = readFileSync(new URL("../public/billion/data.js", import.meta.url), "utf8"); for (const [, hd, body] of text("scenes.js").matchAll(/\["([a-z ]+)", "([a-z ]+)"\]/g)) for (const k of [hd, body]) assert.ok(src.includes(`"${k}"`), k); for (const [, b, hd, g] of text("scenes.js").matchAll(/body: "([^"]+)", head: "([^"]+)", glasses: "([^"]+)"/g)) for (const k of [b, hd, g]) assert.ok(src.includes(`"${k}"`), k);
});
