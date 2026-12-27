// Cuts an encoded race into six-second pieces with the card's box taken out, for live-lib/open/film.js to write on.
//   node scripts/open-race-pack.mjs IN.264 OUTDIR NAME FIRST      writes OUTDIR/NAME-0FIRST.bin and on
// The film has to be encoded the way the front door's is: strips of forty squares, a key picture every ninety, no cabac, no
// b-pictures and no deblocking. See briefs/open-office/3-race.md. The shape of a piece is the one live-lib/door/clip.js opens.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { same } from "../live-lib/door/h264.js";
import { BOX, FPS, SECS } from "../live-lib/open/film.js";

class Bits {
  constructor(b) { const o = []; let z = 0; for (const x of b) { if (z >= 2 && x === 3) { z = 0; continue; } o.push(x); z = x ? 0 : z + 1; } this.b = o; this.p = 0; }
  u(n) { let v = 0; while (n--) { v = v * 2 + ((this.b[this.p >> 3] >> (7 - (this.p & 7))) & 1); this.p++; } return v; }
  ue() { let n = 0; while (!this.u(1)) n++; return 2 ** n - 1 + this.u(n); }
}
const code = (n) => { const o = new Uint8Array(n.length + 3); o[2] = 1; o.set(n, 3); return o; };
function* parts(d) {
  let a = -1;
  for (let i = d.indexOf("\0\0\x01", 0, "latin1"); i >= 0; i = d.indexOf("\0\0\x01", i + 3, "latin1")) { if (a >= 0) yield trim(d, a, i); a = i + 3; }
  if (a >= 0) yield trim(d, a, d.length);
}
const trim = (d, a, e) => { while (e > a && !d[e - 1]) e--; return d.subarray(a, e); };

/* the pictures, with the box's strips out of them. on a key picture we note where they went, and on the others "same as before" goes in for good */
export function read(d, box = BOX) {
  const pics = [];
  let bits = 0, across = 0, cur;
  for (const n of parts(d)) {
    const t = n[0] & 31;
    if (t === 9) pics.push(cur = { parts: [], size: 0, cuts: [], strips: 0 });
    const put = (b) => { cur.parts.push(b); cur.size += b.length; };
    if (t === 7) { const r = new Bits(n.subarray(1, 40)), profile = r.u(8); r.u(16); r.ue(); if (profile === 100) { r.ue(); r.ue(); r.ue(); r.u(1); if (r.u(1)) throw new Error("scaling lists"); } bits = r.ue() + 4; if (r.ue() !== 2) throw new Error("pictures out of order"); r.ue(); r.u(1); across = r.ue() + 1; if (across !== box.across) throw new Error(`${across} squares across`); }
    if (t !== 1 && t !== 5) { put(code(n)); continue; }
    const r = new Bits(n.subarray(1, 24)), first = r.ue(); r.ue(); r.ue();
    const frame = r.u(bits), id = t === 5 ? r.ue() : 0, x = first % across, y = Math.floor(first / across);
    if (first % box.n) throw new Error(`a strip that starts at ${first}`);
    cur.strips++;
    if (t === 5) { cur.key = true; cur.id = id; cur.head = n[0]; }
    if (x !== box.x || y < box.y || y >= box.y + box.rows) put(code(n));
    else if (t === 5) cur.cuts.push(cur.size);
    else put(same(first, box.n, { frame, bits, head: n[0] }));
  }
  return { bits, pics };
}
export function clip({ bits, pics }, box = BOX) {
  const keys = pics.filter((p) => p.key);
  if (!pics[0]?.key || keys.some((k) => k.cuts.length !== box.rows)) throw new Error("a key picture without its whole box");
  const head = [0x524f4f44, pics.length, keys.length, box.rows, bits, keys[0].head, ...pics.map((p) => p.size)];
  for (const k of keys) head.push(pics.indexOf(k), k.id, ...k.cuts);
  return Buffer.concat([Buffer.from(Uint32Array.from(head).buffer), ...pics.flatMap((p) => p.parts)]);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , from, to, name, first] = process.argv, film = read(await readFile(from)), n = FPS * SECS;
  if (film.pics.length % n) throw new Error(`${film.pics.length} pictures isn't a whole number of pieces`);
  await mkdir(to, { recursive: true });
  let all = 0;
  for (let i = 0; i < film.pics.length; i += n) { const b = clip({ bits: film.bits, pics: film.pics.slice(i, i + n) }); all += b.length; await writeFile(`${to}/${name}-${String(Number(first) + i / n).padStart(3, "0")}.bin`, b); }
  console.log(name, film.pics.length / n, "pieces", (all / 1e6).toFixed(1), "MB");
}
