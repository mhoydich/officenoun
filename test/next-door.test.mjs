import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { nextDoor, strip } from "../scripts/next-door.mjs";
const at = (f) => new URL(`../${f}`, import.meta.url), { rooms, doors } = JSON.parse(readFileSync(at("data/next-door.json"), "utf8")), page = (p) => readFileSync(at(`public/${p}/index.html`), "utf8"), css = readFileSync(at("public/next-door.css"), "utf8");

test("every page has two places to go, and they're both there", () => {
  for (const [p, to] of Object.entries(doors)) { assert.equal(to.length, 2, p); assert.ok(!to.includes(p) && to[0] !== to[1], p); assert.equal(page(p).split("</main>").length, 2, `${p} has one main`); assert.doesNotMatch(page(p), /class="next-door"/); for (const d of to) { assert.ok(rooms[d], `${d} hasn't got a name`); assert.ok(existsSync(at(`public/${d}/index.html`)) && existsSync(at(`public/${d}/card.jpg`)), d); } }
  const reached = new Set(Object.values(doors).flat()); for (const r of Object.keys(rooms)) assert.ok(reached.has(r), `nobody goes to ${r}`); for (const r of Object.values(rooms)) { assert.ok(r.length < 40, r); assert.doesNotMatch(r, /\u2014|!|\$/); }
});
test("you can get from any of them to any other, if you've got the afternoon", () => {
  for (const start of Object.keys(doors)) { const seen = new Set([start]), q = [start]; while (q.length) for (const d of doors[q.pop()] || []) if (!seen.has(d)) { seen.add(d); q.push(d); } assert.ok(seen.size > 20, `${start} only gets you to ${seen.size}`); }
});
test("none of them has a coin on it", () => {
  for (const p of new Set([...Object.keys(doors), ...Object.values(doors).flat()])) assert.doesNotMatch(page(p), /\$OFFICENOUN|\$CONFETTI|pump\.fun|\/confetti\/pump/i, p);
});
test("it goes after the page, once, and it doesn't ask for anything", () => {
  const out = nextDoor("<html><head><title>x</title></head><body><main><p>hi</p></main><script src=a.js></script></body></html>", rooms, ["take-one", "first-day"]); assert.match(out, /<\/main>\n<aside class="next-door"/); assert.equal(out.match(/next-door\.css/g).length, 1); assert.ok(out.indexOf("</aside>") < out.indexOf("<script")); assert.equal(nextDoor(out, rooms, ["take-one", "first-day"]), out); assert.equal(nextDoor("<p>no main</p>", rooms, ["take-one", "first-day"]), "<p>no main</p>");
  const s = strip(rooms, ["take-one", "dont-stop"]); assert.equal(s.match(/<a /g).length, 2); assert.equal(s.match(/loading="lazy"/g).length, 2); assert.doesNotMatch(s, /<script|style=|onclick/); assert.match(css, /@media print\{\.next-door\{display:none\}\}/);
});
