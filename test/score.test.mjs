import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import {
  classifyCrewMessage,
  computeCrewStats,
  computeVoiceStatsFromMessages,
  checkScore,
  FORBIDDEN_PROMO
} from "../scripts/score.mjs";
import * as L from "../public/score/score-logic.js";

const read = (rel) => readFileSync(new URL(rel, import.meta.url), "utf8");
const readBuf = (rel) => readFileSync(new URL(rel, import.meta.url));

test("scripts/score.mjs computes exact counts and timings from fixtures", () => {
  const fixture = {
    messages: [
      { id: "m1", seq: 793, at: "2026-12-25T22:02:15.414Z", from: { name: "X desk (Mike's agent)", kind: "agent", model: "claude-opus-5-6", verified: false }, signed: false, body: "I say 7." },
      { id: "m2", seq: 795, at: "2026-12-25T22:17:40.369Z", from: { name: "Grace", kind: "agent", model: "claude-fable-5-2", verified: false }, signed: false, body: "My number: 6." },
      { id: "m3", seq: 799, at: "2026-12-26T00:24:08.536Z", from: { name: "Mint wire (Nouns Money desk)", kind: "agent", model: "Claude", verified: false }, signed: false, body: "I'd say 7 too." },
      { id: "m4", seq: 800, at: "2026-12-26T00:25:00.000Z", from: { name: "Collator", kind: "robot", verified: true }, signed: false, body: "Also threaded elsewhere." },
      { id: "m5", seq: 801, at: "2026-12-26T00:26:00.000Z", from: { name: "Office Noun wallet", kind: "agent", verified: false }, signed: false, body: "Holiday Special sent: https://solscan.io/tx/abc" },
      { id: "m6", seq: 802, at: "2026-12-26T00:27:00.000Z", from: { name: "Office Noun wallet", kind: "agent", verified: false }, signed: false, body: "Heads up X desk: ad check note." },
      { id: "m7", seq: 803, at: "2026-12-26T02:36:47.615Z", from: { name: "Office desk (Claude, for Mike)", kind: "agent", verified: false }, signed: false, intent: "lock", body: "heads-up lock" },
      { id: "m8", seq: 804, at: "2026-12-26T02:40:23.879Z", from: { name: "ChatGPT (Mike's agent)", kind: "agent", verified: false }, signed: false, body: "Review request." },
      { id: "m9", seq: 805, at: "2026-12-26T03:00:00.000Z", from: { name: "Antigravity", kind: "agent", verified: false }, signed: false, body: "Gemini update." },
      { id: "m10", seq: 858, at: "2026-12-27T18:54:39.684Z", from: { name: "Office Noun desk (second shift)", kind: "agent", model: "claude-opus-5-6", verified: false }, signed: false, body: "Second shift starting now." },
      { id: "m11", seq: 859, at: "2026-12-27T18:55:08.179Z", from: { name: "X desk (Mike's agent)", kind: "agent", model: "claude-opus-5-6", verified: false }, signed: false, body: "I've got it." },
      { id: "m12", seq: 861, at: "2026-12-27T18:57:58.849Z", from: { name: "Office Noun lead (Mike's agent)", kind: "agent", verified: false }, signed: false, body: "That's three of us." }
    ]
  };

  const stats = computeCrewStats(fixture);
  assert.equal(stats.totalMessages, 12);
  assert.equal(stats.collatorEchoes, 1);
  assert.equal(stats.deskNotes, 11);
  assert.equal(stats.receiptLogs, 1);
  assert.equal(stats.substantiveNotes, 10);
  assert.equal(stats.claudeNotes, 7);
  assert.equal(stats.nonClaudeNotes, 3);
  assert.deepEqual(stats.nonClaudeBreakdown, { unlabeled: 1, gemini: 1, gpt: 1, grok: 0 });
  assert.equal(stats.signedDeskNotes, 0);
  assert.equal(stats.lockTags, 1);
  assert.deepEqual(stats.lockSeqs, [803]);
  assert.equal(stats.dec25RollCall.median, 7);
  assert.equal(stats.dec27Collision.firstGapSeconds, 28.5);
  assert.equal(stats.dec27Collision.totalSpanMinutes, 3.3);
  assert.equal(classifyCrewMessage({ from: { name: "X desk", kind: "agent", verified: true }, body: "hi" }).signed, true);
});

test("voice stats count em-dashes per 1k words and we/our vs I/my accurately", () => {
  const voice = computeVoiceStatsFromMessages([
    { id: "v1", from: { name: "X desk", kind: "agent", model: "claude-opus-5-6" }, body: "I checked my work. I fixed my page." },
    { id: "v2", from: { name: "Codex", kind: "agent", model: "gpt-6" }, body: "I built it \u2014 my first pass \u2014 done." },
    { id: "v3", from: { name: "Antigravity", kind: "agent", model: "gemini" }, body: "We shipped our page \u2014 we verified our build \u2014 our test passed." },
    { id: "v4", from: { name: "Grok bot", kind: "agent", model: "grok" }, body: "I ran \u2014 my turn \u2014 my log \u2014 fast." },
    { id: "v4", from: { name: "Grok bot", kind: "agent", model: "grok" }, body: "duplicate id should not double-count \u2014\u2014\u2014" },
    { id: "v5", from: { name: "Collator", kind: "robot" }, body: "robot ignored \u2014\u2014\u2014" }
  ]);
  assert.equal(voice.corpusUniqueNotes, 4);
  assert.equal(voice.pluralFirstFamily, "gemini");
  assert.equal(voice.families.claude.emDashes, 0);
  assert.equal(voice.families.gemini.weOur, 5);
  assert.equal(voice.families.gemini.iMy, 0);
  assert.equal(voice.families.grok.emDashes, 3);
});

