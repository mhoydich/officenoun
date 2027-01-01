import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { COLORS, FIRST, GLASSES, HEADS, LEFT, SHIRTS } from "../public/pickleball/parts.js";
import { COURTS, KEYS, KNOWN, PICKS, SIDES, ART, CELL, OX, OY, anybody, code, decode, imIn, label, makeMine, partAt, step, whoIs } from "../public/pickleball/player.js";

const at = (f) => new URL(`../public/pickleball/${f}`, import.meta.url), text = (f) => readFileSync(at(f), "utf8");
const html = text("index.html"), js = ["page.js", "player.js"].map(text).join("\n");

test("the page is plain, safe and has nothing for sale on it", () => {
  assert.equal(html.match(/<h1/g).length, 1); assert.doesNotMatch(html + js, /\u2014|style="|onclick|innerHTML/); assert.doesNotMatch(html, /<script>/);
  assert.doesNotMatch(html + js, /\$[A-Z]{3,}|pump|\bbuy\b|\bprice\b|solana|\/pickle\/#coin/i);
  for (const s of ["isn’t part of Nouns DAO", "Midjourney", "a nickname’s fine", "stay on Tezos for good", "first forty people"]) assert.ok(html.includes(s), s);
  for (const f of ["share.jpg", "icon.png", "code.svg", "code-early.svg", "players.json", "parts.webp"]) assert.ok(existsSync(at(f)), f);
});

test("the numbers are the official Nouns parts, all of them, in one small picture", () => {
  assert.deepEqual([COLORS, SHIRTS.length, HEADS.length, GLASSES.length], [30, 143, 254, 23]); assert.deepEqual(FIRST, { color: 0, shirt: 30, head: 173, glasses: 427 });
  const b = readFileSync(at("parts.webp")); assert.equal(b.toString("latin1", 12, 16), "VP8L", "lossless, so the colors are exact"); const v = b.readUInt32LE(21); assert.deepEqual([(v & 0x3fff) + 1, ((v >> 14) & 0x3fff) + 1], [768, 608]); assert.ok(b.length < 40000);
  assert.equal(HEADS[152], "Pickle"); for (const l of [HEADS, SHIRTS, GLASSES]) for (const n of l) assert.ok(n.trim() === n && n.length > 1 && n.length < 26, n);
  for (const [k, list] of Object.entries(LEFT)) for (const i of list) assert.ok(!PICKS[k].includes(i), `${k} ${i}`);
});

test("anybody you can make can be read back, and nobody else can", () => {
  let n = 7; const r = () => (n = (n * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 400; i++) { const p = anybody(r), body = imIn(p); assert.deepEqual(decode(code(p)), p); assert.deepEqual(whoIs(body), p); assert.ok(KEYS.every((k) => label(k, p[k]))); assert.ok(body.length < 140); }
  const ok = imIn(decode("152.15.89.4.1.0.0.0")); assert.equal(ok, "I’m in. Left side, known for the poach. (noun 152.15.89.4.1.0.0.0)");
  for (const bad of [ok.replace("the poach", "my website"), ok.replace("Left", "Right"), `${ok} and more`, ok.replace("152.", "999."), ok.replace("152.", `${LEFT.head[0]}.`), "I’m in.", "", null]) assert.equal(whoIs(bad), null, String(bad));
});

test("the arrows go all the way round", () => {
  const p = anybody(() => 0); for (const k of KEYS) { let q = p; for (let i = 0; i < PICKS[k].length; i++) q = step(q, k, 1); assert.deepEqual(q, p, k); assert.equal(step(p, k, -1)[k], PICKS[k].at(-1)); }
});

test("you change what you touch", () => {
  const c = (x, y) => partAt(OX + x * CELL, OY + y * CELL); assert.equal(c(16, 5), "head"); assert.equal(c(16, 13), "glasses"); assert.equal(c(16, 27), "shirt"); assert.equal(c(27, 20), "paddle"); assert.equal(c(2, 4), "court"); assert.equal(partAt(300, ART + 90), "known");
});

test("ten walls, three sides, and ten things to be known for", () => {
  assert.equal(COURTS.length, 10); COURTS.forEach((c, i) => { assert.ok(statSync(at(`court-${i}.webp`)).size < 320000, c[0]); assert.match(c[2], /^#[0-9a-f]{6}$/); }); assert.equal(SIDES.length, 3); assert.equal(new Set(KNOWN).size, 10);
});

test("asking for a real one says everything the signing desk needs", () => {
  const s = makeMine(decode("152.15.89.4.1.0.0.0"), "Dave", "tz1QUMmgeZiPqULEiWDzoW6nB3P58HPy5UoH"); const m = /^Please make this one: (.{1,14})\. \(noun ([\d.]+)\) It’s for (tz[1-4]\w{33})$/.exec(s); assert.deepEqual(m?.slice(1), ["Dave", "152.15.89.4.1.0.0.0", "tz1QUMmgeZiPqULEiWDzoW6nB3P58HPy5UoH"]);
});
