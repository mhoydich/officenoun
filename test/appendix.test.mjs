import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { ALT, HINT, PAGES, SIGNS, file, match, tidy } from "../public/annual-report/appendix/words.js";

const at = (p) => new URL("../public/annual-report/appendix/" + p, import.meta.url), read = (p) => readFileSync(at(p), "utf8");

test("a sign opens its own page, however it's typed, and nothing else does", async () => {
  assert.deepEqual(tidy("  It says: YIELD! "), ["it", "says", "yield"]); assert.deepEqual(tidy(null), []);
  for (const [page, word] of [["b", "yield"], ["c", "detour"]]) {
    for (const s of [word, word.toUpperCase(), ` ${word}. `, `a ${word} sign`]) assert.equal(await match(page, s), word, s);
    for (const s of ["", "stop", "merge", word + "s", page === "b" ? "detour" : "yield"]) assert.equal(await match(page, s), null, s);
    assert.ok(existsSync(at(`p/${await file(`${page} ${word}`)}.webp`))); assert.ok(ALT[page].endsWith(`says ${word}.`)); assert.ok(HINT[page]);
  }
  assert.deepEqual(PAGES, Object.keys(SIGNS));
});

test("the last page needs all three words, and nothing on the page says where it is", async () => {
  const d = await file("d merge yield detour"), street = await file("street merge yield detour");
  assert.ok(existsSync(at(`p/${d}.webp`)) && existsSync(at(`p/${street}.jpg`)));
  const said = read("index.html") + read("appendix.js") + read("words.js").replace(ALT.b, "").replace(ALT.c, "");
  for (const s of [d, street, "yield", "detour"]) assert.ok(!said.includes(s), s);
  assert.equal(readdirSync(at("p/")).length, 5);
  for (const f of readdirSync(at("p/"))) if (f.endsWith(".webp")) assert.ok(statSync(at("p/" + f)).size < 120_000, f);
});

test("it says what it is, it's free, and it stays on your device", () => {
  const html = read("index.html"), js = read("appendix.js") + read("words.js");
  assert.match(html, /<link rel="canonical" href="https:\/\/officenoun\.xyz\/annual-report\/appendix\/">/); assert.ok(existsSync(at("card.jpg")));
  assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon|WebSocket|innerHTML/.test(js)); assert.ok(!/\$[A-Z]{3,}|\bbuy\b|wallet|connect/i.test(html + js));
  assert.match(readFileSync(new URL("../public/annual-report/index.html", import.meta.url), "utf8"), /href="appendix\/"/);
});
