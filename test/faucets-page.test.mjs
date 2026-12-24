import test from "node:test";
import assert from "node:assert/strict";
import { readFile, access } from "node:fs/promises";

const page = await readFile(new URL("../public/faucets/cooler/index.html", import.meta.url), "utf8");
const script = await readFile(new URL("../public/faucets/cooler/app.js", import.meta.url), "utf8");
const data = JSON.parse(await readFile(new URL("../public/faucets/faucets.json", import.meta.url), "utf8"));

test("five supreme office noun faucets on solana, one a day, mints live", () => {
  assert.equal(data.faucets.length, 5);
  assert.equal(data.chain.name, "solana");
  assert.equal(data.drip.amount, 1);
  for (const f of data.faucets) assert.match(f.mint, /^[1-9A-HJ-NP-Za-km-z]{32,44}$/, f.slug);
  assert.deepEqual(data.faucets.map((f) => f.slug), ["stapler", "mug", "clip", "lamp", "chair"]);
});

test("every noun has its art in the kit", async () => {
  for (const f of data.faucets) await access(new URL(`../public/faucets/nouns/${f.slug}.svg`, import.meta.url));
});

test("sign-up posts to the #supreme-one loom line and never sends or spends", () => {
  assert.match(script, /https:\/\/pointcast\.xyz\/api\/loom/);
  assert.match(script, /"#supreme-one"/);
  assert.doesNotMatch(script, /signAndSendTransaction|sendTransaction|signTransaction/);
  assert.match(script, /this moves nothing\./);
  assert.match(page, /never see your keys/);
});

test("text goes in as text, not HTML", () => {
  assert.doesNotMatch(script, /innerHTML|insertAdjacentHTML|document\.write/);
});

const wall = await readFile(new URL("../public/faucets/index.html", import.meta.url), "utf8");
const special = await readFile(new URL("../public/special/index.html", import.meta.url), "utf8");

test("the faucets page tells the three chains apart, and never keeps a key", () => {
  const src = wall.match(/function kind\(s\)\{return [\s\S]*?'bad'\}/)[0];
  const kind = new Function(`${src};return kind`)();
  assert.equal(kind("0x00000000000000000000000000000000000000a1"), "eth");
  assert.equal(kind("tz1Yx6cVjG8KF3Q1a96GDx9QeSdKJ18C88HN"), "tez");
  assert.equal(kind("GTyoNE5qxRov55ibE4z6Gd9yvztVcb4PUNhnETcwHHpF"), "sol");
  assert.equal(kind(`0x${"ab".repeat(32)}`), "secret");
  assert.equal(kind("ab".repeat(32)), "secret");
  assert.equal(kind("one two three four five six seven eight nine ten eleven twelve"), "secret");
  assert.equal(kind("0x123"), "bad");
  assert.doesNotMatch(wall, /location\.href\s*=\s*[^;]*\?/, "an address never goes in a link");
});

test("anybody opening the special moves the hello line along, because the page tells people they can close it", () => {
  assert.match(special, /you can close this/); assert.equal(special.split("fetch(DOOR)").length - 1, 1); assert.match(special, /if\(!document\.hidden\)fetch\(DOOR\)\.catch\(\(\)=>\{\}\);/);
});
test("the special sends ethereum to our own faucet, and says the same number the faucet does", () => {
  assert.match(special, /https:\/\/pointcast\.xyz\/api\/faucet\/hello\/door/);
  assert.match(special, /250 hello/);
  assert.match(special, /0x1fda96405dd8ee22631abcf4f61282eae802012f/);
  for (const k of ["eth", "ethway", "ethway2", "ethline", "ethline2", "ethdone", "ethdone2", "ethhad2", "ethshare", "e9", "e10", "eslow", "etoday", "edry", "ebusy", "eclosed", "nw", "sp1", "sp2", "q5", "a5"]) assert.equal(special.match(new RegExp(`[,{]${k}:'`, "g"))?.length, 2, `${k} in both languages`);
});