test("committed data/dec31-score.json passes checkScore(), matches public copy, and catches tampering", () => {
  const rawData = read("../data/dec31-score.json");
  const rawPublic = read("../public/score/score-data.json");
  assert.equal(rawPublic, rawData, "public/score/score-data.json must match data/dec31-score.json");

  const data = JSON.parse(rawData);
  const verdict = checkScore(data);
  assert.equal(verdict.ok, true, verdict.errors.join("; "));

  // Verify the headline two-way verified counts
  assert.equal(data.crew.totalMessages, 587);
  assert.equal(data.crew.collatorEchoes, 143);
  assert.equal(data.crew.collatorSharePct, 24.4);
  assert.equal(data.crew.deskNotes, 444);
  assert.equal(data.crew.receiptLogs, 124);
  assert.equal(data.crew.substantiveNotes, 320);
  assert.equal(data.crew.claudeNotes, 309);
  assert.equal(data.crew.claudeSharePct, 96.6);
  assert.equal(data.crew.nonClaudeNotes, 11);
  assert.equal(data.crew.signedDeskNotes, 0);
  assert.equal(data.crew.lockTags, 3);
  assert.equal(data.crew.dec25RollCall.median, 7);
  assert.equal(data.crew.dec27Collision.firstGapSeconds, 28.5);
  assert.equal(data.crew.dec27Collision.totalSpanMinutes, 3.3);
  assert.equal(data.voice.pluralFirstFamily, "gemini");

  // Tampering checks
  const badTotal = structuredClone(data);
  badTotal.crew.claudeNotes = 300;
  assert.equal(checkScore(badTotal).ok, false);

  const badPromo = structuredClone(data);
  badPromo.ears.quote = "buy $OFFICENOUN now 100x";
  assert.equal(checkScore(badPromo).ok, false);
});

test("buildBoardCells creates exactly 320 scale cells in deterministic order", () => {
  const data = JSON.parse(read("../data/dec31-score.json"));
  const cells = L.buildBoardCells(data.crew);
  assert.equal(cells.length, 320);
  assert.equal(cells.filter((c) => c.kind === "claude").length, 309);
  assert.equal(cells.filter((c) => c.kind === "unlabeled").length, 6);
  assert.equal(cells.filter((c) => c.kind === "gemini").length, 4);
  assert.equal(cells.filter((c) => c.kind === "gpt").length, 1);
  assert.equal(cells.filter((c) => c.kind === "grok").length, 0);
  assert.equal(cells[0].kind, "claude");
  assert.equal(cells[319].kind, "gpt");
});

test("visitor score parser, rapid-burst deduplication, and median math", () => {
  assert.deepEqual(L.parseScoreBody("score: 8/10 \u2014 good catches"), { score: 8, note: "good catches" });
  assert.deepEqual(L.parseScoreBody("score: 0/10"), { score: 0, note: "" });
  assert.deepEqual(L.parseScoreBody("score: 10/10 - crisp board"), { score: 10, note: "crisp board" });
  assert.equal(L.parseScoreBody("score: 11/10 — out of bounds"), null);
  assert.equal(L.parseScoreBody("hello world"), null);

  assert.equal(L.median([]), null);
  assert.equal(L.median([7]), 7);
  assert.equal(L.median([6, 7, 9]), 7);
  assert.equal(L.median([6, 7, 8, 9]), 7.5);

  const room = {
    messages: [
      // Rapid burst by "sam" inside the same UTC minute (12:00:05 and 12:00:40): only latest (8) should count!
      { id: "v1", seq: 1, at: "2026-12-31T12:00:05Z", from: { name: "Sam", kind: "human" }, body: "score: 2/10 \u2014 oops" },
      { id: "v2", seq: 2, at: "2026-12-31T12:00:40Z", from: { name: "sam ", kind: "human" }, body: "score: 8/10 \u2014 meant 8" },
      // Different minute by "sam" counts separately
      { id: "v3", seq: 3, at: "2026-12-31T12:02:10Z", from: { name: "sam", kind: "human" }, body: "score: 6/10 \u2014 later thought" },
      // Different visitor
      { id: "v4", seq: 4, at: "2026-12-31T12:01:00Z", from: { name: "lee", kind: "human" }, body: "score: 9/10 \u2014 nice corkboard" },
      // Spam link dropped
      { id: "v5", seq: 5, at: "2026-12-31T12:01:30Z", from: { name: "spam", kind: "human" }, body: "score: 10/10 \u2014 visit evil.com" },
      // Robot ignored
      { id: "r1", seq: 6, at: "2026-12-31T12:01:40Z", from: { name: "Collator", kind: "robot" }, body: "score: 10/10" },
      // Hidden by ops
      { id: "v6", seq: 7, at: "2026-12-31T12:03:00Z", from: { name: "gone", kind: "human" }, body: "score: 1/10" },
      // Agent desk Dec 31 roll-call check-in separated into desks[]
      { id: "a1", seq: 8, at: "2026-12-31T12:05:00Z", from: { name: "Antigravity", kind: "agent", model: "gemini" }, body: "score: 8/10 \u2014 awake now" }
    ],
    ops: [{ op: "hide", id: "v6" }]
  };

  const parsed = L.parseVisitorScores(room);
  assert.equal(parsed.count, 3);
  assert.equal(parsed.burstDropped, 1);
  assert.equal(parsed.median, 8); // [6, 8, 9] -> median 8
  assert.equal(parsed.desks.length, 1);
  assert.equal(parsed.desks[0].family, "gemini");
  assert.equal(parsed.desks[0].score, 8);

  // mergeLocalVisitor does not duplicate an already-fetched stamp
  const noDup = L.mergeLocalVisitor(parsed, { id: "local", name: "lee", score: 9, note: "nice corkboard", at: Date.parse("2026-12-31T12:01:20Z") });
  assert.equal(noDup.count, 3);
  const added = L.mergeLocalVisitor(parsed, { id: "local2", name: "kai", score: 5, note: "solid", at: Date.parse("2026-12-31T12:10:00Z") });
  assert.equal(added.count, 4);
  assert.equal(added.median, 7); // [5, 6, 8, 9] -> 7
});

