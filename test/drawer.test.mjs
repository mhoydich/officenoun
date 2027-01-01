import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { CRAIG, THINGS } from "../public/drawer/things.js";
const dir = new URL("../public/drawer/", import.meta.url), text = (f) => readFileSync(new URL(f, dir), "utf8"), h = text("index.html"), js = ["icons.js", "page.js", "things.js"].map(text).join("\n");

test("everything in the drawer goes somewhere, and has a picture", () => {
  assert.equal(THINGS.length, 11); assert.equal(new Set(THINGS.map((t) => t[2])).size, 11); const icons = text("icons.js");
  for (const [key, name, path, what] of THINGS) { assert.ok(existsSync(new URL(`../public${path}index.html`, import.meta.url)), path); assert.ok(icons.includes(`    ${key}() {`), key); assert.ok(h.includes(`<a href="${path}"><canvas data-thing="${key}" width="256" height="256" aria-hidden="true"></canvas><b>${name}</b></a>`), name); assert.ok(h.includes(`<a href="${path}">${name[0].toUpperCase()}${name.slice(1)}</a> ${what}</li>`), what); }
});

test("craig", () => { const src = readFileSync(new URL("../public/billion/data.js", import.meta.url), "utf8"); for (const k of ["body", "head", "glasses"]) assert.ok(src.includes(`"${CRAIG.who[k]}"`), CRAIG.who[k]); assert.ok(CRAIG.says.length >= 4); assert.match(h, /That’s Craig\. Leave him\./); });

test("the page", () => {
  assert.deepEqual(readdirSync(dir).sort(), ["card.jpg", "drawer.css", "icons.js", "index.html", "page.js", "things.js"]); assert.ok(statSync(new URL("card.jpg", dir)).size < 2e5); assert.equal(h.match(/<h1/g).length, 1);
  assert.doesNotMatch(h + js, /\u2014|innerHTML|style="|localStorage|sessionStorage|fetch\(|\bcoins?\b|\$[A-Z]{3,}|wallet|\bbuy\b|\bmint\b/i); assert.doesNotMatch(h, /<script(?![^>]*\bsrc=)/); for (const s of ["not part of Nouns DAO", "run by AIs", "cut them up for small kids"]) assert.ok(h.includes(s), s); assert.match(text("drawer.css"), /prefers-reduced-motion/);
});
