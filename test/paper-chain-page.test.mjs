import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
const read = (p) => readFile(new URL("../public/" + p, import.meta.url), "utf8"), html = await read("paper-chain/index.html"), js = await read("paper-chain/chain.js");

test("the paper chain only ever writes words as text, and keeps nothing about anybody", () => {
  assert.doesNotMatch(js, /innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval\(|localStorage|sessionStorage|cookie/); assert.match(js, /textContent/);
  assert.deepEqual([...new Set([...js.matchAll(/https:\/\/[\w./-]+/g)].map((m) => m[0]))], ["https://pointcast.xyz/api/paper-chain"]);
});
test("it says it's public, that there's no coin, and which thread it carries on from", () => {
  assert.match(html, /It’s public and you can’t take it back/); assert.match(html, /There’s no coin, no wallet and nothing to win/); assert.match(html, /officenoun\/status\/2136163678621712429/); assert.match(html, /[Nn]ot affiliated with Nouns DAO/);
  assert.doesNotMatch(html + js, /[1-9A-HJ-NP-Za-km-z]{43,44}(?![\w+/=])|\$[A-Z]{3,}/);
});
test("the strips we've turned round are a list of numbers, and the page is on the links page", async () => {
  const f = JSON.parse(await read("paper-chain/hidden.json")); assert.ok(Array.isArray(f.hidden) && f.hidden.every((n) => Number.isInteger(n) && n > 0)); assert.match(await read("links/index.html"), /href="\.\.\/paper-chain\/"/);
});
test("it's a tune as well: the same strip is always the same bar, and it stays quiet until somebody presses play", () => {
  const a = js.indexOf("  const CHORDS"), z = js.indexOf("  // the same eight notes as holes"), { bar, CHORDS } = new Function(js.slice(a, z) + "; return { bar, CHORDS };")(), hex = (k) => createHash("sha256").update("strip " + k).digest("hex");
  assert.equal(CHORDS.length, 8); assert.equal((js.match(/const INKS = (\[\[.*?\]\]);/)[1].match(/\["#/g) || []).length, 8, "a chord for every color");
  let rests = 0, notes = 0; const chords = new Set(), tunes = new Set();
  for (let k = 0; k < 500; k++) { const p = hex(k), b = bar(p); assert.deepEqual(b, bar(p)); assert.equal(b.chord, CHORDS[parseInt(p.slice(0, 2), 16) % 8]); assert.equal(b.notes[0].step, 0); assert.ok(b.notes.every((n) => n.midi >= 55 && n.midi <= 81 && n.step < 8 && n.loud > 0 && n.loud <= 1)); notes += b.notes.length; rests += 8 - b.notes.length; chords.add(b.chord.join()); tunes.add(JSON.stringify(b)); }
  assert.equal(chords.size, 8); assert.ok(tunes.size > 495, "hardly any two the same"); assert.ok(rests > 300 && notes > 2500);
  assert.equal((js.match(/new A\(\)/g) || []).length, 1); assert.ok(js.indexOf("new A()") > js.indexOf("async function begin")); assert.match(js, /play\.onclick = /); assert.doesNotMatch(js.replace(/play\.onclick = [^;]*;/, ""), /(?<!function )begin\(\)/);
  assert.match(js, /band\.append\(holes\(s\.print\)\)/); assert.match(js, /old\.replaceWith\(holes\(now\[i\]\)\)/);
  assert.match(html, /<button id="play"[^>]*hidden>Play it<\/button>/); assert.match(html, /Change a word and it’s a different song from there on, so nobody can do it quietly\./);
});
