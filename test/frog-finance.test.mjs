import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { CANDLES, MINT, POOL, START, END, FIRST, GOAL, rows, latest, say, final, money, clock, left, done, needs, every } from "../public/frog-finance/feed.js";
import { COIN } from "../public/confetti/coin.js";

const dir = new URL("../public/frog-finance/", import.meta.url), text = (f) => readFileSync(new URL(f, dir), "utf8"), page = text("index.html"), c = (n, price, usd) => [START + n * 900, price, price, price, price / 1e9, usd];

test("it's the coin we made, and the sums are right", () => {
  assert.equal(MINT, COIN); assert.ok(CANDLES.includes(POOL) && CANDLES.includes("aggregate=15")); assert.equal(clock(START), "9:15 AM"); assert.equal(left(END - 3661), "1:01:01"); assert.equal(left(END + 9), "0:00:00");
  assert.equal(done(FIRST), 0); assert.equal(done(FIRST * 2), 1); assert.equal(done(FIRST * 1.99), 0); assert.equal(done(10), 0); assert.equal(needs(FIRST), 19); assert.equal(needs(GOAL), 0); assert.ok(FIRST * 2 ** 19 < GOAL && FIRST * 2 ** 20 > GOAL); assert.equal(Math.round(every(FIRST, START + 2700)), 44);
  assert.equal(money(1795), "$1,795"); assert.equal(money(2.4e6), "$2.4 million"); assert.equal(money(1e9), "$1.00 billion"); assert.equal(money(0), "nothing");
});

test("a line for every fifteen minutes, quiet ones too, and none before they're over", () => {
  assert.equal(rows([], START + 899).length, 0); assert.equal(rows([], START + 900).length, 1); const r = rows([c(0, 1795, 117), c(3, 3700, 900), c(5, 1200, 50)], START + 900 * 6 + 10);
  assert.deepEqual(r.map((x) => Math.round(x.v)), [1795, 1795, 1795, 3700, 3700, 1200]); assert.match(say(r[0]), /which was ours/); assert.match(say(r[1]), /^(No trades|Nobody|Unchanged|Nothing|Flat)/); assert.match(say(r[3]), /^It doubled\. That’s 1 so far, with 18 to go/); assert.match(say(r[5]), /^Down 68% on \$50 of trading/);
  assert.equal(rows([], END + 9e5).length, (END - START) / 900); assert.equal(Math.round(latest([c(0, 1795, 1), c(4, 1600, 1)], START + 9000)), 1600); assert.equal(latest("no", START), FIRST); assert.match(final(FIRST), /no doublings out of the 19/); assert.match(final(FIRST * 2.5), /one doubling/); assert.match(final(2e9), /It got there/);
});

test("it says whose coin it is before it says anything else about it, and never tells anybody to get some", () => {
  const js = ["feed.js", "frog.js", "park.js"].map(text).join("\n"), lines = Array.from({ length: 60 }, (_, n) => [say({ n, v: 100, was: 100, traded: 0 }), say({ n: n + 1, v: 105, was: 100, traded: 9 }), say({ n: n + 1, v: 95, was: 100, traded: 9 })]).flat().join(" ");
  for (const s of ["It’s our own coin.", "We made it, we hold some, and it promises nothing", "you can lose everything you put in", "we’re not telling you to buy any", "It isn’t money that’s in there", "not part of Nouns DAO or of any real newspaper", "GeckoTerminal"]) assert.ok(page.includes(s), s); assert.ok(page.indexOf("It’s our own coin.") < page.indexOf('class="board"'));
  assert.doesNotMatch(lines, /\b(moon|gains?|profits?|returns?|earn|guarantee\w*|hurry|cheap|will (?:go|rise|hit))\b|100x|!/i); assert.doesNotMatch(page + js, /\u2014|<script>|style="|onclick|innerHTML/); assert.equal(page.match(/<h1/g).length, 1); assert.match(text("frog.css"), /overflow-x:clip/);
  assert.deepEqual(readdirSync(dir).sort(), ["card.jpg", "feed.js", "fonts.txt", "frog.css", "frog.js", "index.html", "park.js", "pond.woff2", "strong.woff2", "text.woff2"]); assert.match(text("fonts.txt"), /Playfair Display Black with its name changed/);
});
