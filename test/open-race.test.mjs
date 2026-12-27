import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { letters, inOrder } from "../live-lib/floor/paint.js";
import { C } from "../live-lib/desk.js";
import { hexToYuv } from "../live-lib/open/board.js";
import { JOBS } from "../live-lib/open/jobs.js";
import { AT, BOX, CH, CW, FILMS, H, W, card, film, orderAt, run } from "../live-lib/open/race.js";

const GLYPHS_URL = "https://live.officenoun.pages.dev/live/r124/glyphs.bin";

/* load public/track/race.js directly in an isolated VM, matching track-page.test.mjs */
async function loadTrackRace() {
  const src = await readFile(new URL("../public/track/race.js", import.meta.url), "utf8");
  const box = vm.createContext({ window: {} });
  vm.runInContext(src, box);
  return box.window.RACE;
}

function syntheticLetters() {
  const chars = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ$.,:%+-/'()? ";
  const bold = {};
  const chunks = [];
  let offset = 0;
  for (const ch of chars) {
    if (ch === " ") {
      bold[ch] = [7.5, 0, 0, 0, 0, 0];
      continue;
    }
    const isWide = ch === "W" || ch === "M" || ch === "m" || ch === "w";
    const isNarrow = "ijlftI1.'".includes(ch);
    const w = isWide ? 20 : isNarrow ? 6 : 11;
    const h = "gpqyj".includes(ch) ? 18 : 16;
    const adv = w + 1.5;
    const gy = "gpqyj".includes(ch) ? -12 : -16;
    const buf = new Uint8Array(w * h);
    const seed = ch.charCodeAt(0);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const edge = x === 0 || x === w - 1 || y === 0 || y === h - 1;
        buf[y * w + x] = edge || ((x * 7 + y * 13 + seed) % 5 === 0) ? 255 : 0;
      }
    }
    bold[ch] = [adv, 1, gy, w, h, offset];
    chunks.push(buf);
    offset += buf.length;
  }
  const alpha = new Uint8Array(offset);
  let p = 0;
  for (const c of chunks) {
    alpha.set(c, p);
    p += c.length;
  }
  return { sets: { bold }, alpha };
}

