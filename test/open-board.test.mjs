import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { letters, inOrder } from "../live-lib/floor/paint.js";
import { C } from "../live-lib/desk.js";
import { JOBS, FALLBACK, job } from "../live-lib/open/jobs.js";
import { W, H, CW, CH, DW, DH, COLS, board, fitName, hexToYuv } from "../live-lib/open/board.js";

const GLYPHS_URL = "https://live.officenoun.pages.dev/live/r124/glyphs.bin";

/* fallback synthetic font matching glyphs.bin's bold set when offline */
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
    const isNarrow = ch === "i" || ch === "j" || ch === "l" || ch === "f" || ch === "t" || ch === "I" || ch === "1" || ch === "." || ch === "'";
    const w = isWide ? 22 : isNarrow ? 6 : 11;
    const h = ch === "g" || ch === "p" || ch === "q" || ch === "y" || ch === "j" ? 18 : 16;
    const adv = w + 1.5;
    const gy = ch === "g" || ch === "p" || ch === "q" || ch === "y" || ch === "j" ? -12 : -16;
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
    const res = await fetch(GLYPHS_URL, { signal: AbortSignal.timeout(3000) });
    if (res.ok) return letters(await res.arrayBuffer());
  } catch {
    // offline fallback below
  }
  return syntheticLetters();
}

const L = await loadLetters();

test("jobs list has 24 ten-letter jobs and unknown jobs fall back to 'a thing'", () => {
  assert.equal(JOBS.length, 24);
  for (const j of JOBS) {
    assert.ok(j.length <= 10, `${j} exceeds 10 chars`);
    assert.equal(job(j), j);
    assert.equal(job("  " + j.toUpperCase() + "  "), j);
  }
  assert.equal(FALLBACK, "a thing");
  assert.equal(job("mystery task"), "a thing");
  assert.equal(job(""), "a thing");
  assert.equal(job(null), "a thing");
});

test("BT.709 limited-range color conversion matches reference check", () => {
  assert.deepEqual(hexToYuv("13204d"), [44, 149, 120]);
  assert.deepEqual(hexToYuv(C.ink), [44, 149, 120]);
});

test("sheet has the exact YUV420 dimensions and works with paint.js inOrder()", () => {
  const P = board(L, [], 0);
  assert.ok(P.y instanceof Uint8Array);
  assert.ok(P.u instanceof Uint8Array);
  assert.ok(P.v instanceof Uint8Array);
  assert.equal(P.y.length, W * H);
  assert.equal(P.u.length, CW * CH);
  assert.equal(P.v.length, CW * CH);
  const ordered = inOrder(P);
  assert.equal(ordered.length, (W * H * 3) / 2);
});

test("nothing is drawn outside its own desk", () => {
  const empty = board(L, [], 0);
  for (let slot = 0; slot < 8; slot++) {
    const seat = {
      seat: slot + 1,
      name: slot === 6 ? "田中太郎" : slot === 7 ? "🔥✨" : "WWWWWWWWWW",
      job: "the budget",
      staff: slot % 2 === 1,
      done: slot % 3 === 0,
    };
    const P = board(L, [seat], 0);
    const col = slot % COLS;
    const row = (slot / COLS) | 0;
    const x0 = col * DW, x1 = x0 + DW;
    const y0 = row * DH, y1 = y0 + DH;

    let insideDiffs = 0;
    for (let y = 0; y < H; y++) {
      const rOff = y * W;
      const inY = y >= y0 && y < y1;
      for (let x = 0; x < W; x++) {
        const diff = P.y[rOff + x] !== empty.y[rOff + x];
        if (inY && x >= x0 && x < x1) {
          if (diff) insideDiffs++;
        } else {
          assert.equal(diff, false, `luma bleed at (${x},${y}) for desk ${slot + 1}`);
        }
      }
    }
    assert.ok(insideDiffs > 1000, `desk ${slot + 1} should have drawn content`);

    const cx0 = x0 >> 1, cx1 = x1 >> 1;
    const cy0 = y0 >> 1, cy1 = y1 >> 1;
    for (let cy = 0; cy < CH; cy++) {
      const cOff = cy * CW;
      const inCy = cy >= cy0 && cy < cy1;
      for (let cx = 0; cx < CW; cx++) {
        const uDiff = P.u[cOff + cx] !== empty.u[cOff + cx];
        const vDiff = P.v[cOff + cx] !== empty.v[cOff + cx];
        if (!(inCy && cx >= cx0 && cx < cx1)) {
          assert.equal(uDiff, false, `U bleed at (${cx},${cy}) for desk ${slot + 1}`);
          assert.equal(vDiff, false, `V bleed at (${cx},${cy}) for desk ${slot + 1}`);
        }
      }
    }
  }
});

