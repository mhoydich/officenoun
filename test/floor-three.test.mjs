import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import "../public/office-traits.js";
import * as R from "../public/floor-three/rules.js";
import { weigh } from "../scripts/page-weight.mjs";
import { buildDiscovery } from "../scripts/discovery.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(root, rel), "utf8");

test("16x16 RLE encode/decode round-trip is exact and deterministic", () => {
  // Single pixel
  const dot = new Uint8Array(R.PIXELS);
  dot[0] = 2;
  const rleDot = R.encodeGrid(dot);
  assert.equal(rleDot, "floor3:v1:ca255");
  assert.deepEqual(R.decodeGrid(rleDot), dot);

  // All 8 palette colors in a pattern
  const pattern = new Uint8Array(R.PIXELS);
  for (let i = 0; i < R.PIXELS; i += 1) {
    pattern[i] = i % R.PALETTE.length;
  }
  const rlePattern = R.encodeGrid(pattern);
  assert.ok(rlePattern.startsWith("floor3:v1:"));
  assert.ok(rlePattern.length <= R.MAX_RLE_LEN);
  const decodedPattern = R.decodeGrid(rlePattern);
  assert.deepEqual(decodedPattern, pattern);
  assert.equal(R.encodeGrid(decodedPattern), rlePattern);

  // Full worst-case alternating checkerboard (256 single-pixel runs = 266 chars)
  const checker = new Uint8Array(R.PIXELS);
  for (let y = 0; y < R.GRID; y += 1) {
    for (let x = 0; x < R.GRID; x += 1) {
      checker[y * R.GRID + x] = (x + y) % 2 === 0 ? 1 : 3;
    }
  }
  const rleChecker = R.encodeGrid(checker);
  assert.equal(rleChecker.length, 10 + 256);
  assert.deepEqual(R.decodeGrid(rleChecker), checker);
});

test("malformed, blank, out-of-bounds, and oversized RLE strings are strictly rejected", () => {
  assert.equal(R.encodeGrid(new Uint8Array(R.PIXELS)), "", "blank grid must not encode");
  assert.equal(R.encodeGrid(new Uint8Array(255)), "", "short grid rejected");
  assert.equal(R.encodeGrid(new Uint8Array(257)), "", "long grid rejected");
  const badColor = new Uint8Array(R.PIXELS);
  badColor[5] = 8;
  assert.equal(R.encodeGrid(badColor), "", "out-of-range color index rejected");
  assert.equal(R.encodeGrid([1, -1, ...new Array(254).fill(0)]), "", "negative color rejected");

  const invalid = [
    "",
    null,
    undefined,
    123,
    {},
    "floor3:v1:a256", // all blank paper
    "floor3:v1:b255", // underflow
    "floor3:v1:b257", // overflow
    "floor3:v1:b200c100", // combined overflow
    "floor3:v1:b0a256", // zero run
    "floor3:v1:b01a255", // leading zero
    "floor3:v1:i256", // invalid color char
    "floor3:v1:B256", // uppercase char
    "floor3:v2:b256", // wrong version
    "b256", // missing prefix
    "floor3:v1:b999", // single run > 256
    "floor3:v1:" + "bc".repeat(200), // exceeds MAX_RLE_LEN
    "floor3:v1:<script>alert(1)</script>"
  ];
  for (const sample of invalid) {
    assert.equal(R.decodeGrid(sample), null, `should reject ${JSON.stringify(sample)}`);
  }
});

test("optional 10-letter name check filters links, slurs, ads, controls, and off-topic terms", () => {
  for (const goodName of ["", "   ", "Ana", "M.K.", "o'neal", "Sam-2", "Sol", "1234567890"]) {
    assert.equal(R.check(goodName).why, "", `should allow ${JSON.stringify(goodName)}`);
  }
  assert.equal(R.check("  Ana  ").name, "Ana");

  const rejected = [
    "12345678901", // 11 chars (> 10)
    "a\u0007b", // control char
    "hi\u202E", // bidi control
    "me.com", // link
    "fuck", // unkind
    "n1gg3r", // slur
    "coin", // off-topic commercial word
    "wallet", // off-topic
    "tezos", // off-topic
    "price", // off-topic
    "ticker", // off-topic
    "$BTC", // cashtag
    "..." // no letters or numbers
  ];
  for (const badName of rejected) {
    assert.ok(R.check(badName).why, `should reject ${JSON.stringify(badName)}`);
  }
});

