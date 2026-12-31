import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { MOST, ROOM, COINS, SAY, TAKEN, kind, sol, order, guest, read, left, aside, whose } from "../public/bag/rules.js";
import { COIN } from "../public/confetti/coin.js";
const dir = new URL("../public/bag/", import.meta.url), text = (f) => readFileSync(new URL(f, dir), "utf8"), page = text("index.html"), A = "So11111111111111111111111111111111111111112", B = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v", C = "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN";
const m = (seq, body, name = "somebody at the curb So11", k = "human") => ({ seq, body, from: { name, kind: k } });

test("it takes an address and nothing else, and a password never leaves the box", () => {
  for (const a of [A, B, C]) { assert.ok(sol(a)); assert.equal(kind(` ${a} `), "ok"); } assert.equal(kind(""), ""); assert.equal(kind("hello"), "bad"); assert.equal(kind("1".repeat(33)), "bad"); assert.equal(kind("mike.sol"), "name"); assert.equal(kind("0x" + "a".repeat(40)), "other"); assert.equal(kind("tz1PTUzbDzkddTh2uXMuxrGtRL6ty8aoeysY"), "other"); assert.equal(COINS[0], COIN); for (const c of COINS) assert.equal(kind(c), "coin");
  assert.equal(kind("5".repeat(88)), "secret"); assert.equal(kind("a".repeat(64)), "secret"); assert.equal(kind("[12,34,56,78,90,12,34,56,78,90,12,34,56,78,90,12,34,56,78,90,1,2]"), "secret"); assert.equal(kind("apple river stone cloud table green horse window paper light sugar mango"), "secret"); for (const k of ["secret", "other", "coin", "name", "bad", "had", "gone", "busy"]) assert.ok(SAY[k] && !/[!\u2014]/.test(SAY[k]), k); assert.match(text("bag.js"), /=== "secret"\) \{ \$\("address"\)\.value = ""/);
});

test("one each, a hundred in all, and only the wallet can say it's been sent", () => {
  assert.equal(MOST, 100); assert.equal(ROOM, "#confetti-bags"); assert.equal(order(A), `bag: ${A}`); assert.equal(guest(A), "somebody at the curb So11"); const tx = "https://solscan.io/tx/" + "4".repeat(88);
  let r = read([m(3, order(B)), m(1, order(A)), m(2, order(A)), m(4, "bag: nonsense"), m(5, "hello"), null]); assert.deepEqual(r.who, [A, B]); assert.equal(r.left, 98); assert.equal(r.sent.size, 0);
  r = read([m(1, order(A)), m(2, order(B)), m(3, `sent ${A} ${tx}`), m(4, `sent ${B} ${tx}`, "Office Noun wallet", "agent"), m(5, `sent ${A} https://solscan.io.evil.com/tx/${"4".repeat(88)}`, "Office Noun wallet", "agent")]); assert.equal(r.sent.has(A), false); assert.equal(r.sent.get(B), "4".repeat(88)); assert.deepEqual(read(undefined).who, []); assert.equal(left(87), "87 bags left"); assert.equal(left(1), "One bag left"); assert.equal(left(0), "Every bag’s gone"); assert.equal(new Set(TAKEN).size, 100);
});

test("you can send one to somebody, and their name never reaches us", () => {
  const u = aside(" Kenzo ", "Mike"); assert.equal(u, "https://officenoun.xyz/bag/#Kenzo~Mike"); assert.deepEqual(whose(new URL(u).hash), { name: "Kenzo", from: "Mike" }); assert.deepEqual(whose(new URL(aside("José María", "")).hash), { name: "José María", from: "" }); assert.equal(aside("", "Mike"), ""); assert.equal(whose(""), null); assert.equal(whose("#%E0%A4%A"), null); assert.equal(aside(A, ""), ""); assert.equal(aside("https://evil.example", ""), ""); assert.ok(whose("#" + "a".repeat(300)).name.length <= 30);
  const js = text("bag.js"); assert.match(js, /a === mine/); assert.match(js, /a-bag-given/); assert.match(js, /kind\(\$\("theirs"\)\.value\) === "secret"/); for (const k of ["same", "theirs", "off", "whose"]) assert.ok(SAY[k] && !/[!\u2014]/.test(SAY[k]), k); assert.ok(page.includes("we never see them")); assert.doesNotMatch(js, /order\([^a)]/);
});

test("the page says what's in it, whose it is and what it isn't", () => {
  for (const s of ["2,027", "One", "Two cents", "We made both of them and we hold some of both, and they promise nothing", "about two and a half cents", "over 18", "不面向中国大陆居民", "Nobody should have it, and that includes us", "not part of Nouns DAO", "nothing to sign"]) assert.ok(page.includes(s), s); assert.equal(page.match(/<h1/g).length, 1);
  const js = ["bag.js", "draw.js", "rules.js"].map(text).join("\n"); assert.doesNotMatch(page + js, /\u2014|<script>|style="|onclick|innerHTML/); assert.doesNotMatch(page, /\b(moon|gains?|profits?|earn|guarantee\w*|hurry|don.t miss)\b|100x|!(?!doctype)/i); assert.match(js, /away\(/); assert.match(js, /prefers-reduced-motion/); assert.deepEqual(readdirSync(dir).sort(), ["bag.css", "bag.js", "card.jpg", "draw.js", "index.html", "rules.js"]);
});
