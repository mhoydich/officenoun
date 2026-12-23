import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFile, access } from "node:fs/promises";
const at = (p) => new URL("../public/" + p, import.meta.url), read = (p) => readFile(at(p), "utf8");

test("24 boxes, 24 slips, and the honest ones say zero", async () => {
  const html = await read("vault/index.html"); assert.equal((html.match(/class="box"/g) || []).length, 24); assert.equal((html.match(/<li id="s\d+"/g) || []).length, 24);
  for (const t of ["dollars: 0", "promises: 0", "airdrops: one each"]) assert.ok(html.includes("<h3>" + t + "</h3>"), t); assert.match(html, /Most of them go to zero/); assert.match(html, /We made the coin and hold some/); assert.match(html, /holding it doesn&#x27;t give you a share|holding it doesn't give you a share/); assert.match(html, /8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UKu/);
  assert.doesNotMatch(html, /backed by|guarantee|redeem/i);
});
test("live numbers come from the right place, and a failed lookup changes nothing", async () => {
  const c = vm.createContext({ module: { exports: {} } }); vm.runInContext(await read("vault/vault.js"), c); const { pool, holders, tally } = c.module.exports, CA = "8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UKu";
  assert.deepEqual({ ...pool({ pairs: [{ quoteToken: { symbol: "SOL" }, liquidity: { quote: 2 }, priceUsd: "0.00002", priceNative: "0.0000004" }, { quoteToken: { symbol: "SOL" }, liquidity: { quote: 77.89 }, priceUsd: "0.00002648", priceNative: "0.0000004465" }] }) }, { sol: 78, usd: 4600 });
  for (const bad of [null, {}, { pairs: [] }, { pairs: [{ quoteToken: { symbol: "USDC" }, liquidity: { quote: 9 } }] }]) assert.equal(pool(bad), null); assert.equal(holders([{ id: CA, holderCount: 330 }]), 330); assert.equal(holders([{ id: "x", holderCount: 9 }]), 0); assert.equal(holders(null), 0); assert.equal(tally(3), "3 of 24 open.");
});
test("the vault has its pictures", async () => { for (const f of ["card.jpg", "poster.png", "vault.css"]) await access(at("vault/" + f)); });
