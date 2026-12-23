import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
const at = (p) => new URL("../public/strike/" + p, import.meta.url), page = readFileSync(at("index.html"), "utf8").replace(/;base64,[A-Za-z0-9+/=]+/g, "");
test("the coin page keeps its word: nothing typed leaves the device, and there's no wallet", () => {
  assert.match(page, /Nothing you type leaves your device/); assert.doesNotMatch(page, /fetch\(|XMLHttpRequest|sendBeacon|WebSocket|localStorage|document\.cookie|window\.(?:ethereum|solana)|eval\(|new Function/);
  assert.deepEqual([...new Set(page.match(/https?:\/\/[^\s"'<>)`]+/g))].sort(), ["https://nounsmoney.xyz/", "https://officenoun.xyz/strike/", "https://officenoun.xyz/strike/card.jpg"]);
  assert.match(page, /not affiliated with Nouns DAO/); assert.match(page, /No cash value/); statSync(at("card.jpg"));
});
