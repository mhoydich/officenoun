import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { COIN } from "../public/confetti/coin.js";
import { pieces, verdict } from "../public/confetti/yours/rules.js";

const at = (p) => new URL(`../${p}`, import.meta.url), text = (p) => readFileSync(at(p), "utf8"), html = text("public/stamps/confetti/index.html");

test("Confetti 2027 has its files, its 24 stamps and the same 37 midnights as /2027/", () => {
  for (const f of ["confetti.webp", "card.jpg", "sheet.jpg", "kit.pdf"]) assert.ok(existsSync(at(`public/stamps/confetti/${f}`)), f);
  const read = (n) => JSON.parse(html.match(new RegExp(`const ${n} = (\\[.*?\\]);\\n`))[1]);
  assert.equal(new Set(read("STAMPS").map((s) => s.id)).size, 24);
  assert.deepEqual(read("ZONES"), JSON.parse(text("public/2027/world.json")).zones);
  assert.ok(read("RESEARCH").every((r) => r.src.startsWith("https://")), "every fact says where it's from");
  new Function(html.match(/<script>([\s\S]*?)<\/script>/)[1]);
});

test("the two holder games use the office's own look at Solana, and nothing in the page can skip it", () => {
  assert.ok(html.includes(`"${COIN}"`));
  assert.match(html, /import\(LOOKUP\)/); assert.match(html, /"\.\.\/\.\.\/confetti\/yours\/rules\.js"/);
  assert.equal(typeof pieces, "function"); assert.equal(typeof verdict, "function");
  // most public Solana services refuse this one, so a page that leans on it never opens
  assert.doesNotMatch(html, /getTokenAccountsByOwner/);
  assert.doesNotMatch(html, /__CONFETTI__|setVaultForTest/);
  assert.doesNotMatch(html, /signMessage|signTransaction|sendTransaction/);
  assert.doesNotMatch(html, /vaultMsg\.innerHTML|vaultStatus[^;\n]*innerHTML/);
});

test("the coin part says what it is, and isn't for the UK or mainland China", () => {
  assert.match(html, /promises nothing/); assert.match(html, /over 18/); assert.match(html, /不面向中国大陆居民/);
  const away = html.match(/const AWAY_TZ = (\/.*\/);/)[1];
  assert.ok(text("public/confetti/coin.js").includes(`const AWAY = ${away};`), "same places as the coin's own page");
  for (const p of ["public/stamps/index.html", "public/stamps/passport/index.html", "public/welcome/index.html"]) { const s = text(p); assert.match(s, /stamps\/confetti\/|\.\.\/confetti\//, p); assert.doesNotMatch(s, /\$CONFETTI|solana \$/i, p); }
});
