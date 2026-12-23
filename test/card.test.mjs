import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFile, access } from "node:fs/promises";
const at = (p) => new URL("../public/" + p, import.meta.url), read = (p) => readFile(at(p), "utf8");
const load = async () => { const c = vm.createContext({ module: { exports: {} } }); vm.runInContext(await read("card/card.js"), c); return c.module.exports; };

test("a card says what the chain says, and says so when it doesn't know", async () => {
  const { facts } = await load(), full = facts({ firstPool: { createdAt: "2026-11-13T13:58:38Z" }, launchpad: "pump.fun", totalSupply: 997267775.45, holderCount: 1515, audit: { mintAuthorityDisabled: true, freezeAuthorityDisabled: true } });
  assert.deepEqual({ ...full }, { made: "november 13, 2026, on pump.fun", supply: "about 997 million. nobody can make more.", warn: "", holders: "1,515 holders" });
  const risky = facts({ totalSupply: 1e9, audit: { mintAuthorityDisabled: false, freezeAuthorityDisabled: false } }); assert.match(risky.supply, /the maker can still make more/); assert.equal(risky.warn, "the maker can freeze it."); assert.match(risky.made, /couldn't find/);
  const none = facts({}); assert.match(none.supply, /supply unknown\. we couldn't tell/); assert.equal(none.holders, "");
});
test("only a Solana address gets looked up, and hidden characters are dropped", async () => {
  const { isAddress, tidy, amount } = await load(); assert.ok(isAddress("8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UKu")); for (const bad of ["", "0x7a250d5630b4cf539739df2c5dacb4c659f2488d", "8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UK!", "OIl0" + "1".repeat(36)]) assert.ok(!isAddress(bad), bad);
  assert.equal(tidy("a\u202eb\u200b  c"), "ab c"); assert.equal(amount(1e9), "about 1 billion"); assert.equal(amount(999999999), "about 1 billion"); assert.equal(amount(420.69e12), "about 421 trillion"); assert.equal(amount(0), "");
});
test("a card for somebody else's coin says who checked what", async () => {
  const html = await read("card/index.html"), js = await read("card/card.js"); assert.match(js, /they didn't say what they hold/); assert.match(js, /the rest is what they typed, and nobody checked it/); assert.match(html, /a card doesn't mean a coin is safe or any good/); assert.match(html, /Most memecoins go to zero/); assert.doesNotMatch(js, /innerHTML|localStorage/); assert.equal((js.match(/fetch\(/g) || []).length, 1);
  for (const f of ["office-noun.png", "card.jpg", "card.css"]) await access(at("card/" + f));
});