test("same name always gets the same Noun regardless of desk, job, or state", () => {
  const a = board(L, [{ seat: 1, name: "maya", job: "inbox", staff: false, done: false }], 0);
  const b = board(L, [{ seat: 6, name: "maya", job: "the slides", staff: true, done: true }], 0);
  const c = board(L, [{ seat: 1, name: "omar", job: "inbox", staff: false, done: false }], 0);

  const sliceNoun = (P, slot) => {
    const col = slot % COLS;
    const row = (slot / COLS) | 0;
    const nx = col * DW + 12;
    const ny = row * DH + 4;
    const yOut = new Uint8Array(96 * 96);
    for (let j = 0; j < 96; j++) yOut.set(P.y.subarray((ny + j) * W + nx, (ny + j) * W + nx + 96), j * 96);
    const uOut = new Uint8Array(48 * 48);
    const vOut = new Uint8Array(48 * 48);
    for (let j = 0; j < 48; j++) {
      const off = ((ny >> 1) + j) * CW + (nx >> 1);
      uOut.set(P.u.subarray(off, off + 48), j * 48);
      vOut.set(P.v.subarray(off, off + 48), j * 48);
    }
    return { yOut, uOut, vOut };
  };

  const na = sliceNoun(a, 0);
  const nb = sliceNoun(b, 5);
  const nc = sliceNoun(c, 0);

  assert.deepEqual(na.yOut, nb.yOut);
  assert.deepEqual(na.uOut, nb.uOut);
  assert.deepEqual(na.vOut, nb.vOut);
  assert.notDeepEqual(na.yOut, nc.yOut);
});

test("name fitting truncates wide names and falls back to desk number for undrawable names", () => {
  const wideName = fitName(L, "WWWWWWWWWW", 1, 140);
  assert.ok(wideName.length > 0 && wideName.length < 10);
  assert.equal(fitName(L, "田中太郎", 4, 140), "desk 4");
  assert.equal(fitName(L, "🔥✨", 8, 140), "desk 8");
  assert.equal(fitName(L, "   ", 2, 140), "desk 2");
  assert.equal(fitName(L, "Alexandria", 3, 140), "Alexandria");
  assert.equal(fitName(L, "abcdefghijklm", 3, 140).length, 10);
});

test("eleven people make two pages that turn every twelve seconds", () => {
  const eleven = Array.from({ length: 11 }, (_, i) => ({
    seat: i + 1,
    name: `person${i + 1}`,
    job: JOBS[i],
    staff: i === 0,
    done: i === 1,
  }));

  const p1a = board(L, eleven, 0);
  const p1b = board(L, eleven, 11);
  const p2a = board(L, eleven, 12);
  const p2b = board(L, eleven, 23);
  const p1c = board(L, eleven, 24);

  assert.deepEqual(p1a.y, p1b.y);
  assert.deepEqual(p2a.y, p2b.y);
  assert.deepEqual(p1a.y, p1c.y);
  assert.notDeepEqual(p1a.y, p2a.y);

  /* on page 2, desks 5..8 (bottom row) are unoccupied and match an empty board */
  const empty = board(L, [], 0);
  assert.deepEqual(p2a.y.subarray(DH * W), empty.y.subarray(DH * W));

  /* page badge appears in top-right corner on multi-page boards, not single-page boards */
  const eight = board(L, eleven.slice(0, 8), 0);
  let badgeDiffs = 0;
  for (let y = 4; y < 32; y++) {
    for (let x = W - 90; x < W - 4; x++) {
      if (p1a.y[y * W + x] !== eight.y[y * W + x]) badgeDiffs++;
    }
  }
  assert.ok(badgeDiffs > 100, "page indicator should be drawn in top-right corner");
});

test("staff plate is blue and finished plate is gold", () => {
  const P = board(
    L,
    [
      { seat: 1, name: "clerk", job: "admin", staff: true, done: false },
      { seat: 2, name: "sam", job: "inbox", staff: false, done: true },
    ],
    0,
  );
  const blueYuv = hexToYuv(C.blue);
  const goldYuv = hexToYuv(C.sun);

  /* sample a clean background spot in each plate (bottom-right interior of plate, clear of text) */
  const sample = (slot) => {
    const x = slot * DW + 148;
    const y = 158;
    const cIdx = (y >> 1) * CW + (x >> 1);
    return [P.y[y * W + x], P.u[cIdx], P.v[cIdx]];
  };
  assert.deepEqual(sample(0), blueYuv);
  assert.deepEqual(sample(1), goldYuv);
});

test("one board takes under 20 ms to draw", () => {
  const full = Array.from({ length: 11 }, (_, i) => ({
    seat: i + 1,
    name: `worker${i + 1}`,
    job: JOBS[i],
    staff: i < 2,
    done: i % 3 === 0,
  }));

  /* warm up JIT */
  board(L, full, 0);
  board(L, full, 12);

  const runs = 10;
  let maxMs = 0;
  for (let i = 0; i < runs; i++) {
    const t0 = performance.now();
    board(L, full, i * 3);
    const ms = performance.now() - t0;
    if (ms > maxMs) maxMs = ms;
  }
  assert.ok(maxMs < 20, `expected < 20 ms, got ${maxMs.toFixed(2)} ms`);
});
