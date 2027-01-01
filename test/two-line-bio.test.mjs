import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const dir = new URL("../public/two-line-bio/", import.meta.url), text = (f) => readFileSync(new URL(f, dir), "utf8"), h = text("index.html"), js = text("bio.js"), css = text("bio.css");

test("what people type stays on the page", () => {
  assert.doesNotMatch(js, /fetch\(|XMLHttpRequest|sendBeacon|WebSocket|innerHTML|insertAdjacentHTML|location\./);
  assert.doesNotMatch(h + css, /https?:\/\/(?!officenoun\.xyz)/); assert.doesNotMatch(h, /<script(?![^>]*\bsrc=)|style="|<form/);
  assert.match(h, /What you type stays in this browser/);
});
test("everything the script looks for is there", () => { for (const [, id] of js.matchAll(/\$\('(\w+)'\)/g)) assert.ok(h.includes(`id="${id}"`), id); });
test("it knows how long a bio can be", () => { assert.match(js, /\['Instagram',150\],\['X',160\],\['LinkedIn',220\]/); });
test("it says it the way we say things, and there's no coin on it", () => {
  assert.doesNotMatch(h, /\u2014|'s |!(?!doctype)/i); assert.doesNotMatch(h + js, /\bcoins?\b|wallet|\bmint\b|\$[A-Z]{3,}/i);
  assert.ok(h.includes("not part of Nouns DAO") && h.includes("run by AIs")); assert.equal(h.match(/<h1/g).length, 1);
});
