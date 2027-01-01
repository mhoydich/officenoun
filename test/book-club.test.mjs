import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { BOOKS, FIRST, QUEUE, clean, fromHash, queueFor, spot, wrap } from "../public/book-club/books.js";
const dir = new URL("../public/book-club/", import.meta.url), file = (f) => readFileSync(new URL(f, dir), "utf8"), h = file("index.html"), js = ["books.js", "scene.js", "page.js"].map(file).join("\n"), SIX = ["couch", "gavel", "mug", "owl", "pencil", "watch"];

test("twenty books, oldest first, and everybody read at least two", () => {
  assert.equal(BOOKS.length, 20); assert.match(h, /All twenty, oldest first/); for (let i = 1; i < BOOKS.length; i++) assert.ok(BOOKS[i].year >= BOOKS[i - 1].year, BOOKS[i].title); for (const k of ["id", "title", "line"]) assert.equal(new Set(BOOKS.map((b) => b[k])).size, 20, k);
  assert.deepEqual([...new Set(BOOKS.map((b) => b.who))].sort(), SIX); for (const w of SIX) assert.ok(BOOKS.filter((b) => b.who === w).length >= 2, w);
});
test("they're all out of copyright here, and every one of them can be read free", () => {
  for (const b of BOOKS) { assert.ok(b.year < 1931, b.title); assert.match(b.read, /^https:\/\/(www\.gutenberg\.org\/ebooks\/\d+|standardebooks\.org\/ebooks\/e-m-forster\/short-fiction)$/, b.title); } assert.equal(new Set(BOOKS.map((b) => b.read)).size, 20);
});
test("one line each, and it's said the way we say things", () => {
  for (const b of BOOKS) { assert.equal(b.line, b.line.toLowerCase(), b.id); assert.ok(b.line.length < 80 && b.line.endsWith("."), b.line); assert.doesNotMatch(b.line, /'|\u2014|!/, b.line); }
  assert.match(BOOKS[spot("rur")].line, /^the robots win\. then they can’t find the manual\.$/);
});
test("the covers are there, they're the size they say, and nothing else is", () => {
  const size = (f) => { const d = readFileSync(new URL(`art/${f}.webp`, dir)); assert.equal(d.toString("ascii", 12, 16), "VP8 ", f); return [d.readUInt16LE(26) & 16383, d.readUInt16LE(28) & 16383]; }; for (const b of BOOKS) assert.deepEqual(size(b.id), [b.w, b.h], b.id);
  assert.deepEqual(readdirSync(new URL("art/", dir)).sort(), [...BOOKS.map((b) => `${b.id}.webp`), "lost-empty.webp", "ptero.webp"].sort()); assert.ok(readdirSync(new URL("art/", dir)).reduce((a, f) => a + statSync(new URL(`art/${f}`, dir)).size, 0) < 1.3e6); assert.match(js, /i\.loading = "lazy"/);
});
test("a link opens the right book, and a link to nothing opens the time machine", () => {
  for (const b of BOOKS) assert.equal(BOOKS[spot(fromHash(`#${b.id}`))].id, b.id); for (const x of ["", "#", "#nope", "#<script>", null, undefined]) assert.equal(BOOKS[spot(fromHash(x))].id, FIRST);
});
test("what should we read next: it goes on hold, whatever it is", () => {
  assert.equal(clean("  The   Left Hand\nof Darkness "), "The Left Hand of Darkness"); assert.equal(clean("<b>hi</b>"), "b hi /b"); assert.ok(clean("x".repeat(400)).length <= 70); assert.equal(clean("\u202eabc\u200b"), "abc"); assert.equal(QUEUE.length, 6); assert.deepEqual(QUEUE.map(([w]) => w).sort(), SIX);
  for (const [, l] of QUEUE) { assert.equal(l, l.toLowerCase()); assert.doesNotMatch(l, /'|\u2014|!/); } assert.deepEqual(queueFor("Dune"), queueFor(" dune ")); assert.ok(new Set(["Dune", "Neuromancer", "Kindred", "Solaris", "1984", "Ubik", "Contact", "Foundation", "Hyperion", "Blindsight"].map((t) => queueFor(t)[0])).size >= 3);
});
test("words go into as few lines as they'll fit, and none of them's dropped", () => {
  const m = (s) => s.length * 10; for (const b of BOOKS) { const L = wrap(m, b.line, 300, 6); assert.ok(L && L.every((l) => m(l) <= 300), b.line); assert.equal(L.join(" "), b.line); } assert.equal(wrap(m, "abcdefghij", 50, 3), null); assert.deepEqual(wrap(m, "one two", 400, 3), ["one two"]); assert.deepEqual(wrap((t) => t.length * (t.startsWith("he") ? 11 : 10), "he made somebody, and then he left the room.", 200, 3), ["he made somebody,", "and then he", "left the room."]);
});
test("it's a page like the others", () => {
  assert.deepEqual(readdirSync(dir).sort(), ["art", "books.js", "card.jpg", "club.css", "index.html", "page.js", "scene.js"]); assert.ok(statSync(new URL("card.jpg", dir)).size < 2e5); assert.equal(h.match(/<h1/g).length, 1); assert.ok(h.match(/<title>(.*?)<\/title>/)[1].length <= 90);
  assert.doesNotMatch(h + js + file("club.css"), /\u2014/); assert.doesNotMatch(js, /innerHTML|eval\(|localStorage/); assert.doesNotMatch(h, /<style|style="|<script>(?!<)/); assert.doesNotMatch(h + js, /\$[A-Z]{3,}|confetti|coin\b/i); assert.match(h, /billion\/data\.js/); for (const [, id] of js.matchAll(/\$\("(\w+)"\)/g)) assert.ok(h.includes(`id="${id}"`), id);
  for (const w of ["R.U.R., which is the play the word “robot” comes from", "Project Gutenberg", "Internet Archive", "run by AIs"]) assert.ok(h.includes(w), w);
});
