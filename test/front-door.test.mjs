import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

const text = (f) => readFileSync(new URL("../" + f, import.meta.url), "utf8"), home = text("src/index.template.html"), js = text("public/front-door.js"), css = text("public/front-door.css");
const nav = home.match(/<nav class="start-here"[\s\S]*?<\/nav>/)[0], cards = [...nav.matchAll(/<a( class="now" hidden data-from="([^"]+)" data-to="([^"]+)")? href="\{\{ASSET_PREFIX\}\}\/([^"]+)\/"><b>/g)].map(([, dated, from, to, path]) => ({ dated: !!dated, from: Date.parse(from), to: Date.parse(to), path }));
const PICS = new Function("return " + js.match(/PICS = (\{[^}]*\})/)[1])(), PLAIN = Object.keys(PICS).filter((p) => !PICS[p]), picture = (path) => existsSync(new URL(PICS[path] || "card.jpg", new URL(`../public/${path}/`, import.meta.url)));

test("the front door loads, and every card's still in the page without it", () => {
  assert.ok(home.includes('href="{{ASSET_PREFIX}}/front-door.css?v=2"') && home.includes('src="{{ASSET_PREFIX}}/front-door.js?v=2"')); assert.ok(home.indexOf("front-door.js") > home.indexOf('id="opening-times"'), "the cards open first");
  assert.ok(cards.length > 90); assert.equal(new Set(cards.map((c) => c.path)).size, cards.length); assert.ok(cards.some((c) => c.path === "free" && !c.dated), "the box is always out");
  assert.doesNotMatch(js + css, /\u2014|innerHTML|localStorage|WebSocket|fetch\(/); assert.ok(js.length < 4000 && css.length < 4000);
});

/* the script's own pick(), run on what the page would have open */
const pickAt = (now) => {
  const src = js.slice(js.indexOf("const day = "), js.indexOf("function picture")), open = cards.filter((c) => (!c.dated || (c.from <= now && now < c.to)) && c.path !== "free" && !PLAIN.includes(c.path)).map((c) => ({ path: c.path, dataset: c.dated ? { from: new Date(c.from).toISOString() } : {} }));
  return new Function("open", "Date", src + "; return pick(open);")(open, Object.assign((...a) => new globalThis.Date(...a), { now: () => now, parse: globalThis.Date.parse })).map((a) => a.path);
};
test("one thing for today and four more, all with a picture, every day till the end of January", () => {
  const at = (d, h = "09:00") => pickAt(Date.parse(`2027-01-${String(d).padStart(2, "0")}T${h}:00-08:00`));
  for (let d = 1; d <= 31; d++) for (const h of ["00:30", "09:00", "23:30"]) { const best = at(d, h); assert.equal(new Set(best).size, 5); for (const p of best) assert.ok(picture(p), `January ${d} ${h}: ${p} has no card.jpg`); }
  assert.deepEqual(at(1), ["not-today", "vision-board", "one-cake", "sunset", "thats-one"]);
  const lead = { 2: "whats-this-for", 3: "who-moved-it", 4: "first-day", 5: "cant-miss-it", 6: "watched-pot", 7: "squiggle", 8: "any-notes", 10: "is-this-the-line", 11: "envelope", 14: "all-hands", 15: "picture-day", 19: "pop-quiz", 25: "spill", 30: "copy-that", 31: "end-of-the-world" };
  for (const [d, p] of Object.entries(lead)) assert.equal(at(d, "12:00")[0], p, `January ${d}`);
  const june = [1, 2, 3].map((d) => pickAt(Date.parse(`2027-06-0${d}T12:00:00-07:00`))[0]); assert.equal(new Set(june).size, 3, "they take turns");
  for (const p of Object.keys(PICS)) { assert.ok(cards.some((c) => c.path === p), `${p} isn't on the front page`); assert.equal(picture(p), !!PICS[p], p); }
});

test("the observer can't set itself off", () => {
  assert.match(js, /attributeFilter: \["hidden"\]/); assert.match(js, /if \(more\.hidden !== !rest\.length\) more\.hidden/); assert.equal((js.match(/\.hidden = /g) || []).length, 1);
});
