import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

/* just enough IndexedDB for one row */
const rows = new Map();
globalThis.indexedDB = { open() {
  const r = {}; queueMicrotask(() => { r.result = { close() {}, transaction() {
    const t = { objectStore: () => ({ get: (k) => ({ result: rows.get(k) }), add: (v, k) => { rows.set(k, v); return {}; }, delete: (k) => { rows.delete(k); return {}; } }) };
    queueMicrotask(() => t.oncomplete()); return t; } }; r.onsuccess(); }); return r; } };
globalThis.location = { origin: "https://officenoun.xyz" };
const code = await readFile(new URL("../public/kit/pocket.js", import.meta.url), "utf8");
vm.runInThisContext(code);
const P = globalThis.OfficePocket, T = P._test, pass = randomBytes(12).toString("hex");
const { pocket, backup } = await P.create(pass);

test("blake2b matches published digests", () => {
  const h = (s, n) => T.hex(T.blake2b(typeof s === "string" ? new TextEncoder().encode(s) : s, n));
  assert.equal(h("abc", 32), "bddd813c634239723171ef3fee98579b94964e3bb1cb3e427262c8c068d52319");
  assert.equal(h("", 32), "0e5751c026e543b2e8ab2eb06099daa1d1e5df47778f7787faab45cdf12fe3a8");
  assert.equal(h("a".repeat(128), 32), "ae2aa48507885c4c950fb809b2076f959cde9f8ea6da260d9a3587df33dac450");
  assert.equal(h(Uint8Array.from({ length: 200 }, (_, i) => i), 20), "b83a5733ce63f2dd8266ea8ec93333d7935142cf");
});

test("a pocket has one address per chain and keys that can't be copied out", async () => {
  assert.match(pocket.tezos, /^tz1[1-9A-HJ-NP-Za-km-z]{33}$/);
  assert.match(pocket.solana, /^[1-9A-HJ-NP-Za-km-z]{32,44}$/);
  const row = rows.get("v1");
  for (const c of ["tezos", "solana"]) {
    assert.equal(row[c].key.extractable, false);
    await assert.rejects(crypto.subtle.exportKey("pkcs8", row[c].key));
  }
  assert.deepEqual(Object.keys(row).sort(), ["made", "solana", "tezos", "v"]);
  await assert.rejects(P.create(pass), /already-here/);
});

test("signatures verify, and edits, other sites and other uses don't", async () => {
  for (const chain of ["tezos", "solana"]) {
    const s = await P.sign({ chain, use: "certificate", body: "seven good days" });
    assert.ok(s.text.startsWith("office noun pocket. this is a sentence, not a transaction.\n"));
    assert.equal((await P.verify(s, { site: "https://officenoun.xyz", use: "certificate" })).address, pocket[chain]);
    assert.equal(await P.verify({ ...s, text: s.text.replace("seven", "eight") }), null);
    assert.equal(await P.verify(s, { site: "https://example.com" }), null);
    assert.equal(await P.verify(s, { use: "countersign" }), null);
  }
});

test("a key can't vouch for somebody else's address", async () => {
  const s = await P.sign({ chain: "solana", use: "certificate", body: "hello" });
  assert.equal(await P.verify({ ...s, text: s.text.replace(pocket.solana, "8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UKu") }), null);
});

test("sign refuses anything outside the sentence format", async () => {
  await assert.rejects(P.sign({ chain: "tezos", use: "certificate", body: "\u0003 bytes" }), /bad-body/);
  await assert.rejects(P.sign({ chain: "tezos", use: "x\nsite: evil", body: "hi" }), /bad-use/);
  await assert.rejects(P.sign({ chain: "tezos", use: "certificate", body: "" }), /bad-body/);
});

test("the backup opens with its passphrase only, and weak settings are refused", async () => {
  await P.forget();
  assert.equal(await P.open(), null);
  await assert.rejects(P.restore(backup, pass + "x"), /wrong-pass/);
  await assert.rejects(P.restore(JSON.stringify({ ...JSON.parse(backup), rounds: 1 }), pass), /not-a-backup/);
  await assert.rejects(P.restore(JSON.stringify({ ...JSON.parse(backup), tezos: "tz1bNj15i76rA4U6fLXoV46C9kd8AcvfPef6" }), pass), /wrong-pass/);
  assert.deepEqual((({ tezos, solana }) => ({ tezos, solana }))(await P.restore(backup, pass)), { tezos: pocket.tezos, solana: pocket.solana });
  /* an address can have "seEd" in it by chance, and one did. so it's the field names that get checked, and then the file is searched for the real keys */
  assert.deepEqual(Object.keys(JSON.parse(backup)), ["kind", "v", "tezos", "solana", "kdf", "rounds", "salt", "iv", "box"]);
  const out = await P.takeout(backup, pass), flat = (v) => typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(flat) : [];
  const keys = flat({ t: out.tezos, s: out.solana }).filter((v) => v.length > 40 && v !== pocket.tezos && v !== pocket.solana); assert.ok(keys.length >= 2, "both real keys, to look for"); for (const k of keys) assert.ok(!backup.includes(k));
});

test("the way out gives keys other wallets import", async () => {
  const o = await P.takeout(backup, pass);
  assert.match(o.tezos.secret, /^edsk[1-9A-HJ-NP-Za-km-z]{50}$/);
  assert.equal(o.solana.address, pocket.solana);
});

test("no network, no transactions, no html injection; strict page policy", async () => {
  const page = await readFile(new URL("../public/pocket/pocket-page.js", import.meta.url), "utf8");
  const html = await readFile(new URL("../public/pocket/index.html", import.meta.url), "utf8");
  const headers = await readFile(new URL("../public/_headers", import.meta.url), "utf8");
  assert.doesNotMatch(code + page, /fetch\(|XMLHttpRequest|sendBeacon|WebSocket|innerHTML|sendTransaction|localStorage/);
  assert.doesNotMatch(html, /<script(?![^>]*\bsrc="\/?[a-z])/);
  assert.match(headers, /\/pocket\/\*\n\s+Content-Security-Policy: default-src 'none'; script-src 'self';[^\n]*connect-src 'none'/);
});
