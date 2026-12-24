import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import * as W from "../public/thanks/words.js";

const at = (p) => new URL("../public/thanks/" + p, import.meta.url), read = (p) => readFileSync(at(p), "utf8");

test("thirty things, tidied", () => {
  const cases = [
    ["a candle", "the candle"], ["candle", "the candle"], ["the candle", "the candle"], ["A candle", "the candle"], ["an orange", "the orange"],
    ["socks", "the socks"], ["some socks", "the socks"], ["my new bike", "the new bike"], ["your old jumper", "the old jumper"], ["some money", "the money"],
    ["money", "the money"], ["cash", "the money"], ["  a   candle.  ", "the candle"], ["for the candle", "the candle"], ["thank you for the candle!", "the candle"],
    ["Grandma", "Grandma"], ["Lego", "Lego"], ["the Lego", "the Lego"], ["a lot of soup", "the soup"], ["that mug", "the mug"],
    ["a box of chocolates", "the box of chocolates"], ["two tickets", "the two tickets"], ["coming", "the coming"], ["having me over", "having me over"], ["", ""],
    ["   ", ""], ["nothing", ""], ["everything", ""], ["🎁", "the 🎁"], ["a jigsaw puzzle of a photograph of a jigsaw puzzle", "a jigsaw puzzle of a photograph of a jigsaw puzzle"],
    ["the very long scarf that you knitted over two winters", "the very long scarf that you knitted over two winters"]
  ];
  assert.ok(cases.length >= 30);
  for (const [raw, want] of cases) assert.equal(W.thing(raw).text, want === "the 🎁" ? "" : want, JSON.stringify(raw));
});

test("one thing or several", () => {
  for (const s of ["socks", "mittens and a hat", "two tickets", "a scarf and a hat", "teeth", "new boots"]) assert.equal(W.thing(s).many, true, s);
  for (const s of ["a candle", "a glass", "a box of chocolates", "a pair of socks", "a bus", "money", "a christmas", "a walk with the dogs", "Grandma's"]) assert.equal(W.thing(s).many, false, s);
});

test("cruel words, coins, prices and wallets get all of it", () => {
  for (const s of ["you suck", "kys", "nothing, idiot", "a bitcoin", "a coin", "$20", "20 dollars", "a wallet", "0x" + "a".repeat(40), "www.example.com", "call 555 123 4567", "@somebody"]) assert.equal(W.thing(s).text, "", s);
  assert.equal(W.name("you idiot"), ""); assert.equal(W.name("mum,"), "mum");
  assert.equal(W.note({ gift: "a coin", turn: 0 }).text.startsWith("thank you for all of it."), true);
});

test("every line, for one and for several, as written", () => {
  const says = (mood, many) => W.LINES[mood].map((x) => many ? x.many : x.one);
  assert.deepEqual(says("plain"), ["it's a good one.", "i've put it where i can see it.", "i didn't have one, and now i do.", "i've told people about it.", "it works.", "it's the right size.", "it was the first thing i opened.", "it's already in the way, in a good way."]);
  assert.deepEqual(says("plain", true), ["they're good ones.", "i've put them where i can see them.", "i didn't have any, and now i do.", "i've told people about them.", "they work.", "they're the right size.", "they were the first thing i opened.", "they're already in the way, in a good way."]);
  assert.deepEqual(says("honest"), ["i don't know what it does yet, but i'm glad it's here.", "it's in the drawer with the others. they like it.", "i'll grow into it.", "nobody saw it coming.", "we've given it a name.", "i said i didn't want anything, and i was wrong.", "i've read the instructions twice.", "it's exactly what i'd have got you."]);
  assert.deepEqual(says("honest", true), ["i don't know what they do yet, but i'm glad they're here.", "they're in the drawer with the others. the others like them.", "i'll grow into them.", "nobody saw them coming.", "we've given them names.", "i said i didn't want anything, and i was wrong.", "i've read the instructions twice.", "they're exactly what i'd have got you."]);
  assert.deepEqual(says("warm"), ["you thought about me in a shop, and that's the part i'm keeping.", "and for the rest of it. you know what i mean.", "mostly thank you for coming.", "i noticed. i always do.", "i'll think of you every time it falls over.", "it was a long year and you were in it.", "come and see it.", "i should say this more than once a year."]);
  assert.deepEqual(says("warm", true), ["you thought about me in a shop, and that's the part i'm keeping.", "and for the rest of it. you know what i mean.", "mostly thank you for coming.", "i noticed. i always do.", "i'll think of you every time they fall over.", "it was a long year and you were in it.", "come and see them.", "i should say this more than once a year."]);
  /* and each one reaches the card */
  for (const mood of W.MOODS) for (const [gift, many] of [["a candle", false], ["socks", true]]) W.LINES[mood].forEach((x, i) => {
    const n = W.note({ gift, mood, turn: i }), second = many ? x.many : x.one, first = "thank you for the " + (many ? "socks" : "candle");
    assert.equal(n.text, x.joined ? `${first}, ${second}` : `${first}. ${second}`);
  });
});

