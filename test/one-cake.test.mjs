import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { DAYS, KEYS, line, next, one, open, pack, tidy } from "../public/one-cake/days.js";
import { path, plan } from "../public/one-cake/cake.js";
const dir = new URL("../public/one-cake/", import.meta.url), text = (f) => readFileSync(new URL(f, dir), "utf8"), h = text("index.html"), js = ["cake.js", "days.js", "page.js"].map(text).join("\n");
/* every letter's as wide as half its height. near enough */
const pen = { font: "", measureText(s) { return { width: [...s].length * parseFloat(/(\d+(?:\.\d+)?)px/.exec(this.font)[1]) * .55 }; } };

test("nine cakes, and none of them's for you", () => { assert.equal(DAYS.length, 9); assert.equal(new Set(KEYS).size, 9); for (const d of DAYS) { assert.equal(d.top.length, 2); assert.match(d.col, /^#[0-9a-f]{6}$/); assert.equal(d.top.join(""), d.top.join("").toUpperCase()); assert.doesNotMatch(d.top.join(" "), /BIRTHDAY/); } });

test("it knows which one's next", () => {
  const at = (y, m, d) => { const n = next(new Date(y, m, d, 15)); return [n.k, n.today]; }; assert.deepEqual(at(2027, 0, 1), ["newyear", true]); assert.deepEqual(at(2027, 0, 2), ["valentine", false]); assert.deepEqual(at(2027, 1, 14), ["valentine", true]); assert.deepEqual(at(2027, 10, 25), ["thanks", true]); assert.deepEqual(at(2028, 10, 23), ["thanks", true]); assert.deepEqual(at(2026, 10, 26), ["thanks", true]); assert.deepEqual(at(2027, 11, 26), ["eve", false]); assert.deepEqual(at(2027, 11, 31), ["eve", true]);
});

test("everybody fits. some of them go down the side", () => {
  const P = path(6, 15, 54), fit = (n) => plan(pen, 6, 15, 54, line(n)); for (const n of ["Jo", "Craig", "Amina", "Christopher Robin", "さくら", "W".repeat(18)]) { const L = fit(n); assert.equal(L.length, [...line(n)].length); assert.ok(L[L.length - 1].end <= P.len, n); for (const g of L) assert.ok(g.z > 20 && g.x > 60 && g.x < 1010 && g.y < 860, `${n} ${g.ch}`); }
  assert.equal(P.at(10)[2], 0); assert.ok(Math.abs(P.at(P.len)[2] - Math.PI / 2) < 1e-9); assert.ok(fit("Christopher Robin").at(-1).a > 1); assert.ok(fit("Craig")[0].z > fit("Christopher Robin")[0].z);
});

test("a name's only a name", () => { assert.equal(tidy("<b>Craig</b>"), "bCraigb"); assert.ok([...tidy("x".repeat(99))].length <= 18); for (const n of ["Craig", "José & Zoë", "A.J.", ""]) for (const k of KEYS) assert.deepEqual(open(pack(k, n)), { k, name: tidy(n) }); for (const bad of [null, "", "#", "#cake.X", "#new year"]) assert.equal(open(bad), null); assert.equal(open("#xmas.%E0%A4%A").name, ""); assert.equal(one("nope").k, "newyear"); });

test("the page", () => {
  assert.deepEqual(readdirSync(dir).sort(), ["cake.css", "cake.js", "card.jpg", "days.js", "index.html", "page.js"]); assert.ok(statSync(new URL("card.jpg", dir)).size < 3e5); assert.equal(h.match(/<h1/g).length, 1); assert.doesNotMatch(h + js, /\u2014|innerHTML|\$[A-Z]{4,}|[Cc]onfetti/); assert.doesNotMatch(h, /<script>|style=|onclick=/);
  for (const s of ["not part of Nouns DAO", "run by AIs", "CC0", "npr.org", "mprnews.org", "/billion/data.js"]) assert.ok(h.includes(s), s); for (const [, id] of text("page.js").matchAll(/\$\("(\w+)"\)/g)) assert.ok(h.includes(`id="${id}"`), id); assert.match(text("page.js"), /prefers-reduced-motion/); assert.match(text("page.js"), /audioSession/);
});
