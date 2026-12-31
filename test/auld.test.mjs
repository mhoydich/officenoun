import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
const dir = new URL("../public/auld/", import.meta.url), text = (f) => readFileSync(new URL(f, dir), "utf8");
test("in the event of midnight: the card, the film, and every word of the song", () => {
  const h = text("index.html"), js = text("page.js"); assert.deepEqual(readdirSync(dir).sort(), ["auld.css", "card.png", "film.mp4", "index.html", "page.js", "poster.jpg", "share.jpg"]);
  assert.equal(h.match(/<h1/g).length, 1); assert.doesNotMatch(h + js, /\u2014|innerHTML|style="|localStorage|\bcoins?\b|\$[A-Z]{3,}|wallet|\bbuy\b|pump\.fun/i); assert.doesNotMatch(h, /<script(?![^>]*\bsrc=)|autoplay/); assert.ok(h.includes("not part of Nouns DAO") && h.includes('preload="none"')); assert.ok(statSync(new URL("film.mp4", dir)).size < 2e6);
  for (const [, id] of js.matchAll(/\$\("(\w+)"\)/g)) assert.ok(h.includes(`id="${id}"`), id);
  /* five verses and a chorus, and only the last one tells you to cross your arms */
  const li = [...h.matchAll(/<li( class="\w+")?><p>([\s\S]*?)<\/p><b>(.*?)<\/b><\/li>/g)]; assert.equal(li.length, 6); assert.deepEqual(li.map((m) => /Now\. Cross your arms/.test(m[3])), [false, false, false, false, false, true]); for (const m of li) assert.equal(m[2].split("<br>").length, 4); assert.match(li[5][2], /my trusty fiere/); assert.match(text("auld.css"), /@media print/);
});
