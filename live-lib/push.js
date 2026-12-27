/* the holiday window, handed on to youtube · CC0
   youtube takes a live stream as small files over https: five seconds each at most, and every one has to start with a
   keyframe. ours are thirty seconds long, so each is cut into eight on the way past. there's a keyframe every two
   seconds, with the tables youtube wants sitting right in front of it, so nothing gets encoded again.
   nothing in here keeps the key, prints it or sends it anywhere but youtube. whoever calls brings it with them. */
import { START, at, shift } from "./channel.js";
import { onTrip } from "./programme.js";

export const DOOR = "https://a.upload.youtube.com/http_upload_hls";
export const LEAD = 20; /* it takes about that long to come out the other end, so it's sent that much early */
export const PER = 8; /* seven of four seconds and one of two */
export const isKey = (k) => typeof k === "string" && /^[A-Za-z0-9_-]{16,80}$/.test(k);

/* where a thirty-second piece can be cut: the table (stream 0) in front of every second keyframe */
export function cuts(b) {
  const tables = []; for (let o = 0; o < b.length; o += 188) if (!(b[o + 1] & 31) && !b[o + 2]) tables.push(o);
  const out = []; for (let i = 0; i < tables.length; i += 2) out.push({ from: tables[i], to: tables[i + 2] ?? b.length, t: i * 2, lasts: Math.min(2, tables.length - i) * 2 });
  return out;
}
const lasts = (seq) => (seq % PER === PER - 1 ? 2 : 4);
export const fileName = (base, seq) => "w" + base.toString(36) + "-" + seq + ".ts";

/* the list youtube reads: this one and the two before it, if we sent them */
export function list(base, seq, from) {
  const first = Math.max(from, seq - 2), out = ["#EXTM3U", "#EXT-X-VERSION:3", "#EXT-X-TARGETDURATION:4", "#EXT-X-MEDIA-SEQUENCE:" + first];
  for (let s = first; s <= seq; s++) out.push("#EXTINF:" + lasts(s).toFixed(3) + ",", fileName(base, s));
  return out.join("\n") + "\n";
}

/* one of our thirty-second pieces, cut up and sent at the pace it's watched. n is its number, base is the number the
   stream began at, and from is the first small file of this unbroken run. says how it went, and what comes next. */
export async function push({ n, base, from, schedule, reels, load, send, sleep, now }) {
  const unit = Object.values(reels)[0], trip = Math.floor(n / unit.n), on = onTrip(trip, schedule, reels), codes = [];
  const b = shift(await load(on.reel.v, n % unit.n), (trip - Math.floor(base / unit.n)) * unit.T * 90000, 1, { cc: on.cc });
  const pieces = cuts(b), start = (n - base) * PER; if (from === undefined) from = start;
  if (pieces.length !== PER) throw new Error("cut into " + pieces.length);
  for (const [i, c] of pieces.entries()) {
    const early = START + n * unit.seg + c.t - LEAD - now(); if (early > 0) await sleep(early * 1000);
    const seq = start + i, body = b.subarray(c.from, c.to);
    let video = await send(fileName(base, seq), body); if (video >= 500) { await sleep(400); video = await send(fileName(base, seq), body); }
    const text = await send("window.m3u8", list(base, seq, from)); codes.push(video + "/" + text);
    if ([video, text].some((s) => s === 400 || s === 401 || s === 403 || s === 405)) return { ok: false, n, base, reel: on.reel.v, codes };
  }
  return { ok: codes.every((c) => /^2\d\d\/2\d\d$/.test(c)), n, base, from, next: n + 1, reel: on.reel.v, codes };
}

/* which piece to send: the one asked for, unless it's too long ago to be live any more */
export function choose(asked, clock, unit) {
  const due = at(clock + LEAD, unit); return Number.isInteger(asked) && asked >= due - 2 && asked <= due + 2 ? asked : due;
}