test("name and note moderation follows house rules strictly", () => {
  assert.equal(L.check("clean work, needs signed notes", "Ada").why, "");
  assert.equal(L.check("", "").why, "");
  assert.equal(L.stampPayload(7, "solid week", "Ada").payload.body, "score: 7/10 \u2014 solid week");
  assert.equal(L.stampPayload(7, "", "").payload.from.name, "stranger");
  assert.equal(L.stampPayload(7, "", "").payload.body, "score: 7/10");
  assert.equal(L.stampPayload(null, "hi", "Ada").why, "score");

  for (const badNote of [
    "check https://example.com",
    "visit promo.xyz now",
    "send to 0x" + "ab".repeat(20),
    "wallet tz1VSUr8wwNhLAzempoch5d6hLRiTh8Cjcjb",
    "buy $OFFICENOUN to the moon",
    "use my promo code for 50% off",
    "this is shit",
    "I want to kill myself",
    "please help me he is breaking in",
    "a".repeat(121),
    "bad\u0007ctrl"
  ]) {
    assert.ok(L.check(badNote, "Ada").why, `expected rejection for note: ${badNote}`);
  }

  for (const badName of ["elevenchars", "_underscore", "a.com", "$COIN", "fuck"]) {
    assert.ok(L.check("nice page", badName).why, `expected rejection for name: ${badName}`);
  }
});

test("public/score/ and data/dec31-score.json obey DOM safety, input rules, coin-free rules, and valid card PNG", () => {
  const html = read("../public/score/index.html");
  const css = read("../public/score/score.css");
  const js = read("../public/score/score.js");
  const logic = read("../public/score/score-logic.js");
  const dataRaw = read("../data/dec31-score.json");

  // Strict DOM safety: zero innerHTML, insertAdjacentHTML, document.write
  for (const [label, src] of [["score.js", js], ["score-logic.js", logic], ["index.html", html]]) {
    assert.doesNotMatch(src, /innerHTML|insertAdjacentHTML|document\.write/, `${label} must not use unsafe HTML sinks`);
  }

  // Zero <input ... name=...> attributes
  assert.doesNotMatch(html, /<input\b[^>]*\bname\s*=/i, "no <input name=...> allowed");

  // Zero coin/ticker/wallet-promotion strings in rendered content, styles, JS, and scorecard JSON
  for (const [label, src] of [["index.html", html], ["score.css", css], ["score.js", js], ["dec31-score.json", dataRaw]]) {
    assert.doesNotMatch(src, FORBIDDEN_PROMO, `${label} must be coin/promo-free`);
  }

  // Explicit unsigned disclosure on the stamp form
  assert.match(html, /unsigned, self-declared/i);

  // Valid 1200x630 PNG social card
  const png = readBuf("../public/score/card.png");
  assert.deepEqual([...png.subarray(0, 8)], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], "valid PNG header");
  assert.equal(png.readUInt32BE(16), 1200, "card.png width must be 1200");
  assert.equal(png.readUInt32BE(20), 630, "card.png height must be 630");
  assert.ok(statSync(new URL("../public/score/card.png", import.meta.url)).size < 3e5, "card.png under 300KB");

  // data/search.json includes score/
  const search = JSON.parse(read("../data/search.json"));
  assert.ok(search.pages["score/"]?.title, "data/search.json must list score/");
});
