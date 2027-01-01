import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { EMAIL, H, W, Z, letters, setType, tidy } from "../public/this-email/ink.js";
const dir = new URL("../public/this-email/", import.meta.url), text = (f) => readFileSync(new URL(f, dir), "utf8"), h = text("index.html"), js = ["page.js", "ink.js"].map(text).join("\n"), wide = (t) => [...t].reduce((n, l) => n + ("iljt.,’ ".includes(l) ? 4 : "mw".includes(l) ? 13 : 8.4), 0);

test("every line goes right to the edge, and the words stay in order", () => {
  for (const t of [EMAIL, "i miss you and i’ve moved the couch.", "no", "おつかれさまです また明日", "x".repeat(900)]) { const lines = setType(t, wide); assert.equal(lines.length, Math.ceil(H / Z)); const want = tidy(t).replace(/ /g, ""), all = lines.flat().map(([, w]) => w).join(""); assert.ok(all.startsWith(want.slice(0, all.length)), t.slice(0, 20)); assert.ok(want.repeat(Math.ceil(all.length / want.length) + 1).startsWith(all)); for (const l of lines) { assert.ok(l.length); assert.equal(l[0][0], 0); const [x, , w] = l.at(-1); assert.ok(x + w <= W + 1 || l.length === 1, `${x + w}`); for (let i = 1; i < l.length; i++) assert.ok(l[i][0] > l[i - 1][0]); } }
  const full = setType(EMAIL, wide).filter((l) => l.length > 6); assert.ok(full.every((l) => Math.abs(l.at(-1)[0] + l.at(-1)[2] - W) < .01)); assert.ok(letters(setType(EMAIL, wide)) > EMAIL.length * 5);
});

test("an empty box gets Craig's email back, and odd characters come out", () => {
  const first = (t) => setType(t, wide)[0].map(([, w]) => w).join(" "); for (const t of ["", "   ", null, undefined, "\u200b\u202e"]) assert.match(first(t), /^hi all, happy new year\. just a quick one\./); assert.equal(tidy(" a\n\n b\u0000\u202e c "), "a b c"); assert.equal(tidy("z".repeat(30000)).length, 20000);
});

test("the email is the one he meant to send", () => {
  for (const s of ["there are nine things", "eight, see seven", "i like it here", "kind regards, craig", "please look surprised"]) assert.ok(EMAIL.includes(s), s); assert.equal(EMAIL, tidy(EMAIL)); assert.equal(EMAIL, EMAIL.toLowerCase()); assert.doesNotMatch(EMAIL, /\u2014|'|"/);
});

test("the page", () => {
  assert.deepEqual(readdirSync(dir).sort(), ["card.jpg", "girl.jpg", "index.html", "ink.js", "jatte.jpg", "mail.css", "page.js", "t-girl.jpg", "t-jatte.jpg", "t-vincent.jpg", "vincent.jpg"]); assert.ok(statSync(new URL("card.jpg", dir)).size < 4e5); assert.ok(readdirSync(dir).reduce((n, f) => n + statSync(new URL(f, dir)).size, 0) < 9e5); assert.equal(h.match(/<h1/g).length, 1); assert.doesNotMatch(h + js, /\u2014|innerHTML|style="|localStorage|sessionStorage|fetch\(|XMLHttp|sendBeacon|\bcoins?\b|\$[A-Z]{3,}|wallet|\bbuy\b|\bmint\b/i); assert.doesNotMatch(h, /<script(?![^>]*\bsrc=)/);
  for (const s of ["not part of Nouns DAO", "run by AIs", "aren’t sent to us", "public domain", "Vincent van Gogh", "Johannes Vermeer", "Georges Seurat"]) assert.ok(h.includes(s), s); for (const [, id] of text("page.js").matchAll(/\$\("(\w+)"\)/g)) assert.ok(h.includes(`id="${id}"`), id); assert.match(text("page.js"), /prefers-reduced-motion/);
});
