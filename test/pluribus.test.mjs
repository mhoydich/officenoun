import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, statSync } from "node:fs";
const at = (p) => new URL("../public/pluribus/" + p, import.meta.url), page = readFileSync(at("index.html"), "utf8"), js = page.match(/<script>([\s\S]*)<\/script>/)[1];
test("the wallet is only ever asked for two things, and neither sends money", () => {
  const asks = [...js.matchAll(/method:'(eth_[A-Za-z]+|wallet_[A-Za-z]+|personal_[a-z]+)'/g)].map((m) => m[1]);
  assert.deepEqual([...new Set(asks)].sort(), ["eth_chainId", "eth_requestAccounts", "eth_sendTransaction", "wallet_addEthereumChain", "wallet_switchEthereumChain"]);
  const sends = js.match(/method:'eth_sendTransaction',params:\[\{[^}]*\}\]/g); assert.equal(sends.length, 2); for (const s of sends) assert.match(s, /value:'0x0'/);
  assert.match(sends[0], /to:F,data:PUT/); assert.match(sends[1], /to:A,data:TAKE/); assert.doesNotMatch(js, /signTypedData|personal_sign|eth_sign\b|setApprovalForAll|0xa22cb465|0x095ea7b3/);
});
test("the code it sends is the contract that was read and compiled on December 22", () => {
  const code = js.match(/"bytecode":"(0x[0-9a-f]+)"/)[1]; assert.equal((code.length - 2) / 2, 24677);
  assert.equal(createHash("sha256").update(code).digest("hex"), "bce48a606c5c90578a8a785c410966085c434567b8e275ea2ffc04e057eda4b5"); assert.ok(js.includes('"address":"0x17825C0F30e7d85b4690897757ad1f8119002c0e"')); assert.ok(js.includes("TAKE='0x159090bd'"));
});
test("it says plainly that nobody outside has audited it", () => { assert.match(page, /No outside expert has audited it/); });
test("nothing is loaded from anywhere else, and the picture is there", () => { assert.doesNotMatch(page, /<script[^>]+src=|<link[^>]+stylesheet|@import/); assert.ok(statSync(at("card.jpg")).size > 5e4); });