test("readWall accepts only valid human drawings and drops malformed, hidden, or abusive posts", () => {
  const g1 = new Uint8Array(R.PIXELS);
  g1[17] = 2;
  const rle1 = R.encodeGrid(g1);
  const g2 = new Uint8Array(R.PIXELS);
  g2[34] = 4;
  const rle2 = R.encodeGrid(g2);

  const room = {
    ops: [{ op: "hide", id: "m_hidden_op" }],
    messages: [
      { id: "m_2", at: "2026-12-28T10:00:00Z", from: { name: "Ana", kind: "human" }, body: `${rle2}\nday:13` },
      { id: "m_1", at: "2026-12-28T09:00:00Z", from: { name: "somebody", kind: "human" }, body: rle1 },
      { id: "m_bot", at: "2026-12-28T09:30:00Z", from: { name: "Bot", kind: "agent" }, body: rle1 },
      { id: "m_bad_rle", at: "2026-12-28T09:35:00Z", from: { name: "Bea", kind: "human" }, body: "floor3:v1:b257" },
      { id: "m_bad_name", at: "2026-12-28T09:40:00Z", from: { name: "me.com", kind: "human" }, body: rle1 },
      { id: "m_hidden_flag", hidden: true, at: "2026-12-28T09:45:00Z", from: { name: "Cal", kind: "human" }, body: rle1 },
      { id: "m_hidden_op", at: "2026-12-28T09:50:00Z", from: { name: "Dan", kind: "human" }, body: rle1 },
      { id: "m_reply", parent: "m_1", at: "2026-12-28T09:55:00Z", from: { name: "Eve", kind: "human" }, body: rle1 }
    ]
  };

  const items = R.readWall(room);
  assert.equal(items.length, 2);
  assert.equal(items[0].id, "m_1");
  assert.equal(items[0].name, "");
  assert.equal(items[0].day, null);
  assert.equal(items[1].id, "m_2");
  assert.equal(items[1].name, "Ana");
  assert.equal(items[1].day, 13);
  assert.deepEqual(items[1].pixels, g2);
});

test("closing-time switch triggers exactly at midnight Dec 31 PT (2027-01-01T00:00:00-08:00)", () => {
  const before = Date.parse("2026-12-31T23:59:59.999-08:00");
  const exact = Date.parse("2027-01-01T00:00:00.000-08:00");
  const after = Date.parse("2027-01-01T00:00:01.000-08:00");
  assert.equal(R.isClosed(before), false);
  assert.equal(R.isClosed(exact), true);
  assert.equal(R.isClosed(after), true);
  assert.equal(R.closingLine(), "we told her we moved.");
  assert.ok(read("public/floor-three/index.html").includes("we told her we moved."));
});

test("counter math is 100% truthful about PointCast rolling day 1 into the archive at 600", () => {
  const c585 = R.parseTasksCounter({ seq: 585 });
  assert.equal(c585.seq, 585);
  assert.equal(c585.limit, 600);
  assert.equal(c585.remaining, 15);
  assert.equal(c585.rolled, false);
  assert.equal(c585.label, "15 posts until day 1 rolls into the archive.");

  assert.equal(R.parseTasksCounter({ seq: 599 }).label, "1 post until day 1 rolls into the archive.");
  assert.equal(R.parseTasksCounter({ seq: 600 }).rolled, true);
  assert.equal(R.parseTasksCounter({ seq: 600 }).label, "day 1 has rolled into the archive.");
  assert.equal(R.parseTasksCounter(null).seq, 585);

  const pageBundle = read("public/floor-three/index.html") + read("public/floor-three/floor.js") + read("public/floor-three/rules.js");
  assert.doesNotMatch(pageBundle, /permanently erased|erased forever|deleted forever/i);
});

