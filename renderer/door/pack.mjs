/* turns a finished .264 into a .bin the front door can write on.   node pack.mjs IN.264 OUT.bin
   the picture's in slices of 40 squares. the ones under the sign are taken out: on a key picture we note where they
   went, and on the others "same as before" goes in for good. */
import { readFileSync, writeFileSync } from "node:fs";
import { same } from "../../live-lib/door/h264.js";
import { SIGN } from "../../live-lib/door/sign.js";
class Read { constructor(b) { const o = []; let z = 0; for (const x of b) { if (z >= 2 && x === 3) { z = 0; continue; } o.push(x); z = x ? 0 : z + 1; } this.b = o; this.p = 0; }
  u(n) { let v = 0; while (n--) { v = v * 2 + ((this.b[this.p >> 3] >> (7 - (this.p & 7))) & 1); this.p++; } return v; }
  ue() { let n = 0; while (!this.u(1)) n++; return 2 ** n - 1 + this.u(n); } se() { const k = this.ue(); return k & 1 ? (k + 1) / 2 : -k / 2; } }
function nals(d) { const at = []; for (let i = 0; i + 3 < d.length; i++) if (!d[i] && !d[i + 1] && d[i + 2] === 1) { at.push(i); i += 2; } return at.map((a, i) => { let e = at[i + 1] ?? d.length; while (e > a + 3 && !d[e - 1]) e--; return d.subarray(a + 3, e); }); }
export function sps(n) { const r = new Read(n.subarray(1)), o = { profile: r.u(8) }; r.u(8); o.level = r.u(8); r.ue(); if (o.profile === 100) { o.chroma = r.ue(); r.ue(); r.ue(); r.u(1); if (r.u(1)) throw new Error("scaling lists"); } o.bits = r.ue() + 4; o.poc = r.ue(); if (o.poc !== 2) throw new Error("poc " + o.poc); o.refs = r.ue(); r.u(1); o.w = r.ue() + 1; o.h = r.ue() + 1; o.frames = r.u(1); return o; }
export function pps(n) { const r = new Read(n.subarray(1)), o = {}; r.ue(); r.ue(); o.cabac = r.u(1); o.pocp = r.u(1); o.groups = r.ue(); o.ref0 = r.ue(); r.ue(); o.wp = r.u(1); r.u(2); o.qp = r.se() + 26; r.se(); r.se(); o.deblock = r.u(1); o.cip = r.u(1); o.red = r.u(1); return o; }
const code = (n) => { const o = new Uint8Array(n.length + 3); o[2] = 1; o.set(n, 3); return o; };
export function pack(d) {
  let S, P; const pics = []; let cur;
  for (const n of nals(d)) {
    const t = n[0] & 31;
    if (t === 9) { cur = { parts: [code(n)], cuts: [], key: false }; pics.push(cur); }
    else if (t === 7) { S = sps(n); cur.parts.push(code(n)); } else if (t === 8) { P = pps(n); if (P.cabac || P.pocp || P.groups || P.ref0 || P.wp || !P.deblock || P.red) throw new Error("pps " + JSON.stringify(P)); cur.parts.push(code(n)); }
    else if (t === 1 || t === 5) {
      const r = new Read(n.subarray(1, 24)), first = r.ue(), kind = r.ue(); r.ue(); const frame = r.u(S.bits), id = t === 5 ? r.ue() : 0, x = first % S.w, y = Math.floor(first / S.w);
      if ((kind % 5 === 2) !== (t === 5)) throw new Error("an odd kind of slice"); if (first % SIGN.n) throw new Error("a slice that starts at " + first);
      cur.key = t === 5; cur.frame = frame;
      if (x === SIGN.x && y >= SIGN.y && y < SIGN.y + SIGN.rows) { if (cur.key) { cur.cuts.push(cur.parts.reduce((a, b) => a + b.length, 0)); cur.id = id; cur.head = n[0]; } else cur.parts.push(same(first, SIGN.n, { frame, bits: S.bits, head: n[0] })); }
      else cur.parts.push(code(n));
    }
  }
  const keys = pics.filter((p) => p.key); if (keys.some((k) => k.cuts.length !== SIGN.rows)) throw new Error("cuts");
  const bodies = pics.map((p) => Buffer.concat(p.parts)), head = [0x524f4f44, pics.length, keys.length, SIGN.rows, S.bits, keys[0].head];
  bodies.forEach((b) => head.push(b.length)); keys.forEach((k) => head.push(pics.indexOf(k), k.id, ...k.cuts));
  return Buffer.concat([Buffer.from(Uint32Array.from(head).buffer), ...bodies]);
}
if (process.argv[2]) { const out = pack(readFileSync(process.argv[2])); writeFileSync(process.argv[3], out); console.log(process.argv[3].split("/").at(-1), out.length); }
