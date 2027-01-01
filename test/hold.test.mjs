import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { CROWD, EVERY, LINES, LOOP, at, bye, here, place, share, syllables, told, waited } from "../public/hold/line.js";
const dir = new URL("../public/hold/", import.meta.url), text = (f) => readFileSync(new URL(f, dir), "utf8"), h = text("index.html"), js = ["page.js", "line.js", "room.js", "sound.js"].map(text).join("\n");

test("you go from nine to one, and then it loses your place", () => {
  assert.deepEqual(Array.from({ length: 11 }, (_, n) => place(n)), [9, 8, 7, 6, 5, 4, 3, 2, 1, 9, 8]); assert.equal(told(0), "you are number nine in line."); assert.equal(told(14), "you are number two in line."); assert.equal(told(16), "you’re next."); assert.equal(told(18), "we’ve lost your place. you are number nine in line."); for (let k = 0; k < 200; k++) { assert.ok(told(k) && told(k).length < 76, String(k)); if (k % 2) assert.ok(LINES.includes(told(k))); }
  assert.equal(at(1), null); assert.deepEqual(at(2), { k: 0, text: told(0), ago: 0 }); assert.equal(at(2 + EVERY).k, 1); assert.ok(EVERY > 5, "there's always some music between them");
});

test("people turn up, one at a time, and there's room for three", () => {
  assert.deepEqual(here(0), [null, null, null]); assert.equal(here(8).filter(Boolean).length, 1); for (let s = 0; s < 900; s += 3.7) { const w = here(s).filter(Boolean); assert.ok(w.length <= 3); assert.equal(new Set(w.map((x) => x.who)).size, w.length, "nobody's there twice"); assert.ok(w.every((x) => x.since >= 0 && CROWD[x.who])); } assert.equal(here(400).filter(Boolean).length, 3);
  const src = readFileSync(new URL("../public/billion/data.js", import.meta.url), "utf8"); for (const l of CROWD) for (const k of Object.values(l)) assert.ok(src.includes(`"${k}"`), k);
});

test("how long you were on hold", () => {
  assert.equal(waited(0), "0 seconds"); assert.equal(waited(1), "1 second"); assert.equal(waited(60), "1 minute"); assert.equal(waited(125), "2 minutes and 5 seconds"); assert.match(bye(5), /Nobody had even turned up yet/); assert.match(bye(300), /still dancing/); assert.ok(share(240).startsWith("i’ve been on hold for 4 minutes and")); assert.equal(syllables("you are number nine in line.").length, 7); assert.ok(syllables("hello. how can i help?").at(-1).end);
});

test("the page, and sixteen bars of music that come round without a gap", () => {
  assert.deepEqual(readdirSync(dir).sort(), ["card.jpg", "get.js", "hold.css", "hold.mp3", "index.html", "line.js", "page.js", "room.js", "sound.js"]); assert.ok(statSync(new URL("card.jpg", dir)).size < 2e5); assert.ok(statSync(new URL("hold.mp3", dir)).size < 7e5); assert.ok(Math.abs(LOOP - 16 * 4 * 60 / 112) < 1e-9); assert.match(text("sound.js"), /next \+= LOOP/);
  assert.equal(h.match(/<h1/g).length, 1); assert.doesNotMatch(h + js, /\u2014|innerHTML|style="|localStorage|sessionStorage|fetch\(|\bcoins?\b|\$[A-Z]{3,}|wallet|\bbuy\b|\bmint\b/i); assert.doesNotMatch(h, /<script(?![^>]*\bsrc=)|<audio|autoplay/); assert.equal(text("get.js").match(/fetch\(/g).length, 1); assert.match(text("get.js"), /new URL\(f, import\.meta\.url\)/); assert.match(text("sound.js"), /audioSession\.type = "playback"/);
  for (const s of ["not part of Nouns DAO", "run by AIs", "isn’t connected to anything", "CC0"]) assert.ok(h.includes(s), s); for (const [, id] of text("page.js").matchAll(/\$\("(\w+)"\)/g)) assert.ok(h.includes(`id="${id}"`), id); assert.match(text("page.js"), /prefers-reduced-motion/);
});
