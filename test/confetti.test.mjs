import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { COIN, real, away, pump, show } from "../public/confetti/coin.js";
import { far, told, done } from "../public/confetti/hat.js";
import { HOME, ROOM, MOST, LINES, words, total, wave, across, next, wait, post, n } from "../public/confetti/tally.js";

const dir = new URL("../public/confetti/", import.meta.url), text = (f) => readFileSync(new URL(f, dir), "utf8"), page = text("index.html"), world = JSON.parse(readFileSync(new URL("../public/2027/world.json", import.meta.url), "utf8"));
const m = (id, body, kind = "human") => ({ id, body, from: { kind } });

test("he counts what people leave, and nobody can leave more than a sackful", () => {
  assert.equal(words(156), "confetti: 156\n" + HOME); assert.equal(words(9e9), `confetti: ${MOST}\n${HOME}`); assert.equal(words(0), "confetti: 1\n" + HOME);
  assert.deepEqual(total([m("a", words(100)), m("b", words(26)), m("b", words(26)), m("c", "confetti: 999999"), m("d", "hello"), m("e", words(50), "agent"), null]), { sum: 126, who: 2 }); assert.deepEqual(total(undefined), { sum: 0, who: 0 }); assert.equal(ROOM, "#confetti-street");
});

test("where it lands goes down the line, and nothing else", () => {
  assert.equal(wave(0), "c00"); assert.equal(wave(.537), "c53"); assert.equal(wave(7), "c99"); assert.equal(across("c53"), .535); for (const e of ["", "c5", "c123", "aye", null]) assert.equal(across(e), null);
});

test("the next midnight comes from the office's own list", () => {
  const z = next(world, Date.UTC(2026, 11, 31, 23, 59)); assert.equal(z.at, Date.UTC(2027, 0, 1)); assert.ok(z.place.length > 2); assert.equal(next(world, Date.UTC(2027, 0, 2)), null); assert.equal(wait(1000), "in a minute"); assert.equal(wait(43 * 60000), "in 43 minutes"); assert.equal(wait(61 * 60000), "in 1 hour and 1 minute"); assert.equal(wait(120 * 60000), "in 2 hours");
  assert.equal(n(1234567), "1,234,567"); assert.ok(decodeURIComponent(post(1)).includes("i threw 1 bit of confetti")); for (const l of LINES) assert.ok(l.length < 34 && !/[\u2014\u2013]/.test(l), l);
});

test("the page", () => {
  const js = ["confetti.js", "coin.js", "street.js", "line.js", "sound.js", "tally.js", "hat.js"].map(text).join("\n"); assert.equal(page.match(/<h1/g).length, 1); assert.doesNotMatch(page + js, /—|<script>|style="|onclick|\bmouse\b/); for (const s of ["Toulouse-Lautrec", "1894", "334252", "187 New York sanitation workers", "say thanks", "not part of Nouns DAO"]) assert.ok(page.includes(s), s);
  assert.match(text("confetti.css"), /overflow-x:clip/); assert.match(js, /prefers-reduced-motion/); assert.doesNotMatch(js, /innerHTML/); assert.deepEqual(readdirSync(dir).sort(), ["2027", "card.jpg", "coin.js", "confetti.css", "confetti.js", "crew", "dex", "fomo", "go.css", "go.js", "hat.js", "index.html", "line.js", "poster.webp", "pump", "sound.js", "street.js", "tally.js", "the-click.jpg", "the-click.mp4", "yours"]); assert.ok(statSync(new URL("poster.webp", dir)).size < 165000);
});

test("the coin only shows once it's real, and the money part isn't for everybody", () => {
  const box = () => { const e = {}; return (id) => e[id] ||= { hidden: true, textContent: "", href: "", addEventListener() {} }; }, A = "8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UKu"; assert.ok(COIN === "" || real(COIN));
  let $ = box(); assert.equal(show($, "", "America/New_York"), false); assert.equal($("coin").hidden, true); $ = box(); assert.equal(show($, A, "America/New_York"), true); assert.equal($("how").hidden, false); assert.equal($("address").textContent, A); assert.equal($("pump").href, pump(A)); assert.equal($("tocoin").hidden, false);
  for (const z of ["Europe/London", "Europe/Jersey", "Asia/Shanghai", "Asia/Urumqi"]) { assert.ok(away(z), z); $ = box(); show($, A, z); assert.equal($("coin").hidden, false); assert.equal($("how").hidden, true); assert.equal($("notyou").hidden, false); assert.equal($("address").textContent, ""); assert.equal($("tocoin").hidden, true); }
  /* whoever comes to check the address is told where it is before they have to scroll, and the ends match */ const top = page.slice(0, page.indexOf("He’ll count it in the morning")); assert.ok(top.includes('id="tocoin"') && top.includes('href="#address"')); assert.ok(top.includes(`starts ${COIN.slice(0, 4)} and ends ${COIN.slice(-4)}`)); for (const z of ["Asia/Hong_Kong", "Asia/Taipei", "Europe/Dublin", ""]) assert.ok(!away(z), z);
  const coin = page.slice(page.indexOf('<section id="coin" hidden>'), page.indexOf('class="small"')); for (const s of ["We made it, we hold some, and it promises nothing", "You can lose everything you put in", "over 18", "We’re not telling you to", "more than $20 worth", "pennies or nothing", "不面向中国大陆居民", 'href="/phantom/"']) assert.ok(coin.includes(s), s); assert.doesNotMatch(coin, /\b(moon|gains?|profits?|returns?|earn|guarantee\w*|don.t miss|hurry|early|cheap)\b|100x|!/i);
});

test("his hat comes down as it fills up, and nobody's told to help", () => {
  assert.equal(far(0), 0); assert.equal(far(2500), .5); assert.equal(far(9e9), 1); assert.equal(far(NaN), 0); assert.equal(told(199.44), "$199 so far, out of about $5,000."); assert.equal(told(4800), "He’s there. The hat’s his to keep."); assert.ok(!done(4000));
  const how = page.slice(page.indexOf('<div id="how" hidden>'), page.indexOf("</section>")); for (const s of ["He’d like to graduate", "about 85 SOL", "Nobody has to help", "A hat doesn’t make a coin worth anything", "go to nothing anyway"]) assert.ok(how.includes(s), s); assert.ok(page.indexOf("We made it, we hold some") < page.indexOf("He’d like to graduate"));
});

test("the film we paid for says who made it, that it's paid, and what it's paid in", () => {
  const i = page.indexOf('<video id="click"'), part = page.slice(i, page.indexOf("</p>", i)); assert.ok(i > 0); assert.match(part, /preload="none"/); assert.match(part, /@etherarchives/); assert.match(part, /It’s a paid job, and the pay is in Confetti, which is our own coin\./); assert.doesNotMatch(part, /\bbuy\b|\$\d|\d+ million/i);
});