async function loadLetters() {
  if (process.env.GLYPHS) {
    const buf = await readFile(process.env.GLYPHS);
    return letters(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  }
  try {
    const buf = await readFile("/tmp/glyphs.bin");
    return letters(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  } catch {
    // try network or fall back to synthetic font
  }
  try {
    const res = await fetch(GLYPHS_URL, { signal: AbortSignal.timeout(2000) });
    if (res.ok) return letters(await res.arrayBuffer());
  } catch {
    // offline fallback
  }
  return syntheticLetters();
}

const sha256 = (s) => createHash("sha256").update(s).digest("hex");
const [TRACK_RACE, L] = await Promise.all([loadTrackRace(), loadLetters()]);

test("the eight pre-filmed race-1 hashes win stalls 1 to 8 in order", () => {
  const expectedSeeds = [36, 0, 7, 42, 9, 3, 1, 2];
  assert.equal(FILMS.length, 8);
  for (let i = 0; i < 8; i++) {
    const expectedHex = sha256("the office is open " + expectedSeeds[i]);
    assert.equal(FILMS[i].seed, expectedSeeds[i]);
    assert.equal(FILMS[i].hex, expectedHex);
    assert.equal(FILMS[i].film, i + 1);
    assert.equal(FILMS[i].stall, i + 1);
    assert.equal(film(1, expectedHex), i + 1);
    assert.equal(TRACK_RACE.run(1, expectedHex).order[0] + 1, i + 1);
  }
});

test("film() agrees with public/track/race.js for 100 past races", () => {
  const winners = new Set();
  for (let n = 1; n <= 100; n++) {
    const hex = sha256(`past race ${n} round ${TRACK_RACE.round(n)}`);
    const expected = TRACK_RACE.run(n, hex);
    const actual = run(n, hex);
    assert.equal(film(n, hex), expected.order[0] + 1, `race ${n} winner mismatch`);
    assert.deepEqual(actual.order, [...expected.order], `race ${n} finish order mismatch`);
    assert.deepEqual([...actual.T], [...expected.T], `race ${n} finish times mismatch`);
    for (const t of [0, 5, 22.5, 45, 67.3, 80]) {
      for (let i = 0; i < 8; i++) {
        assert.equal(actual.pos(i, t), expected.pos(i, t), `race ${n} stall ${i + 1} at ${t}s`);
      }
    }
    winners.add(film(n, hex));
  }
  assert.equal(winners.size, 8, "all 8 stalls should appear as winners across 100 races");
});

test("film() rejects missing or malformed inputs with null", () => {
  const validHex = FILMS[0].hex;
  for (const badHex of [undefined, null, "", "abc", validHex.slice(1), validHex.toUpperCase(), validHex + "0"]) {
    assert.equal(film(1, badHex), null);
  }
  for (const badN of [0, -1, 1.5, NaN, Infinity, "1", null]) {
    assert.equal(film(badN, validHex), null);
  }
});

test("box geometry is 640x336 with corners on multiples of 16 inside 1280x720", () => {
  assert.equal(W, 640);
  assert.equal(H, 336);
  assert.equal(BOX.w, 640);
  assert.equal(BOX.h, 336);
  assert.equal(BOX.x % 16, 0);
  assert.equal(BOX.y % 16, 0);
  assert.equal((BOX.x + BOX.w) % 16, 0);
  assert.equal((BOX.y + BOX.h) % 16, 0);
  assert.ok(BOX.x >= 0 && BOX.y >= 0 && BOX.x + BOX.w <= 1280 && BOX.y + BOX.h <= 720);
});

test("card() returns a valid 640x336 BT.709 YUV420 sheet compatible with paint.js inOrder()", () => {
  const P = card(L, JOBS.slice(0, 8), 30);
  assert.ok(P.y instanceof Uint8Array);
  assert.ok(P.u instanceof Uint8Array);
  assert.ok(P.v instanceof Uint8Array);
  assert.equal(P.y.length, W * H);
  assert.equal(P.u.length, CW * CH);
  assert.equal(P.v.length, CW * CH);
  const ordered = inOrder(P);
  assert.equal(ordered.length, (W * H * 3) / 2);

  /* sample background gap between rows: should be flat navy [44, 149, 120] */
  const x = 320;
  const y = 126;
  const cIdx = (y >> 1) * CW + (x >> 1);
  assert.deepEqual([P.y[y * W + x], P.u[cIdx], P.v[cIdx]], [44, 149, 120]);
});

test("card() highlights whoever is in front during the race and the winner at the finish", () => {
  const eightJobs = ["inbox", "taxes", "code", "invoices", "laundry", "a chapter", "the slides", "the budget"];
  const goldYuv = hexToYuv(C.sun);

  const sampleRowBg = (P, stallIndex) => {
    const col = stallIndex < 4 ? 0 : 1;
    const row = stallIndex % 4;
    const x = (col === 0 ? 8 : 324) + 220;
    const y = 64 + row * 66 + 10;
    const cIdx = (y >> 1) * CW + (x >> 1);
    return [P.y[y * W + x], P.u[cIdx], P.v[cIdx]];
  };

  /* pre-race: nobody highlighted in gold */
  const pre = card(L, eightJobs, 45, 3);
  for (let i = 0; i < 8; i++) {
    assert.notDeepEqual(sampleRowBg(pre, i), goldYuv);
  }

  /* mid-race: leader at t=140 matches orderAt() and only that stall row is gold */
  for (let f = 1; f <= 8; f++) {
    const state = orderAt(f, 140);
    assert.ok(state.leader >= 1 && state.leader <= 8);
    assert.equal(state.finished, false);
    const midA = card(L, eightJobs, 140, f);
    const midB = card(L, eightJobs, { t: 140, film: f });
    assert.deepEqual(midA.y, midB.y);
    for (let i = 0; i < 8; i++) {
      if (i === state.leader - 1) assert.deepEqual(sampleRowBg(midA, i), goldYuv);
      else assert.notDeepEqual(sampleRowBg(midA, i), goldYuv);
    }
  }

  /* after finish: winning stall f is highlighted in gold, and top header banner is gold */
  for (let f = 1; f <= 8; f++) {
    const fin = card(L, eightJobs, 210, f);
    const state = orderAt(f, 210);
    assert.equal(state.leader, f);
    assert.equal(state.finished, true);
    for (let i = 0; i < 8; i++) {
      if (i === f - 1) assert.deepEqual(sampleRowBg(fin, i), goldYuv);
      else assert.notDeepEqual(sampleRowBg(fin, i), goldYuv);
    }
    /* sample top header banner interior */
    const hx = 600, hy = 20;
    const hc = (hy >> 1) * CW + (hx >> 1);
    assert.deepEqual([fin.y[hy * W + hx], fin.u[hc], fin.v[hc]], goldYuv);
  }
});

test("card() accepts seat objects, partial lists, unknown jobs, and never invents a winner", () => {
  const seats = [
    { seat: 1, name: "maya", job: "inbox" },
    { seat: 3, name: "ren", job: "mystery task" },
    { seat: 8, name: "omar", job: "taxes" },
  ];
  const fromSeats = card(L, seats, 200, 3);
  const fromArr = card(L, ["inbox", "", "a thing", "", "", "", "", "taxes"], 200, 3);
  assert.deepEqual(fromSeats.y, fromArr.y);
  assert.deepEqual(fromSeats.u, fromArr.u);
  assert.deepEqual(fromSeats.v, fromArr.v);

  /* no film passed after AT.off: no gold leader row invented */
  const unknown = card(L, JOBS.slice(0, 8), AT.off + 20);
  const goldYuv = hexToYuv(C.sun);
  for (let i = 0; i < 8; i++) {
    const col = i < 4 ? 0 : 1;
    const row = i % 4;
    const x = (col === 0 ? 8 : 324) + 220;
    const y = 64 + row * 66 + 10;
    const cIdx = (y >> 1) * CW + (x >> 1);
    assert.notDeepEqual([unknown.y[y * W + x], unknown.u[cIdx], unknown.v[cIdx]], goldYuv);
  }
});

test("card() draws in under 20 ms", () => {
  const jobs = JOBS.slice(0, 8);
  card(L, jobs, 140, 1);
  let maxMs = 0;
  for (let i = 0; i < 10; i++) {
    const t0 = performance.now();
    card(L, jobs, 115 + i * 10, (i % 8) + 1);
    const ms = performance.now() - t0;
    if (ms > maxMs) maxMs = ms;
  }
  assert.ok(maxMs < 20, `expected < 20 ms, got ${maxMs.toFixed(2)} ms`);
});

test("live-lib/open/race.js follows show rules (no coin, no exclamation marks in copy)", async () => {
  const src = await readFile(new URL("../live-lib/open/race.js", import.meta.url), "utf8");
  assert.doesNotMatch(src, /8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UKu|pump\.fun|dexscreener|solana|wallet|ticker/i);
  /* check string literals for exclamation marks */
  const strings = [...src.matchAll(/"([^"\\]*)"/g)].map((m) => m[1]);
  for (const s of strings) assert.doesNotMatch(s, /!/, `exclamation mark in "${s}"`);
});