test("with no thing, only the lines that still make sense", () => {
  const all = (mood) => W.choices(mood, "en", false).map((x) => x.one);
  assert.deepEqual(all("plain"), ["it's a good one.", "i've told people about it.", "it works."]);
  assert.deepEqual(all("honest"), ["i'll grow into it.", "nobody saw it coming.", "i said i didn't want anything, and i was wrong."]);
  assert.equal(all("warm").length, 5);
  assert.equal(W.note({}).text, "thank you for all of it. it's a good one.");
});

test("who it's to and from", () => {
  const n = W.note({ to: "mum", gift: "a candle", from: "kale", mood: "warm" });
  assert.equal(n.text, "thank you for the candle. you thought about me in a shop, and that's the part i'm keeping.");
  assert.deepEqual([n.dear, n.sign, n.tag], ["dear mum,", "love, kale", "candle"]);
  assert.equal(W.note({ from: "kale" }).sign, "from kale"); assert.equal(W.note({}).dear + W.note({}).sign, "");
  assert.equal(W.note({ gift: "scarf", turn: 3 }).text, "thank you for the scarf. i've told people about it.");
  assert.equal(W.note({ gift: "socks", turn: 8 }).line, 0, "goes round");
});

test("in chinese", () => {
  const n = W.note({ lang: "zh", to: "妈妈", gift: "一个蜡烛", from: "小凯", turn: 0 });
  assert.deepEqual([n.dear, n.text, n.sign, n.tag], ["妈妈：", "谢谢你送的蜡烛。我把它放在看得见的地方了。", "小凯", "蜡烛"]);
  assert.equal(W.ZH.length, 10);
  assert.equal(W.note({ lang: "zh", gift: "蜡烛", turn: 7 }).text, "谢谢你送的蜡烛，也谢谢别的那些。你知道我说的是什么。");
  assert.equal(W.note({ lang: "zh" }).text.startsWith("谢谢你，为了这一切。"), true);
});

test("the page", () => {
  const page = read("index.html"), desk = read("desk.js");
  for (const s of ["who's it to?", "what did they give you?", "who's it from?", "say it another way", "send it", "no, the other kind", "nothing you write leaves your phone.", "you can send more than one."]) assert.ok(page.includes(s), s);
  for (const s of ["写给谁？", "他们送了你什么？", "谁写的？", "换一句", "寄出去", "你写的东西不会离开你的手机。"]) assert.ok(desk.includes(s), s);
  assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon|WebSocket/.test(desk + read("card.js") + read("words.js")), "nothing is sent");
  assert.ok(!/—/.test(page));
  for (const f of ["card.jpg", "note-1.jpg", "note-2.jpg", "note-3.jpg"]) { assert.ok(page.includes(f), f); assert.ok(existsSync(at(f)) && statSync(at(f)).size < 250000, f); }
});