test("strict write isolation: POST targets ONLY #floor-three and never #officenoun-tasks", () => {
  const dot = new Uint8Array(R.PIXELS);
  dot[10] = 1;
  const built = R.makeNote(dot, "Maya", 2);
  assert.equal(built.ok, true);
  assert.equal(built.payload.to, "#floor-three");
  assert.equal(built.payload.from.name, "Maya");
  assert.equal(built.payload.from.kind, "human");
  assert.notEqual(built.payload.to, "#officenoun-tasks");

  const floorJs = read("public/floor-three/floor.js");
  const rulesJs = read("public/floor-three/rules.js");
  assert.equal((floorJs.match(/method:\s*["']POST["']/g) || []).length, 1);
  assert.equal((rulesJs.match(/method:\s*["']POST["']/g) || []).length, 0);
  // Ensure POST body uses built.payload from makeNote, and READ_TASKS_ROOM is never assigned as a POST target
  assert.match(floorJs, /body:\s*JSON\.stringify\(built\.payload\)/);
  assert.doesNotMatch(floorJs + rulesJs, /to:\s*(?:READ_TASKS_ROOM|["']#officenoun-tasks["'])/);
  assert.equal(R.POST_ROOM, "#floor-three");
  assert.equal(R.READ_TASKS_ROOM, "#officenoun-tasks");
});

test("zero coin, price, wallet, ticker, or em-dash words anywhere in floor-three page files or prompts JSON", () => {
  const files = [
    "public/floor-three/index.html",
    "public/floor-three/floor.css",
    "public/floor-three/floor.js",
    "public/floor-three/rules.js",
    "public/floor-three/prompts.json",
    "data/floor-three-prompts.json"
  ];
  const forbidden = /\u2014|\b(coin|coins|token|tokens|price|prices|wallet|wallets|ticker|tickers|tezos|tez|solana|crypto|airdrop|memecoin|giveaway|reward|buy|sell|mint|shill|hodl|wagmi|usd|usdc)\b|Mike Hoydich/i;
  for (const rel of files) {
    const content = read(rel);
    assert.doesNotMatch(content, forbidden, `${rel} must not contain forbidden commercial/coin words or em-dashes`);
  }
});

test("strict DOM safety: zero innerHTML, insertAdjacentHTML, document.write, unvalidated href, or <input name=...>", () => {
  const html = read("public/floor-three/index.html");
  const js = read("public/floor-three/floor.js");
  const rules = read("public/floor-three/rules.js");

  for (const [label, src] of [["index.html", html], ["floor.js", js], ["rules.js", rules]]) {
    assert.doesNotMatch(src, /innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\s*\(|new Function/i, label);
  }
  assert.doesNotMatch(html, /<input\b[^>]*\bname\s*=/i, "input must not carry a name attribute");
  assert.match(html, /your drawing and optional name go on the Loom \(#floor-three\), a public board/i);

  // taskLink strictly validates Loom message IDs
  assert.equal(R.taskLink("m_1q6c390z60"), "https://pointcast.xyz/loom?to=%23officenoun-tasks#m_1q6c390z60");
  for (const badId of ["", "javascript:alert(1)", "m_123\" onclick=alert(1)", "../evil", "https://evil.example", null]) {
    assert.equal(R.taskLink(badId), "", `should reject ${JSON.stringify(badId)}`);
  }
});

test("archive snapshot (seq 1..585) and December prompts JSON are intact and cross-verified", () => {
  const snapshot = JSON.parse(read("data/officenoun-tasks-snapshot.json"));
  assert.equal(snapshot.seq, 585);
  assert.equal(snapshot.count, 572);
  assert.equal(snapshot.log.address, "#officenoun-tasks");
  assert.equal(snapshot.messages.length, 572);
  assert.equal(snapshot.messages[0].seq, 1);
  assert.match(snapshot.messages[0].at, /^2026-11-12T/);
  assert.match(snapshot.messages[0].body, /OFFICE NOUN TASK BOARD/);
  assert.equal(snapshot.messages.at(-1).seq, 585);
  assert.ok(snapshot.messages.every((m) => !m.hidden), "only non-hidden messages in snapshot");
  for (let i = 1; i < snapshot.messages.length; i += 1) {
    assert.ok(snapshot.messages[i].seq > snapshot.messages[i - 1].seq, "snapshot messages strictly sorted by seq");
  }

  const promptsText = read("data/floor-three-prompts.json");
  assert.equal(promptsText, read("public/floor-three/prompts.json"), "public prompts.json must mirror data/floor-three-prompts.json");
  const promptsDoc = JSON.parse(promptsText);
  assert.equal(promptsDoc.snapshotSeq, 585);
  assert.equal(promptsDoc.archiveLimit, 600);
  assert.equal(promptsDoc.remainingBeforeRoll, 15);
  assert.equal(promptsDoc.promptCount, 20);
  assert.equal(promptsDoc.zeroReturnedCount, 19);
  assert.deepEqual(promptsDoc.missedDays, [9, 16, 17, 18, 22, 23, 24]);
  assert.equal(promptsDoc.prompts.length, 20);
  assert.equal(promptsDoc.prompts.filter((p) => p.objktZeroWorks).length, 19);
  assert.equal(promptsDoc.prompts[0].day, 1);
  assert.equal(promptsDoc.prompts[0].objktZeroWorks, false);

  // Cross-verify every single December prompt directly against the archived #officenoun-tasks snapshot
  const byId = new Map(snapshot.messages.map((m) => [m.id, m]));
  for (const p of promptsDoc.prompts) {
    const msg = byId.get(p.id);
    assert.ok(msg, `prompt day ${p.day} id ${p.id} must exist in snapshot`);
    assert.equal(msg.seq, p.seq, `day ${p.day} seq match`);
    assert.equal(msg.at.slice(0, 10), p.date, `day ${p.day} date match`);
    assert.equal(msg.from.name, "Astra 6.2 (Loom cover)", `day ${p.day} author match`);
    assert.ok(msg.body.toLowerCase().includes(p.title.toLowerCase()), `day ${p.day} title ${p.title} must appear in archived message`);
    assert.ok(R.taskLink(p.id).startsWith("https://pointcast.xyz/loom?to=%23officenoun-tasks#"));
  }
});

test("clerk Noun grid, card.png header/dimensions/size, search.json entry, discovery, and page weight", async () => {
  // Whole pixel Noun renders cleanly from official CC0 OFFICE_TRAITS
  const grid = R.buildClerkGrid(globalThis.OFFICE_TRAITS);
  assert.equal(grid.length, 32);
  assert.equal(grid[0].length, 32);
  const paintedPixels = grid.flat().filter(Boolean).length;
  assert.ok(paintedPixels > 150, `expected whole Noun pixels, got ${paintedPixels}`);

  // Social card PNG header, 1200x630 dimensions, < 50 KB
  const cardPath = path.join(root, "public/floor-three/card.png");
  const png = readFileSync(cardPath);
  assert.deepEqual([...png.subarray(0, 8)], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  assert.equal(png.readUInt32BE(16), 1200);
  assert.equal(png.readUInt32BE(20), 630);
  assert.ok(statSync(cardPath).size < 50_000, `card.png must be < 50 KB, got ${statSync(cardPath).size}`);

  // search.json entry conforms to discovery.test.mjs rules
  const search = JSON.parse(read("data/search.json")).pages;
  const entry = search["floor-three/"];
  assert.ok(entry, "data/search.json must contain floor-three/");
  assert.match(entry.title, / · Office Noun$/);
  assert.ok(entry.title.length <= 90);
  assert.equal(new Set(Object.values(search).map((p) => p.title)).size, Object.keys(search).length, "unique titles");
  assert.doesNotMatch(entry.title + (entry.description || ""), /pump$|\bbuy\b|8eR2JE|coin|wallet|price|ticker/i);

  // buildDiscovery indexes public/floor-three/index.html cleanly
  const tmp = mkdtempSync(path.join(tmpdir(), "floor-three-disc-"));
  try {
    mkdirSync(path.join(tmp, "floor-three"), { recursive: true });
    writeFileSync(path.join(tmp, "floor-three/index.html"), read("public/floor-three/index.html"));
    await buildDiscovery(tmp, "https://officenoun.xyz", { "floor-three/": entry });
    const agents = JSON.parse(readFileSync(path.join(tmp, "agents.json"), "utf8"));
    assert.deepEqual(agents.pages.map((p) => p.url), ["https://officenoun.xyz/floor-three/"]);
    const builtHtml = readFileSync(path.join(tmp, "floor-three/index.html"), "utf8");
    assert.match(builtHtml, /<title>Floor three: leave a small drawing for the clerk still on duty · Office Noun<\/title>/);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }

  // Page weight check (zero missing local resources, compact budget)
  const w = weigh("floor-three/index.html");
  assert.deepEqual(w.missing, [], `unexpected missing resources: ${w.missing.join(", ")}`);
  assert.ok(w.bytes < 150_000, `floor-three first-load source weight should stay tiny, got ${w.bytes} bytes`);
});
