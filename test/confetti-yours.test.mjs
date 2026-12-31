import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { COIN } from "../public/confetti/coin.js";
import { OFFICE, curveOf, keepsAt } from "../public/market/floor/numbers.js";
import { ALL, NEW, READER, done, feet, like, pieces, right, size, takes, tidy, verdict, where } from "../public/confetti/yours/rules.js";
const at = new URL("../public/confetti/yours/", import.meta.url), text = (f) => readFileSync(new URL(f, at), "utf8"), SOMEBODY = "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU";

test("the page says what it is, and has nothing it shouldn't", () => {
  assert.deepEqual(readdirSync(at).sort(), ["card.jpg", "index.html", "page.js", "rules.js", "scene.js", "yours.css"]);
  const h = text("index.html"), js = ["page.js", "rules.js", "scene.js"].map(text).join("\n"); assert.equal(h.match(/<h1/g).length, 1); assert.doesNotMatch(h + js, /\u2014|innerHTML|style="|localStorage|sessionStorage|document\.cookie/); assert.doesNotMatch(h, /<script(?![^>]*\bsrc=)|\bbuy\b|\bprice|\$\d/i); assert.doesNotMatch(js, /\bbuy\b|signMessage|signTransaction|window\.(solana|phantom)|\bprice/i);
  for (const s of ["We made it, we hold some, some of the trades are ours, and it promises nothing", "不面向中国大陆居民", "nothing to connect and nothing to sign", "Pocket Network", "not part of Nouns DAO"]) assert.ok(h.includes(s), s);
  for (const [, id] of text("page.js").matchAll(/\$\("([\w]+)"\)/g)) assert.ok(h.includes(`id="${id}"`), id); assert.match(text("page.js"), /prefers-reduced-motion/);
});

test("it finds where a wallet keeps it without asking anybody", async () => {
  /* read off the chain on December 31: this is where pump's own pile is kept */
  assert.equal(await where(await curveOf(COIN)), "Fha7uRPqBzpWi1rfbm3b13b5B6QUeRhFfFsids5dvSco"); assert.equal(await where(SOMEBODY), await keepsAt(SOMEBODY, NEW, COIN)); assert.notEqual(await where(SOMEBODY), SOMEBODY);
});

test("a balance comes back as pieces, and an empty pocket as none", async () => {
  const unbase = (s) => { let n = 0n; for (const c of s) n = n * 58n + BigInt("123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz".indexOf(c)); return Buffer.from(n.toString(16).padStart(64, "0"), "hex"); };
  const pile = (mint, n) => { const b = Buffer.alloc(165); unbase(mint).copy(b, 0); b.writeBigUInt64LE(BigInt(n), 64); return b.toString("base64"); }; let asked;
  const ask = (value, error) => async (url, o) => { asked = [url, JSON.parse(o.body)]; return { json: async () => (error ? { error } : { result: { context: {}, value } }) }; };
  assert.equal(await pieces(SOMEBODY, ask({ data: [pile(COIN, 2027_500000), "base64"] })), 2027.5); assert.equal(asked[0], READER); assert.equal(asked[1].method, "getAccountInfo"); assert.equal(asked[1].params[0], await where(SOMEBODY));
  assert.equal(await pieces(SOMEBODY, ask(null)), 0); assert.equal(await pieces(SOMEBODY, ask({ data: [pile(SOMEBODY, 5), "base64"] })), 0); await assert.rejects(pieces(SOMEBODY, ask(null, { message: "busy" })));
});

test("the sums", async () => {
  assert.equal(ALL, 1e9); assert.equal(feet(144), 1); assert.equal(size(feet(1)), "1 square inch"); assert.equal(size(feet(100)), "100 square inches"); assert.equal(size(feet(144)), "one square foot"); assert.equal(size(feet(1e6)), "6,944 square feet");
  assert.equal(like(.5).say, "less than a floor tile"); assert.equal(like(14).say, "about two doormats"); assert.equal(like(69).say, "about two queen beds"); assert.equal(like(880).say, "about one pickleball court"); assert.equal(like(602083).say, "about ten football fields");
  assert.equal(takes(17), "17 seconds"); assert.equal(takes(60 * 61), "1 hour and 1 minute"); assert.equal(takes(3600), "1 hour"); assert.equal(takes(86400 * 8.3), "8 days");
  assert.match(done(10), /before the song/); assert.match(done(60 * 139), /2:19 am\./); assert.match(done(60 * 720), /noon/); assert.match(done(60 * 725), /12:05 pm/); assert.match(done(60 * 1440), /January 2/); assert.match(done(86400 * 40), /February/);
});

test("what he says to people", async () => {
  const v = await verdict(SOMEBODY, 1e6); assert.equal(v.kind, "yours"); assert.match(v.lines.join(" "), /1,000,000 pieces.*6,944 square feet, or about one basketball court.*2 hours and 19 minutes.*2:19 am/); assert.equal((await verdict(SOMEBODY, 1)).lines[0].includes("1 piece."), true); assert.match((await verdict(SOMEBODY, .4)).lines[0], /less than one piece/);
  assert.equal((await verdict(SOMEBODY, 0)).title, "None of this is yours."); assert.equal((await verdict(OFFICE, 5)).kind, "ours"); assert.doesNotMatch(JSON.stringify(await verdict(OFFICE, 5)), /\d/); assert.equal((await verdict(await curveOf(COIN), 5)).kind, "pump"); assert.equal((await verdict(COIN, 5)).kind, "wrong");
  assert.equal(tidy(` https://solscan.io/account/${SOMEBODY}?cluster=main `), SOMEBODY); assert.ok(right(SOMEBODY)); for (const x of ["", "nope", "two words", SOMEBODY + "0"]) assert.equal(right(tidy(x)), false, x);
});
