/* the office channel · CC0
   One finished six-minute reel, played forever. A viewer (or X) asks for the playlist, and the clock decides which
   piece is on. Every trip round the reel gets later timestamps, so to a player it is one long unbroken broadcast. */
export const START = Date.UTC(2026, 11, 22, 12) / 1000; /* 4 am Pacific, when the office day begins */
export const DAY = 86400, WINDOW = 10, WRAP = 2 ** 33;

export function at(now, reel) { return Math.floor((now - START) / reel.seg); }

/* where one numbered piece of the broadcast comes from */
export function plan(seq, reel) {
  const perDay = DAY / reel.seg, day = Math.floor(seq / perDay), inDay = seq - day * perDay, trip = Math.floor(inDay / reel.n);
  return { day, trip, piece: inDay % reel.n, ticks: trip * reel.T * 90000, first: inDay === 0 };
}

export function playlist(now, reel) {
  const last = at(now, reel) - 1, first = last - WINDOW + 1, out = ["#EXTM3U", "#EXT-X-VERSION:3", "#EXT-X-TARGETDURATION:" + reel.seg, "#EXT-X-MEDIA-SEQUENCE:" + first, "#EXT-X-DISCONTINUITY-SEQUENCE:" + plan(first - 1, reel).day, "#EXT-X-INDEPENDENT-SEGMENTS"];
  for (let s = first; s <= last; s++) {
    if (plan(s, reel).first) out.push("#EXT-X-DISCONTINUITY");
    if (s === first || plan(s, reel).first) out.push("#EXT-X-PROGRAM-DATE-TIME:" + new Date((START + s * reel.seg) * 1000).toISOString());
    out.push("#EXTINF:" + reel.seg.toFixed(3) + ",", "s/" + s + ".ts");
  }
  return out.join("\n") + "\n";
}

export function onNow(now, reel) {
  const t = (((now - START) % reel.T) + reel.T) % reel.T; let i = reel.chapters.length - 1;
  while (i > 0 && reel.chapters[i].at > t) i--;
  const c = reel.chapters, next = c[(i + 1) % c.length]; return { at: t, now: c[i], next, nextIn: ((next.at - t) % reel.T + reel.T) % reel.T };
}

function stamp(b, p, add) {
  let v = ((b[p] >> 1) & 7) * 2 ** 30 + ((b[p + 1] << 7) | (b[p + 2] >> 1)) * 2 ** 15 + ((b[p + 3] << 7) | (b[p + 4] >> 1)); v = (v + add) % WRAP;
  const hi = Math.floor(v / 2 ** 30), mid = Math.floor(v / 2 ** 15) & 0x7fff, lo = v % 2 ** 15;
  b[p] = (b[p] & 0xf1) | (hi << 1); b[p + 1] = mid >> 7; b[p + 2] = ((mid & 0x7f) << 1) | 1; b[p + 3] = lo >> 7; b[p + 4] = ((lo & 0x7f) << 1) | 1;
}

/* move one MPEG-TS piece later in time, in place */
export function shift(b, ticks, trips, reel) {
  if (b.length % 188) throw new Error("not a whole number of packets");
  for (let o = 0; o < b.length; o += 188) {
    if (b[o] !== 0x47) throw new Error("lost the packets at " + o);
    const pid = ((b[o + 1] & 0x1f) << 8) | b[o + 2], kind = (b[o + 3] >> 4) & 3, add = ((reel.cc[pid] || 0) * trips) & 15;
    b[o + 3] = (b[o + 3] & 0xf0) | ((b[o + 3] + add) & 15); let p = o + 4;
    if (kind & 2) {
      const len = b[p];
      if (len >= 7 && b[p + 1] & 0x10) { let v = b[p + 2] * 2 ** 25 + b[p + 3] * 2 ** 17 + b[p + 4] * 2 ** 9 + b[p + 5] * 2 + (b[p + 6] >> 7); v = (v + ticks) % WRAP; b[p + 2] = Math.floor(v / 2 ** 25); b[p + 3] = Math.floor(v / 2 ** 17) & 255; b[p + 4] = Math.floor(v / 2 ** 9) & 255; b[p + 5] = Math.floor(v / 2) & 255; b[p + 6] = ((v % 2) << 7) | (b[p + 6] & 0x7f); }
      p += 1 + len;
    }
    if (kind & 1 && b[o + 1] & 0x40 && pid > 31 && b[p] === 0 && b[p + 1] === 0 && b[p + 2] === 1 && b[p + 3] >= 0xc0 && b[p + 3] <= 0xef) { const f = b[p + 7] >> 6; if (f & 2) stamp(b, p + 9, ticks); if (f === 3) stamp(b, p + 14, ticks); }
  }
  return b;
}
