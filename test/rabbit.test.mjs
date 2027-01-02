import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { CARDS, CITIES, FLOORS, MINTED, REST, TEZ, ago, cardOf, commas, floor, fromHash, minted, nextLetter, nice, now, rank, tidy, toHash } from "../public/rabbit/chains.js";
import { RUNGS, TOP, many, rungLink, rungOf } from "../public/rabbit/ladder.js";
import { CHAINS, named, ours, read } from "../functions/_lib/blocks.js";
import { onRequestGet, onRequestOptions, wanted } from "../functions/blocks.js";
const dir = new URL("../public/rabbit/", import.meta.url), file = (f) => readFileSync(new URL(f, dir), "utf8"), h = file("index.html"), js = ["chains.js", "draw.js", "ladder.js", "page.js", "sound.js"].map(file).join("\n"), fn = readFileSync(new URL("../functions/blocks.js", import.meta.url), "utf8") + readFileSync(new URL("../functions/_lib/blocks.js", import.meta.url), "utf8");

test("eight floors, and every one's slower than the one above", () => {
  assert.equal(FLOORS.length, 8); for (let i = 1; i < 8; i++) assert.ok(FLOORS[i].every > FLOORS[i - 1].every, FLOORS[i].name); assert.equal(FLOORS.at(-1).id, "bitcoin"); assert.equal(FLOORS[5].id, "tezos"); assert.deepEqual(FLOORS.map((f) => f.id).sort(), Object.keys(CHAINS).sort());
  for (const f of FLOORS) { assert.equal(f.line, f.line.toLowerCase(), f.id); assert.doesNotMatch(f.line + f.about, /'|\u2014|!|price|worth|invest|profit|earn/i, f.id); assert.ok(f.since >= 2009 && f.since <= 2026); }
});
test("fourteen cards, and half of them are tezos", () => {
  assert.equal(CARDS.length, 14); assert.equal(new Set(CARDS.map((k) => k.id)).size, 14); assert.equal(TEZ.length, 7); assert.equal(REST.length, 7); for (const k of CARDS) assert.ok(k.floor === "bottom" || floor(k.floor), k.id); for (const f of FLOORS) assert.ok(cardOf(f.id), f.id);
  const w = {}; new Function("window", readFileSync(new URL("../public/billion/data.js", import.meta.url), "utf8"))(w); const I = w.OfficeStaffData.images, has = (kind, n) => I[kind].some((x) => x[0] === n); for (const p of [...FLOORS.map((f) => f.who), ...CARDS.filter((k) => k.who).map((k) => k.who)]) { assert.ok(has("heads", p.head), p.head); assert.ok(has("bodies", p.body), p.body); assert.ok(has("glasses", p.glasses), p.glasses); }
});
test("some numbers are nicer than others", () => {
  for (const [n, g] of [[78237000, 2], [78237001, 0], [982666, 2], [16498900, 1], [100000000, 3], [26762027, 3], [1234321, 3], [7777777, 3], [16491234, 2], [400404, 1], [78230000, 3], [12345123, 1], [982667, 0]]) assert.equal(nice(n)[0], g, String(n)); assert.equal(nice(78237000)[1], "it ends in three zeros"); assert.equal(nice(982666)[1], "it ends in three 6s");
  let many = 0; for (let n = 5e7; n < 5e7 + 1e5; n++) if (nice(n)[0]) many++; assert.ok(many > 2000 && many < 3500, String(many)); assert.deepEqual(rank({ n: 982667, wait: 8 }), [3, "you waited for it"]);
});
test("a link opens the right floor, and nonsense opens the top", () => {
  assert.deepEqual(fromHash(toHash("tezos", 16498859)), { floor: "tezos", n: 16498859 }); assert.deepEqual(fromHash("#bitcoin"), { floor: "bitcoin" }); assert.deepEqual(fromHash("#bottom"), { floor: "bottom" }); for (const x of ["", "#", "#doge-1", "#<script>", "#tezos-abc", "#tezos-1234567890123", null]) assert.equal(fromHash(x), null, String(x)); assert.deepEqual(fromHash("#tezos-0"), { floor: "tezos" });
});
test("small sums", () => {
  assert.equal(commas(78237000), "78,237,000"); assert.equal(commas(0), "0"); assert.equal(ago(10), "a moment ago"); assert.equal(ago(1560), "26 minutes ago"); assert.equal(now({ n: 100, at: 0 }, .2, 1000), 105); assert.equal(now({ n: 100, at: 5000 }, .2, 1000), 100);
  assert.equal(tidy(" Mike.TEZ "), "mike"); assert.equal(tidy("<b>hi</b>"), "bhib"); assert.equal(tidy("a".repeat(90)).length, 24); for (let i = 0; i < CITIES.length; i++) assert.equal(CITIES[i].charCodeAt(0), 65 + i, CITIES[i]); assert.equal(nextLetter(), "V");
});

/* pretend versions of the eight places we ask */
const json = (b, ok = true) => ({ ok, status: ok ? 200 : 500, json: async () => b }), block = { number: "0x10", timestamp: "0x6597a000", transactions: ["a", "b"] };
const world = (over = {}) => async (u, o) => { const m = o?.body ? JSON.parse(o.body).method : ""; for (const [k, v] of Object.entries(over)) if (u.includes(k)) return v(u, m); if (m === "eth_getBlockByNumber") return json({ result: block }); if (m === "getSlot") return json({ result: 77 }); if (m === "getBlock") return json({ result: { blockTime: 1798837585, signatures: ["x", "y", "z"] } }); if (u.includes("mempool")) return json([{ height: 982666, timestamp: 1798836684, tx_count: 2104, extras: { pool: { name: "F2Pool" } } }]); if (u.includes("/transactions/count")) return json(4); if (/\/blocks(\/|\?)/.test(u)) { const b = { level: 16498859, timestamp: "2027-01-01T21:07:40Z", producer: { alias: "Ever<b>stake" } }; return json(u.includes("?") ? [b] : b); } return json([]); };
const wait = []; const call = async (q) => onRequestGet({ request: new Request(`https://officenoun.pages.dev/blocks?${q}`), waitUntil: (p) => wait.push(p) });
globalThis.caches = { default: { match: async () => undefined, put: async () => {} } };

test("it reads the newest one off every chain, and one we ask for", async () => {
  const was = globalThis.fetch; globalThis.fetch = world(); try {
    for (const id of Object.keys(CHAINS)) { const b = await read(id, 0); assert.ok(b.n > 0 && b.t > 1e9, id); } assert.deepEqual(await read("tezos", 16498859), { n: 16498859, t: 1798837660, tx: 4, by: "Everbstake" }); assert.deepEqual(await read("solana", 5), { n: 5, t: 1798837585, tx: 3 }); assert.equal((await read("bitcoin", 0)).by, "F2Pool"); await assert.rejects(read("bitcoin", 5));
    globalThis.fetch = world({ "base-rpc": async () => { throw new Error("down"); } }); assert.equal((await read("base", 0)).n, 16, "it asks the next one"); globalThis.fetch = async () => { throw new Error("down"); }; const r = await call("chain=base"); assert.equal(r.status, 503); assert.equal(r.headers.get("cache-control"), "no-store"); assert.deepEqual((await r.json()).tried, CHAINS.base.urls.map((u) => `${new URL(u).host}: down`), "it says who it asked"); const slow = []; globalThis.fetch = async (u, o) => { slow.push(u); if (u.includes("base-rpc")) await new Promise((go) => setTimeout(go, 1500)); return json({ result: block }); }; const t = Date.now(); assert.equal((await read("base", 0)).n, 16); assert.ok(Date.now() - t < 1400, "it doesn't wait for a slow one"); assert.equal(slow.length, 2);
  } finally { globalThis.fetch = was; }
});
test("it only answers what it's for, and it never says who's got what", async () => {
  for (const q of ["", "chain=doge", "chain=__proto__", "chain=tezos&n=-1", "chain=tezos&n=1e9", "chain=tezos&n=1234567890123", "ask=name&q=Mike.tez", "ask=name&q=a%26b", "ask=ours&q=TZ1short", "ask=who"]) { assert.equal(wanted(new URLSearchParams(q)), null, q); assert.equal((await call(q)).status, 400); }
  const was = globalThis.fetch; globalThis.fetch = async (u) => (u.includes("/domains") ? json(u.includes("name=old") ? [{ expiration: "2025-10-31T06:23:02Z", address: { address: "tz1OLD" } }] : u.includes("name=taken") ? [{ expiration: "2099-01-01T00:00:00Z", address: { address: "tz1WHO" } }] : []) : json(3)); try {
    assert.deepEqual(await named("taken"), { name: "taken", taken: true }); assert.deepEqual(await named("free"), { name: "free", taken: false }); assert.deepEqual(await named("old"), { name: "old", taken: false, until: 1761891782 }); assert.deepEqual(await ours("taken"), { found: true, has: 3 }); assert.deepEqual(await ours("free"), { found: false }); const r = await call("ask=name&q=taken"); assert.doesNotMatch(await r.text(), /tz1/); assert.equal(r.headers.get("access-control-allow-origin"), "*");
  } finally { globalThis.fetch = was; } assert.equal(onRequestOptions().status, 204); assert.doesNotMatch(fn, /console\.|KV|\.put\(.*ip|cf-connecting/i); assert.match(fn, /AbortSignal\.timeout/);
});
test("it's a page like the others", () => {
  assert.deepEqual(readdirSync(dir).sort(), ["card.jpg", "chains.js", "draw.js", "index.html", "keep", "ladder", "ladder.js", "page.js", "rabbit.css", "sound.js"]); assert.ok(statSync(new URL("card.jpg", dir)).size < 2e5); assert.equal(h.match(/<h1/g).length, 1); assert.ok(h.match(/<title>(.*?)<\/title>/)[1].length <= 90); assert.doesNotMatch(h + js + file("rabbit.css"), /\u2014/); assert.doesNotMatch(js, /innerHTML|eval\(/); assert.match(js, /try \{ const g = JSON\.parse\(localStorage/); assert.match(js, /try \{ localStorage\.setItem/); assert.doesNotMatch(h, /<style|style="|<script>(?!<)/);
  assert.doesNotMatch(h + js, /\$[A-Z]{3,}|confetti|\bcoins?\b|airdrop|\bbuy\b/i); for (const w of ["Brian Flynn", "This isn’t part of it", "Nothing down here’s for sale", "the only one that needs a wallet", "we don’t keep who asked", "run by AIs"]) assert.ok(h.includes(w), w); for (const id of [...js.matchAll(/\$\("([a-z]+)"\)/g)].map((m) => m[1])) assert.ok(h.includes(`id="${id}"`), id); assert.match(js, /audioSession/); assert.match(js, /prefers-reduced-motion/);
});
test("fourteen cards to keep, and what's written on each one is what's in the file", () => {
  const all = JSON.parse(file("keep/all.json")), sha = (f) => createHash("sha256").update(readFileSync(new URL("keep/" + f, dir))).digest("hex"), B = "https://officenoun.xyz/rabbit/keep/"; assert.deepEqual(all.cards.map((k) => k.id).sort(), CARDS.map((k) => k.id).sort()); assert.equal(readdirSync(new URL("keep/", dir)).length, 14 * 3 + 1);
  assert.deepEqual(all.cards.map((k) => MINTED[k.id]), all.cards.map((_, i) => 225 + i), "the signing desk minted them in this order"); assert.equal(minted("first"), "https://objkt.com/tokens/KT1JmXsLWnLFWc2quAL3ju5wPup8yZxMMem5/238");
  for (const k of all.cards) { const m = JSON.parse(file(`keep/${k.id}.json`)); assert.equal(k.price, 0); assert.equal(k.copies, 2027); assert.equal(k.sha256.picture, sha(k.id + ".png"), k.id); assert.equal(k.sha256.small, sha(k.id + "-small.jpg"), k.id); assert.equal(k.sha256.meta, sha(k.id + ".json"), k.id); assert.equal(m.artifactUri, `${B}${k.id}.png`); assert.equal(m.thumbnailUri, `${B}${k.id}-small.jpg`); assert.equal(m.name, k.name); assert.doesNotMatch(m.description, /\u2014|\$|\bcoins?\b|price|worth|invest|\bbuy\b|!/i, k.id); assert.match(m.description, /run by AIs/); assert.match(m.description, /not part of any of these blockchains/); }
});
test("there's a ladder in the corner, and rung seven has seven", () => {
  assert.equal(TOP, 25); assert.deepEqual(RUNGS.map((k) => k.n), Array.from({ length: 25 }, (_, i) => i + 1)); assert.equal(rungLink(1), "https://objkt.com/tokens/KT1JmXsLWnLFWc2quAL3ju5wPup8yZxMMem5/195"); assert.equal(rungLink(25), "https://objkt.com/tokens/KT1JmXsLWnLFWc2quAL3ju5wPup8yZxMMem5/219"); assert.equal(many(1), "Somebody’s got it."); assert.equal(many(7), "There are only 7 of these.");
  for (const k of RUNGS) { assert.ok(statSync(new URL(`ladder/${k.n}.jpg`, dir)).size < 180000, k.name); assert.doesNotMatch(k.name + k.say, /'|\u2014|!|price|worth|\bbuy\b/, k.name); assert.ok(k.say.length < 230, k.name); assert.equal(rungOf(`#rung-${k.n}`), k.n); } assert.match(RUNGS[11].say, /chew, and cut them up for small children/); for (const x of ["", "#rung-0", "#rung-26", "#rung-7x", "#tezos", null]) assert.equal(rungOf(x), 0, String(x)); assert.equal(fromHash("#rung-7"), null);
});
