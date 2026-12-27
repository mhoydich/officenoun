/* the finished film with its sign cut out and plain pixels put in, twice over with two different fillings,
   so we can see exactly where in the finished file each pixel of the sign ended up */
import { readFileSync, writeFileSync } from "node:fs";
import { pack } from "/tmp/live/renderer/door/pack.mjs"; import { open } from "/tmp/live/live-lib/door/clip.js"; import { SIGN } from "/tmp/live/live-lib/door/sign.js"; import { Bits, escape } from "/tmp/live/live-lib/door/h264.js";
function plain(fill, first, { bits, head, id }) {
  const s = new Bits(64 + SIGN.n * 400); s.ue(first); s.ue(7); s.ue(0); s.u(bits, 0); s.ue(id); s.u(2, 0); s.se(0); s.ue(1);
  for (let m = 0; m < SIGN.n; m++) { s.ue(25); s.align(); const o = s.p >> 3; s.b.fill(fill, o, o + 384); s.p = (o + 384) * 8; }
  s.stop(); return escape(head, s.bytes());
}
const t = Date.now(), clip = open(pack(readFileSync("/tmp/wk/all/v2.264"))); console.log("pictures", clip.bodies.length, "keys", clip.cuts.size, "bits", clip.bits, Date.now() - t, "ms");
for (const [name, fill] of [["a", 0x55], ["b", 0xaa]]) {
  const out = []; clip.bodies.forEach((b, i) => { const c = clip.cuts.get(i); if (!c) return out.push(b); let o = 0; c.at.forEach((cut, r) => { if (cut > o) out.push(b.subarray(o, cut)); out.push(plain(fill, (SIGN.y + r) * SIGN.across + SIGN.x, { bits: clip.bits, head: clip.head, id: c.id })); o = cut; }); out.push(b.subarray(o)); });
  const all = Buffer.concat(out); writeFileSync(`/tmp/wk/all/v2${name}.264`, all); console.log(name, all.length);
}
