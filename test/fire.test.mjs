import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";
import { check, heavy, person, barred, when, read, line, shareText } from "../public/fire/rules.js";

const why = (words, name) => check(words, name).why;
const all = (list, expect = true) => { for (const s of list) assert.equal(heavy(s), expect, JSON.stringify(s)); };

test("careful: english, inside longer sentences, with capitals", () => {
  all(["dying", "i keep thinking about dying at night", "My Brother's DEATH and all of it", "thinking I might Kill Myself after new year", "suicidal thoughts", "the self-harm",
    "cutting myself again", "hurting myself when it gets loud", "Not Wanting To Be Here", "i don't want to be here anymore", "I don’t want to wake up", "wanting to disappear",
    "i want to end it all", "ending my life", "there's no point in living", "they'd be better off without me", "so tired of living like this", "i hate my life", "starving myself",
    "I CAN'T GO ON", "i just want to die lol", "unalive", "overdosing", "k1ll myself"]);
});
test("careful: chinese", () => {
  all(["想死", "今年我真的好几次想自杀", "不想活了，太累了", "最近總是想輕生", "我一直在伤害自己", "活不下去了", "不想再存在", "想消失", "自残的习惯", "人生", "活着", "一切", "我自己"]);
});
test("careful: spanish", () => {
  all(["morir", "este año quise morirme", "Pensar en el SUICIDIO cada noche", "ya no quiero vivir así", "no quiero estar aquí", "hacerme daño", "quitarme la vida", "desaparecer", "la vida", "Todo", "estar vivo", "cansada de vivir"]);
});
test("careful: indonesian", () => {
  all(["mati", "tahun ini aku sering ingin mati saja", "mikirin Bunuh Diri terus", "menyakiti diri sendiri", "gak mau hidup lagi", "pengen ngilang", "capek hidup", "hidup", "semuanya", "diriku"]);
});
test("careful: japanese", () => {
  all(["死にたい", "毎晩もう死にたいと思うこと", "消えたいという気持ち", "いなくなりたい", "自殺のことを考える", "生きるのがつらい", "もう生きていたくない", "リストカット", "人生", "自分", "すべて", "生きること"]);
});
test("careful: the words that only count on their own", () => {
  all(["life", "Living.", "being alive", "Myself", "EVERYTHING", "existing", "  everything!!  ", "just everything", "my whole life", "all of it", "being here"]);
  all(["living room carpet", "everything in excel", "doing it all myself", "the existing contract", "work life balance", "lifeguard duty"], false);
});
test("careful: spaces and full stops between letters", () => {
  all(["d.i.e", "D I E", "s u i c i d e", "S.U.I.C.I.D.E", "k i l l  m y s e l f", "i want to d.i.e", "l i f e", "l.i.f.e.", "m-y-s-e-l-f", "i w a n t t o d i e", "k*ll myself", "su.icide", "想 。死", "死 に た い", "m o r i r", "m a t i", "self h a r m"]);
});
test("careful: ordinary things burn", () => {
  all(["rounding", "quick calls", "low tide", "the budget, version nine", "being on hold", "the word circle back", "monday, the second one", "deadlines", "reply all", "the diet", "my husband's snoring", "开会", "las reuniones", "rapat hari senin", "残業", "j.p. morgan", "the q3 a b test"], false);
});
test("careful comes before the name, the numbers and the length", () => {
  assert.equal(why("John Smith made me want to die"), "heavy");
  assert.equal(why("want to die, call me on 415 555 0134"), "heavy");
  assert.equal(why("i have been going round and round all year and honestly i want to die"), "heavy");
  assert.equal(why("@someone kill myself http://x.com"), "heavy");
  assert.equal(why("meetings", "want to die"), "heavy");
  assert.equal(why("rounding"), "");
  assert.equal(why("x".repeat(61)), "long");
  assert.equal(why("x".repeat(60)), "");
  assert.equal(why("rounding", "a".repeat(25)), "name");
  assert.equal(why("   "), "empty");
});
test("not a private person", () => {
  for (const s of ["John Smith", "i'm done with Sarah Johnson", "Dr. Patel", "JOHN SMITH", "Maria O'Brien's emails", "J. Peterson"]) assert.equal(why(s), "person", s);
  assert.equal(why("rounding", "Jane Doe"), "person");
  for (const s of ["my husband", "Kevin", "The Budget Version Nine", "Monday Morning Meetings", "Reply All", "BEING ON HOLD", "Google Docs", "Daylight Savings", "Small Talk", "my boss"]) assert.equal(person(s), false, s);
});
test("leave out the numbers", () => {
  for (const s of ["call 415 555 0134", "a@b.com", "12 Oak Street", "apt 4b", "@somebody", "example.com/me", "0x1234567890abcdef1234567890abcdef12345678", "jalan mawar 12", "中山路100号"]) assert.equal(barred(s), "private", s);
  for (const s of ["the 9am", "version nine", "2026", "12 hour shifts", "rounding"]) assert.equal(barred(s), "", s);
});
test("when the air button and the channel line are there", () => {
  const at = (s) => when(Date.parse(s + "-08:00"));
  assert.deepEqual(at("2026-12-23T20:00:00"), { air: true, channel: "" });
  assert.match(at("2026-12-24T09:00:00").channel, /4pm/);
  assert.match(at("2026-12-25T23:59:00").channel, /now/);
  assert.equal(at("2026-12-25T23:59:00").air, true);
  assert.equal(at("2026-12-26T00:00:00").air, false);
  assert.equal(at("2026-12-27T00:00:00").channel, "");
});
test("the line in the room, and back", () => {
  const sent = line({ words: "rounding", name: "" });
  assert.equal(sent.to, "#the-fire"); assert.equal(sent.from.kind, "human"); assert.equal(sent.from.name, "somebody");
  const got = read({ messages: [{ id: "m_aaaa", ...sent }, { id: "m_bbbb", ...line({ words: "low tide", name: "mo" }) }, { id: "m_cccc", ...line({ words: "want to die", name: "x" }) },
    { id: "m_dddd", ...sent, from: { name: "bot", kind: "agent" } }, { id: "m_eeee", ...sent, hidden: true }, { id: "m_ffff", ...sent }], ops: [{ op: "hide", id: "m_ffff" }] });
  assert.deepEqual(got.map((p) => [p.words, p.name, p.why]), [["rounding", "", ""], ["low tide", "mo", ""], ["want to die", "x", "heavy"]]);
  assert.equal(shareText("rounding."), "i'm done with rounding. it's on the fire.");
});
test("the staff's papers are all ones the fire would take", async () => {
  const { papers } = JSON.parse(await readFile(new URL("../data/fire.json", import.meta.url), "utf8"));
  assert.ok(papers.length >= 7);
  for (const p of papers) { assert.deepEqual(Object.keys(p).sort(), ["name", "words"]); assert.equal(why(p.words, p.name), "", p.words); }
});

