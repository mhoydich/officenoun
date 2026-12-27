/* the front door · writing on a finished picture · CC0
   the walking is encoded once, ahead of time. the sign over the door changes with every trade, so its part of each
   picture is written here, a few hundred little squares at a time, and slipped in between the finished ones. it's
   ordinary h.264: a picture is made of slices, ours are 40 squares long, and the sign's are the ones we write.
   a square with writing on it goes in as plain pixels. one that's all the same colour as the square to its left
   just says so. on the pictures in between, the sign says "same as before", which takes about ten bytes a row. */
export class Bits {
  constructor(size) { this.b = new Uint8Array(size); this.p = 0; }
  u(n, v) { for (let i = n - 1; i >= 0; i--, this.p++) if ((v >>> i) & 1) this.b[this.p >> 3] |= 128 >> (this.p & 7); }
  ue(v) { const n = 32 - Math.clz32(v + 1); this.u(n - 1, 0); this.u(n, v + 1); }
  se(v) { this.ue(v > 0 ? 2 * v - 1 : -2 * v); }
  align() { this.p = (this.p + 7) & ~7; }
  stop() { this.u(1, 1); this.align(); }
  bytes() { return this.b.subarray(0, this.p >> 3); }
}
/* three bytes in a row that look like a start code get a 3 put between them */
export function escape(head, body) {
  let extra = 0, zeros = 0; for (const x of body) { if (zeros >= 2 && x <= 3) { extra++; zeros = 0; } zeros = x ? 0 : zeros + 1; }
  const out = new Uint8Array(4 + body.length + extra); out[2] = 1; out[3] = head; let o = 4; zeros = 0;
  if (!extra) { out.set(body, 4); return out; }
  for (const x of body) { if (zeros >= 2 && x <= 3) { out[o++] = 3; zeros = 0; } out[o++] = x; zeros = x ? 0 : zeros + 1; }
  return out;
}
const KEY = 7, NEXT = 5; /* every slice of the picture is an I, or every one's a P */

/* "same as before", for n squares from the one numbered first */
export function same(first, n, { frame, bits, head }) {
  const w = new Bits(24); w.ue(first); w.ue(NEXT); w.ue(0); w.u(bits, frame); w.u(1, 0); w.u(1, 0); if (head >> 5) w.u(1, 0); w.se(0); w.ue(1); w.ue(n); w.stop();
  return escape(head, w.bytes());
}

/* one row of squares. y, u and v are the whole sign; row is which sixteen lines of it; n is how many squares across */
export function row({ y, u, v, w }, r, n, first, { bits, head, id }) {
  const s = new Bits(64 + n * 400), c = w / 2; s.ue(first); s.ue(KEY); s.ue(0); s.u(bits, 0); s.ue(id); s.u(2, 0); s.se(0); s.ue(1);
  let last = null; /* what's down the right-hand side of the square before: one colour, or null */
  for (let m = 0; m < n; m++) {
    const Y0 = r * 16 * w + m * 16, C0 = r * 8 * c + m * 8, a = y[Y0], b = u[C0], d = v[C0]; let flat = true;
    for (let j = 0; flat && j < 16; j++) for (let i = 0, o = Y0 + j * w; i < 16; i++) if (y[o + i] !== a) { flat = false; break; }
    for (let j = 0; flat && j < 8; j++) for (let i = 0, o = C0 + j * c; i < 8; i++) if (u[o + i] !== b || v[o + i] !== d) { flat = false; break; }
    if (flat && last && last.a === a && last.b === b && last.d === d) {
      s.ue(3); s.ue(0); s.se(0); if (last.plain) s.u(6, 3); else s.u(1, 1); /* a flat square, the colour of the one before, nothing left over */
      last = { a, b, d, plain: false }; continue;
    }
    s.ue(25); s.align(); let o = s.p >> 3;
    for (let j = 0; j < 16; j++, o += 16) s.b.set(y.subarray(Y0 + j * w, Y0 + j * w + 16), o);
    for (let j = 0; j < 8; j++, o += 8) s.b.set(u.subarray(C0 + j * c, C0 + j * c + 8), o);
    for (let j = 0; j < 8; j++, o += 8) s.b.set(v.subarray(C0 + j * c, C0 + j * c + 8), o);
    s.p = o * 8;
    let edge = true; const ea = y[Y0 + 15], eb = u[C0 + 7], ed = v[C0 + 7];
    for (let j = 1; edge && j < 16; j++) edge = y[Y0 + j * w + 15] === ea; for (let j = 1; edge && j < 8; j++) edge = u[C0 + j * c + 7] === eb && v[C0 + j * c + 7] === ed;
    last = edge ? { a: ea, b: eb, d: ed, plain: true } : null;
  }
  s.stop(); return escape(head, s.bytes());
}
