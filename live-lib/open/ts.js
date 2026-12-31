/* wraps six seconds of pictures and sound the way the reels are wrapped, so the show joins on to them without a seam · CC0
   a reel's packet counters are worked out ahead of time, because every one of its pieces is a finished file. ours are made as
   they go out, and no two are the same size. so every stream in every piece is a multiple of sixteen packets long, and the
   counters, which only go up to sixteen, are always back where they started. */
const PAT = 0, PMT = 4096, VIDEO = 256, SOUND = 257, SIZE = 188, ROOM = 184;
export const FIRST = 126000, PICTURE = 3000, FRAME = 1920, PIECE = 540000; /* in ninety-thousandths of a second. the reels start at 1.4 */
const EARLY = 63000, TOGETHER = 8, LEAST = 20; /* how far the clock runs ahead of the pictures, and how many bits of sound go in one go */
const hex = (s) => Uint8Array.from(s.match(/../g), (x) => parseInt(x, 16));
const TABLES = [[PAT, hex("0000b00d0001c100000001f0002ab104b2")], [PMT, hex("0002b0170001c10000e100f0001be100f0000fe101f0002f44b99b")]]; /* copied off a reel */

const time = (kind, t) => [(kind << 4) | (Math.floor(t / 2 ** 30) & 7) << 1 | 1, (t / 2 ** 22) & 255, ((t / 2 ** 14) & 254) | 1, (t / 2 ** 7) & 255, ((t * 2) & 254) | 1];
const clock = (t) => [(t / 2 ** 25) & 255, (t / 2 ** 17) & 255, (t / 2 ** 9) & 255, (t / 2) & 255, ((t % 2) << 7) | 0x7e, 0];

/* the bits of sound in one piece: adts frames, back to back. a frame is 1024 samples, and pieces don't start on a round number of
   them, so some pieces have 281 and some have 282 */
export const frames = (b) => { const out = []; for (let o = 0; o + 7 <= b.length;) { const n = ((b[o + 3] & 3) << 11) | (b[o + 4] << 3) | (b[o + 5] >> 5); if (b[o] !== 0xff || n < 8 || o + n > b.length) throw new Error("lost the sound at " + o); out.push(b.subarray(o, o + n)); o += n; } return out; };
export const from = (piece) => Math.ceil(piece * PIECE / FRAME);

/* pictures: one list of parts for each. sound: what frames() gave. piece: which one it is in its six-minute trip */
export function wrap(pictures, sound, piece) {
  const bytes = pictures.reduce((n, p) => n + p.reduce((m, x) => m + x.length, 0), 0) + sound.reduce((n, x) => n + x.length, 0);
  let out = new Uint8Array(Math.ceil((bytes * 1.03 + 60000 + pictures.length * 400) / SIZE) * SIZE), o = 0; const count = { [PAT]: 0, [PMT]: 0, [VIDEO]: 0, [SOUND]: 0 };
  const packet = (pid, first, kind) => { if (o + SIZE > out.length) { const more = new Uint8Array(out.length + 400 * SIZE); more.set(out); out = more; } out[o] = 0x47; out[o + 1] = (first ? 0x40 : 0) | (pid >> 8); out[o + 2] = pid & 255; out[o + 3] = (kind << 4) | (count[pid]++ & 15); };
  const tables = () => { for (const [pid, t] of TABLES) { packet(pid, true, 1); out.fill(255, o + 4, o + SIZE); out.set(t, o + 4); o += SIZE; } };
  /* how many packets a run of bytes takes. to come out even, the first carries only the twenty it has to, and then `thin` of them
     carry one byte each. that works even when the sound's silence, and there's hardly anything to send */
  const needs = (n, head, thin) => { if (!thin) return 1 + Math.ceil(Math.max(0, n - ROOM + head) / ROOM); const rest = n - LEAST - thin; return rest < 0 ? NaN : 1 + thin + Math.ceil(rest / ROOM); };
  const send = (pid, parts, { pcr = null, key = false, last = false } = {}) => {
    let left = parts.reduce((n, x) => n + x.length, 0), i = 0, at = 0, first = true, thin = 0; const head = pcr === null ? 0 : 8;
    if (last) while ((count[pid] + needs(left, head, thin)) % 16 !== 0) if (++thin > 64) throw new Error("it won't come out even"); const slim = thin > 0;
    while (left) {
      const clockIn = first && pcr !== null, room = ROOM - (clockIn ? 8 : 0), take = Math.min(left, first ? (slim ? LEAST : room) : thin-- > 0 ? 1 : room), pad = room - take; packet(pid, first, clockIn || pad ? 3 : 1); let p = o + 4;
      if (clockIn || pad) {
        const len = ROOM - take - 1; out[p] = len;
        if (len) { out[p + 1] = clockIn ? 0x10 | (key ? 0x40 : 0) : 0; let q = p + 2; if (clockIn) { out.set(clock(pcr), q); q += 6; } out.fill(255, q, p + 1 + len); }
        p += 1 + len;
      }
      for (let n = take; n;) { const x = parts[i], k = Math.min(n, x.length - at); out.set(at || k < x.length ? x.subarray(at, at + k) : x, p); p += k; at += k; n -= k; if (at === x.length) { i++; at = 0; } }
      left -= take; o += SIZE; first = false;
    }
  };
  const t0 = FIRST + piece * PIECE, s0 = FIRST + from(piece) * FRAME, turns = Array.from({ length: 16 }, (_, j) => Math.floor(j * pictures.length / 16)); let s = 0;
  pictures.forEach((p, i) => {
    const t = t0 + i * PICTURE; if (turns.includes(i)) tables();
    send(VIDEO, [Uint8Array.of(0, 0, 1, 0xe0, 0, 0, 0x80, 0x80, 5, ...time(2, t)), ...p], { pcr: t - EARLY, key: i % 90 === 0, last: i === pictures.length - 1 });
    while (s < sound.length && (s0 + s * FRAME <= t || i === pictures.length - 1)) {
      const end = sound.length - s <= TOGETHER * 2 ? sound.length : s + TOGETHER, some = sound.slice(s, end), n = some.reduce((a, x) => a + x.length, 0) + 8; send(SOUND, [Uint8Array.of(0, 0, 1, 0xc0, n >> 8, n & 255, 0x80, 0x80, 5, ...time(2, s0 + s * FRAME)), ...some], { last: end === sound.length }); s = end;
    }
  });
  for (const pid in count) if (count[pid] % 16) throw new Error(`${pid} came out at ${count[pid]}`);
  return out.subarray(0, o);
}
