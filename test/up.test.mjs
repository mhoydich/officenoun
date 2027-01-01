import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { ASLEEP, COLS, LEFT, ROWS, TOP, TUNES, WHO, YOU, has, hz, times, under } from "../public/up/tune.js";
const dir = new URL("../public/up/", import.meta.url), text = (f) => readFileSync(new URL(f, dir), "utf8"), h = text("index.html"), js = ["page.js", "scene.js", "sound.js", "tune.js"].map(text).join("\n");

test("everybody's got one note, and nobody's got anybody else's", () => {
  assert.equal(WHO.length, 19); assert.equal(new Set(WHO.map((w) => w.note)).size, 19); assert.equal(new Set(WHO.map((w) => `${w.r},${w.c}`)).size, 19); assert.ok(!WHO.some((w) => w.r === ASLEEP.r && w.c === ASLEEP.c)); assert.equal(WHO.filter((w) => w.you).length, 1); assert.equal(WHO[YOU].noun.head, "mailbox");
  /* the big pots are at the bottom */ for (let i = 1; i < WHO.length; i++) assert.ok(hz(WHO[i].note) > hz(WHO[i - 1].note), WHO[i].note); assert.ok(Math.abs(hz("A4") - 440) < .01 && Math.abs(hz("Bb3") - 233.08) < .01 && Math.abs(hz("C6") - 1046.5) < .1);
  const src = readFileSync(new URL("../public/billion/data.js", import.meta.url), "utf8"); for (const w of [...WHO, ASLEEP]) for (const k of ["body", "head", "glasses"]) assert.ok(src.includes(`"${w.noun[k]}"`), w.noun[k]);
});

test("three tunes, and there's a window for every note in them", () => {
  assert.deepEqual(TUNES.map((t) => t.id), ["auld", "ode", "star"]); for (const t of TUNES) { for (const n of t.notes) { assert.ok(has(n.note) >= 0, n.note); assert.ok(n.beats > 0); for (const l of n.low) assert.ok(has(l) >= 0, l); } assert.equal(times(t)[0], 0); assert.equal(times(t).length, t.notes.length); assert.ok(h.includes(`data-tune="${t.id}"`) && h.includes(`>${t.name}<`), t.name); }
  /* should auld acquaintance be forgot, and never brought to mind */ const auld = TUNES[0].notes.map((n) => n.note).join(" "); assert.ok(auld.startsWith("C4 F4 F4 F4 A4 G4 F4 G4 A4 F4 F4 A4 C5 D5")); assert.ok(auld.endsWith("F4 D4 D4 C4 F4")); assert.equal(TUNES[0].notes.reduce((a, n) => a + n.beats, 0), 32);
  assert.equal(TUNES[1].notes.reduce((a, n) => a + n.beats, 0), 32); assert.equal(TUNES[2].notes.reduce((a, n) => a + n.beats, 0), 48);
});

test("your finger finds the right window", () => {
  for (const [i, w] of WHO.entries()) assert.equal(under(LEFT + COLS * w.c + 19, TOP + ROWS * w.r + 20), i); assert.equal(under(LEFT + COLS * 3 + 19, TOP + ROWS * 3 + 20), "asleep"); assert.equal(under(90, 10), null); assert.equal(under(-4, 100), null);
});

test("the page", () => {
  assert.deepEqual(readdirSync(dir).sort(), ["card.jpg", "index.html", "page.js", "scene.js", "sound.js", "tune.js", "up.css"]); assert.ok(statSync(new URL("card.jpg", dir)).size < 4e5); assert.equal(h.match(/<h1/g).length, 1);
  assert.doesNotMatch(h + js, /\u2014|innerHTML|style="|localStorage|\bcoins?\b|\$[A-Z]{3,}|wallet|\bbuy\b|\bmint\b/i); assert.doesNotMatch(h, /<script(?![^>]*\bsrc=)/); for (const s of ["not part of Nouns DAO", "run by AIs", "it doesn’t save anything", "call or text <a href=\"tel:988\">988</a>", "In the US"]) assert.ok(h.includes(s), s);
  for (const [, id] of text("page.js").matchAll(/\$\("(\w+)"\)/g)) assert.ok(h.includes(`id="${id}"`), id); assert.match(text("page.js"), /prefers-reduced-motion/);
});
