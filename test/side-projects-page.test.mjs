import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFile, stat } from "node:fs/promises";
const read = (p) => readFile(new URL("../public/" + p, import.meta.url), "utf8"), html = await read("side-projects/index.html"), js = await read("side-projects/side.js"), words = await read("side-projects/words.js");
const box = { window: {} }; vm.runInNewContext(words, box); const S = box.window.SIDE;

test("there really are 32,768 of them, and each list has 32 different things in it", () => {
  for (const k of ["what", "who", "how"]) { assert.equal(S[k].length, 32); assert.equal(new Set(S[k]).size, 32); }
  assert.equal(S.what.length * S.who.length * S.how.length, 32768); assert.match(html, /32,768 side projects/); assert.match(js, /only 32,668 to go/);
  assert.ok(S.what.every((w) => /^an? /.test(w)) && S.who.every((w) => /^for /.test(w)));
});
test("it says it doesn't take money and there's nothing to win, and there's no coin on it", () => {
  assert.match(html, /It doesn’t take money\. There’s no coin, no account and nothing to win/); assert.doesNotMatch(html + js + words, /[1-9A-HJ-NP-Za-km-z]{43,44}(?![\w+/=])|\$[A-Z]{3,}|\bbuy\b|jackpot|\bbet\b|\bspin\b(?!\))[^,)]* to win/i);
});
test("the machine writes words as text, keeps what you like on your own device and asks nobody for anything", () => {
  assert.doesNotMatch(js, /innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval\(|fetch\(|sendBeacon|cookie|https?:/); assert.match(js, /textContent/); assert.match(html, /kept on this device and we can’t see them/);
});
test("it's on the links page, and what it needs is there and isn't heavy", async () => {
  assert.match(await read("links/index.html"), /href="\.\.\/side-projects\/"/);
  for (const [f, most] of [["row.mp4", 1.6e6], ["row.jpg", 2e5], ["card.jpg", 4e5], ["noun.png", 5e3], ["side.css", 2e4]]) { const z = (await stat(new URL("../public/side-projects/" + f, import.meta.url))).size; assert.ok(z > 300 && z < most, `${f} is ${z}`); }
});
