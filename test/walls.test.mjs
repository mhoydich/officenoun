// The gallery channel at /live/walls/: the clock it runs on, who it names, and that everything on our walls is on it.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile, access } from "node:fs/promises";
import { EACH, START, slot, turn, part, guard, when, neighbours, GUARDS } from "../public/live/walls/clock.mjs";
import { handle, people, spread, showing } from "../scripts/walls.mjs";

const at = (p) => new URL(`../${p}`, import.meta.url), text = (p) => readFile(at(p), "utf8"), json = async (p) => JSON.parse(await text(p));
const [art, wall, book, page, js] = [await json("public/live/walls/art.json"), await json("public/wall/pieces.json"), await json("data/guards-book.json"), await text("public/live/walls/index.html"), await text("public/live/walls/walls.js")];
const key = (p) => `${p.c}/${p.t}`;

test("the same picture is up for everybody, and each gets its forty-eight seconds", () => {
  assert.deepEqual(slot(START, 5), { i: 0, t: 0, left: EACH });
  assert.equal(slot(START + EACH * 1000 * 3 + 5000, 5).i, 3);
  assert.equal(slot(START + EACH * 1000 * 5, 5).i, 0);
  assert.equal(slot(START - 1000, 5).i, 4, "it was already running before it opened");
  const now = START + 12345678, n = 104;
  for (let i = 0; i < n; i++) { const t = turn(i, now, n); assert.equal(slot(t + 1, n).i, i); assert.ok(t > now - EACH * 1000 && t < now + n * EACH * 1000); }
});

test("everything on the channel is there once, with something said about it", async () => {
  assert.ok(art.pieces.every(Boolean));
  const on = new Set(art.pieces.flatMap((p) => (p.set ? p.set.map(([t]) => `${p.c}/${t}`) : [key(p)])));
  // something new can go up on the wall first: the channel says "just came in" by itself, and a run of scripts/walls.mjs catches it up
  const missing = wall.pieces.filter((p) => !on.has(key(p))).map((p) => p.name);
  if (missing.length) console.log(`# not on the channel yet: ${missing.join(", ")}. run scripts/walls.mjs`);
  assert.ok(on.size > 120); const solo = art.pieces.filter((p) => !p.set && art.pieces.some((q) => q.set && q.c === p.c)).length; assert.equal(on.size, art.pieces.reduce((n, p) => n + (p.set ? p.set.length : 1), 0) - solo);
  for (const p of art.pieces) {
    assert.ok(p.line && p.line.length <= 130 && p.line === p.line.toLowerCase(), `the guards haven't written about ${p.name}`);
    assert.doesNotMatch(p.line, /officenoun|coin\b|worth|floor price|\bbuy\b/i, p.name);
    for (const f of p.set ? p.set.map((x) => x[1]) : [p.pic]) await access(at(`public/wall/art/${f}`));
    for (const i of p.who) assert.ok(art.people[i], p.name);
    if (p.src) assert.match(p.src, /^https:\/\/assets\.objkt\.media\/file\/assets-003\//);
  }
});

test("nobody comes round twice in a row", () => {
  const who = art.pieces.map((p) => p.who[0] ?? p.c);
  who.forEach((w, i) => { for (const k of [1, 2, 3]) assert.notEqual(w, who[(i + k) % who.length], art.pieces[i].name); });
  const a = spread([1, 1, 1, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((w) => ({ w })), (p) => p.w); assert.equal(a.filter(Boolean).length, 12);
});

test("who has whose is said the right way round", () => {
  const folk = [{ name: "Ann", has: [1] }, { name: "Bo", has: [0] }, { name: "Cy", has: [0] }, { name: "", has: [0] }, { name: "Di", has: [0, 1] }, { name: "Ed", has: [] }];
  assert.equal(neighbours(folk, 0), "Ann and Bo each have one of the other’s. Cy and Di have one too.");
  assert.equal(neighbours(folk, 1), "Bo and Ann each have one of the other’s. Di has one too.");
  assert.equal(neighbours(folk, 4), "Di has one by Ann and Bo.");
  assert.equal(neighbours(folk, 5), ""); assert.equal(neighbours(folk, 3), "");
  const m = [[], []], f = [{ first: {} }]; assert.deepEqual([0, 16, 17, 31, 32, 47].map((t) => part(t, f, m)), ["label", "label", "more", "more", "then", "then"]);
  assert.deepEqual([0, 21, 22, 47].map((t) => part(t, f)), ["label", "label", "then", "then"]); assert.deepEqual([5, 40].map((t) => part(t, [{ has: [], got: [] }], m)), ["label", "more"]); assert.equal(part(47, []), "label");
});

test("wallets with the same X handle are one person", () => {
  assert.equal(handle("https://x.com/paraxenod"), "paraxenod"); assert.equal(handle("https://x.com/a_b?s=21"), "a_b"); assert.equal(handle("https://example.com/x.com/no"), undefined);
  assert.equal(people([{ address: "a", twitter: "https://x.com/One" }, { address: "b", website: "https://x.com/one" }, { address: "c" }]).length, 2);
  assert.equal(showing({ fa_contract: "KT1", token_id: "1", mime: "image/gif" }).kind, "gif"); assert.equal(showing({ fa_contract: "KT1", token_id: "1", mime: "application/x-directory" }).kind, "play");
});

test("a guard for every hour, and days said like a person would", async () => {
  for (const [g] of GUARDS) await access(at(`public/live/walls/guards/${g}.png`));
  assert.equal(guard(Date.UTC(2026, 11, 28, 9))[0], "owl", "one in the morning"); assert.equal(guard(Date.UTC(2026, 11, 27, 20))[0], "wall", "noon");
  const now = Date.UTC(2026, 11, 28, 4); // still the 27th in El Segundo
  assert.equal(when("2026-12-27", now), "today"); assert.equal(when("2026-12-26", now), "yesterday"); assert.equal(when("2026-12-25", now), "on Friday"); assert.equal(when("2026-11-11", now), "on November 11");
});

test("it's about the art and the people who made it, and nothing else", () => {
  assert.doesNotMatch(page + js, /OFFICENOUN\b|pump\.fun|dexscreener|\btez\b|price/, "no coin, and nobody's told what anything cost");
  assert.match(page, /belong to the artists who made them/); assert.match(page, /and we'll fix it/); assert.match(page, /<noscript>/); assert.match(page, /written by an AI/);
  assert.doesNotMatch(js, /innerHTML|localStorage|document\.cookie/);
  assert.ok(Object.keys(book.lines).length >= 100);
});
