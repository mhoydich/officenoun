/* the front door · one finished clip, ready to be written on */
import { row } from "./h264.js";
import { SIGN } from "./sign.js";
const START = Uint8Array.of(0, 0, 0, 1);
export function open(buf) {
  const w = new DataView(buf.buffer, buf.byteOffset, buf.byteLength), at = (i) => w.getUint32(i * 4, true); if (at(0) !== 0x524f4f44) throw new Error("that isn't a clip");
  const [, pics, keys, rows, bits, head] = Array.from({ length: 6 }, (_, i) => at(i)), sizes = Array.from({ length: pics }, (_, i) => at(6 + i)), cuts = new Map(); let o = 6 + pics;
  for (let k = 0; k < keys; k++) { const n = at(o), id = at(o + 1); cuts.set(n, { id, at: Array.from({ length: rows }, (_, i) => at(o + 2 + i)) }); o += 2 + rows; }
  let p = o * 4; const bodies = sizes.map((n) => { const b = buf.subarray(p, p + n); p += n; return b; }); if (p !== buf.byteLength) throw new Error("a clip that stops early");
  return { bits, head, bodies, cuts };
}
/* every picture in the clip, in order, with the sign on it */
export function pictures(clip, sign) {
  const rows = new Map(); /* the sign's the same on every key picture, except for the picture's number */
  return clip.bodies.map((b, i) => {
    const c = clip.cuts.get(i); if (!c) return [b];
    if (!rows.has(c.id)) rows.set(c.id, Array.from({ length: SIGN.rows }, (_, r) => row(sign, r, SIGN.n, (SIGN.y + r) * SIGN.across + SIGN.x, { bits: clip.bits, head: clip.head, id: c.id })));
    const out = []; let o = 0; c.at.forEach((cut, r) => { if (cut > o) out.push(b.subarray(o, cut)); out.push(rows.get(c.id)[r]); o = cut; }); out.push(b.subarray(o)); return out;
  });
}