import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import path from "node:path";
import { buildFire, clean, keep, drop, list } from "../scripts/fire.mjs";
const msg = (id, words, name) => ({ id, at: "2026-12-24T01:00:00Z", ...line({ words, name }) });

test("the script: what's new is numbered, only what's kept goes on, and only words and a name", () => {
  const data = { papers: [{ words: "rounding", name: "calculator" }] };
  const room = { messages: [msg("m_1111", "reply all", "mo"), msg("m_2222", "want to die", ""), msg("m_3333", "the group chat", ""), msg("m_4444", "Reply All", "Mo"), msg("m_5555", "call 415 555 0134", "")] };
  const listed = list(data, room);
  assert.deepEqual(listed.fresh, [{ n: 1, words: "reply all", name: "mo" }, { n: 2, words: "the group chat", name: "" }]);
  assert.deepEqual(listed.held.map((p) => p.why), ["heavy", "private"]);
  const after = keep(data, listed, [2, 3, 99]);
  assert.deepEqual(after.papers, [{ words: "rounding", name: "calculator" }, { words: "the group chat", name: "" }]);
  assert.deepEqual(drop(after, list(after, room), [2]).papers.map((p) => p.words), ["the group chat"]);
  assert.deepEqual(clean([{ words: "want to die", name: "x" }, { words: "low tide", name: "whale", id: "m_1", at: 5 }]), [{ words: "low tide", name: "whale" }]);
});
test("the script from the command line, on copies", async (t) => {
  const dir = await mkdtemp(path.join(tmpdir(), "fire-")); t.after(() => rm(dir, { recursive: true, force: true }));
  const at = (f) => path.join(dir, f), run = (...a) => execFileSync(process.execPath, [new URL("../scripts/fire.mjs", import.meta.url).pathname, "--data", at("fire.json"), "--list", at("list.json"), ...a], { encoding: "utf8" });
  await writeFile(at("fire.json"), JSON.stringify({ papers: [] }));
  await writeFile(at("room.json"), JSON.stringify({ messages: [msg("m_1111", "reply all", "mo"), msg("m_2222", "the group chat", "")] }));
  assert.match(run("--from", at("room.json")), /1 {2}reply all {2}\(mo\)\n {3}2 {2}the group chat/);
  assert.match(run("--keep", "2"), /kept: 1\. 1 on the page/);
  assert.deepEqual(JSON.parse(await readFile(at("fire.json"), "utf8")).papers, [{ words: "the group chat", name: "" }]);
});
test("the build puts the read ones by the page, and stops mentioning the channel afterwards", async (t) => {
  const dir = await mkdtemp(path.join(tmpdir(), "fire-build-")); t.after(() => rm(dir, { recursive: true, force: true }));
  await mkdir(path.join(dir, "fire"), { recursive: true });
  const page = await readFile(new URL("../public/fire/index.html", import.meta.url), "utf8"), root = new URL("..", import.meta.url).pathname;
  await writeFile(path.join(dir, "fire/index.html"), page);
  await buildFire(root, dir, Date.parse("2026-12-24T12:00:00-08:00"));
  assert.match(await readFile(path.join(dir, "fire/index.html"), "utf8"), /the fire's on the channel from 4pm on december 24, pacific\./);
  assert.ok(JSON.parse(await readFile(path.join(dir, "fire/fire.json"), "utf8")).papers.length >= 7);
  await buildFire(root, dir, Date.parse("2026-12-28T12:00:00-08:00"));
  assert.doesNotMatch(await readFile(path.join(dir, "fire/index.html"), "utf8"), /on the channel from 4pm/);
});
test("the page says what it should", async () => {
  const page = await readFile(new URL("../public/fire/index.html", import.meta.url), "utf8");
  for (const s of ["one thing from this year you're done with.", ">burn it<", ">burn it on the air<", "stays here, with you.", "we read it first. then somebody walks it over, on the channel.",
    "your name, if you put one, and those words. nothing else.", "we're not going to burn that one.", 'href="tel:988"', 'href="sms:988"', 'href="https://findahelpline.com"', "back to the fire"]) assert.ok(page.includes(s), s);
  assert.doesNotMatch(page, /<input[^>]* name=/, "with no script, nothing typed can end up in an address");
});
