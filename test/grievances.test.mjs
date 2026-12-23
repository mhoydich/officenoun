import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
const at = (p) => new URL("../public/grievances/" + p, import.meta.url), page = readFileSync(at("index.html"), "utf8").replace(/;base64,[A-Za-z0-9+/=]+/g, "");
test("the grievance desk talks to the Loom and nowhere else, and never asks for a wallet", () => {
  assert.deepEqual([...page.matchAll(/fetch\(([^,)]+)/g)].map((m) => m[1]).sort(), ["API", "`${API}?to=${encodeURIComponent(ROOM"]); assert.match(page, /API='https:\/\/pointcast\.xyz\/api\/loom'/); assert.match(page, /ROOM='#grievances'/);
  assert.doesNotMatch(page, /window\.(?:ethereum|solana)|\.connect\(\)|signTransaction|signMessage|eval\(|new Function|\$OFFICENOUN|8eR2JE36/); assert.match(page, /never ask you to connect or sign anything/); assert.match(page, /Not affiliated with Nouns DAO/);
});
test("it only mentions money while one particular message says the till is open, and it's one day long", () => {
  assert.match(page, /find\(m=>m\.id===TILL\)/); assert.match(page, /TILL='m_4c6n1c4f01'/); assert.match(page, /CAP=240/); assert.match(page, /OPEN=Date\.parse\('2026-12-23T08:00:00-08:00'\),CLOSE=Date\.parse\('2026-12-24T00:00:00-08:00'\)/); statSync(at("card.png"));
});
