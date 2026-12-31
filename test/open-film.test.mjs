import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { clip, read } from "../scripts/open-race-pack.mjs";
import { BOX, LONG, SAME, SECS, open, piece, pieceOf, pictures } from "../live-lib/open/film.js";
import { AT, FILMS } from "../live-lib/open/race.js";

/* six pictures of a green box going across, with a key picture every three */
const film = read(await readFile(new URL("fixtures/open-film.264", import.meta.url)));
const sheet = (y, u, v) => ({ y: new Uint8Array(640 * 336).fill(y), u: new Uint8Array(320 * 168).fill(u), v: new Uint8Array(320 * 168).fill(v) });
/* where each strip of a picture starts, read back out of the finished bytes */
function strips(parts) {
  const b = Buffer.concat(parts), at = [];
  for (let i = b.indexOf("\0\0\x01", 0, "latin1"); i >= 0; i = b.indexOf("\0\0\x01", i + 3, "latin1")) {
    const t = b[i + 3] & 31; if (t !== 1 && t !== 5) continue;
    let p = 0; const bit = () => (b[i + 4 + (p >> 3)] >> (7 - (p++ & 7))) & 1; let n = 0, v = 0; while (!bit()) n++; for (let k = 0; k < n; k++) v = v * 2 + bit();
    at.push(2 ** n - 1 + v);
  }
  return at;
}

test("the box comes out of the film, and goes back in the right place", () => {
  assert.equal(film.pics.length, 6); assert.deepEqual(film.pics.map((p) => !!p.key), [true, false, false, true, false, false]);
  const c = open(new Uint8Array(clip(film))), asked = [], out = pictures(c, (i) => { asked.push(i); return sheet(100, 90, 160); }), every = Array.from({ length: 90 }, (_, i) => i * 40);
  assert.deepEqual(asked, [0, 3]); assert.equal(out.length, 6); out.forEach((p, i) => assert.deepEqual(strips(p), every, `picture ${i}`));
  for (const [, k] of c.cuts) assert.equal(k.at.length, BOX.rows);
});

test("only the box's strips change when the card does", () => {
  const c = open(new Uint8Array(clip(film))), one = pictures(c, () => sheet(100, 90, 160)), two = pictures(c, () => sheet(180, 128, 128));
  one.forEach((p, i) => { const changed = p.filter((b, k) => Buffer.compare(b, two[i][k])); assert.equal(changed.length, c.cuts.has(i) ? BOX.rows : 0, `picture ${i}`); });
});

test("which file a second of the race is in", () => {
  assert.equal(piece(0), "all-000.bin"); assert.equal(piece(113.9), "all-018.bin"); assert.equal(piece(114, 3), "3-019.bin"); assert.equal(piece(299.9, 8), "8-049.bin");
  for (const none of [piece(114), piece(114, 0), piece(114, 9), piece(300, 1), piece(-1), piece(NaN)]) assert.equal(none, "");
  assert.equal(SAME % SECS, 0); assert.ok(SAME >= AT.number, "the number's out by the time the films differ"); assert.equal(LONG % SECS, 0);
  for (const f of FILMS) assert.equal(pieceOf(120, 1, f.hex), `${f.stall}-020.bin`); assert.equal(pieceOf(60, 1, null), "all-010.bin");
});
