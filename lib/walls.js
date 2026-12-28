/* the office walls, as a film that never stops · CC0
   reels of six minutes, one after the other, forever. the clock decides which thirty seconds are on. every piece
   is moved along in time on its way out, so to a player it's one long broadcast that never starts over. the way it's
   done is the office channel's (live-lib/channel.js on the live branch). */
export const START = Date.UTC(2026, 11, 22, 12) / 1000; /* 4 am Pacific, the same clock as the channel */
export const SEG = 30, N = 12, T = 360, WINDOW = 10, WRAP = 2 ** 33;

export const at = (now) => Math.floor((now - START) / SEG);

/* a six-minute trip is one reel. the film gets longer now and then, and lib/films.js says which six minutes a longer one takes over at */
export const filmAt = (trip, films) => films.findLast((f) => trip >= f.from) ?? films[0];
export const partAt = (trip, films) => { const f = filmAt(trip, films), n = f.reels.length; return (((trip - f.from) % n) + n) % n; };

/* where one numbered piece comes from, and how far to move it. some reels were given a new first thirty seconds later on, and the rest of them is still in the folder it was in */
export function plan(seq, films) {
  const trip = Math.floor(seq / N), piece = seq % N, f = filmAt(trip, films), i = partAt(trip, films), turns = Math.floor((trip - f.from) / f.reels.length), reel = f.reels[i], cc = {};
  for (const pid in f.reels[0].cc) {
    let n = (f.cc[pid] ?? 0) + (piece && reel.more?.[pid] || 0); f.reels.forEach((r, j) => { n += r.cc[pid] * (turns + (j < i ? 1 : 0)); }); cc[pid] = ((n % 16) + 16) % 16;
  }
  return { reel, piece, file: file(reel, piece), ticks: (trip * T * 90000) % WRAP, cc };
}
export const file = (reel, piece) => "/film/" + (piece && reel.rest || reel.v) + "/" + String(piece).padStart(3, "0") + ".ts";

/* the newest thirty seconds is listed a little before it's due, so nobody waits for it */
export function playlist(now) {
  const last = at(now), first = last - WINDOW + 1, out = ["#EXTM3U", "#EXT-X-VERSION:3", "#EXT-X-TARGETDURATION:" + SEG, "#EXT-X-MEDIA-SEQUENCE:" + first, "#EXT-X-INDEPENDENT-SEGMENTS", "#EXT-X-PROGRAM-DATE-TIME:" + new Date((START + first * SEG) * 1000).toISOString()];
  for (let s = first; s <= last; s++) out.push("#EXTINF:" + SEG.toFixed(3) + ",", "walls/" + s + ".ts");
  return out.join("\n") + "\n";
}

function stamp(b, p, add) {
  let v = ((b[p] >> 1) & 7) * 2 ** 30 + ((b[p + 1] << 7) | (b[p + 2] >> 1)) * 2 ** 15 + ((b[p + 3] << 7) | (b[p + 4] >> 1)); v = (v + add) % WRAP;
  const hi = Math.floor(v / 2 ** 30), mid = Math.floor(v / 2 ** 15) & 0x7fff, lo = v % 2 ** 15;
  b[p] = (b[p] & 0xf1) | (hi << 1); b[p + 1] = mid >> 7; b[p + 2] = ((mid & 0x7f) << 1) | 1; b[p + 3] = lo >> 7; b[p + 4] = ((lo & 0x7f) << 1) | 1;
}

/* move one MPEG-TS piece later in time, in place */
export function shift(b, ticks, cc) {
  if (b.length % 188) throw new Error("not a whole number of packets");
  for (let o = 0; o < b.length; o += 188) {
    if (b[o] !== 0x47) throw new Error("lost the packets at " + o);
    const pid = ((b[o + 1] & 0x1f) << 8) | b[o + 2], kind = (b[o + 3] >> 4) & 3;
    b[o + 3] = (b[o + 3] & 0xf0) | ((b[o + 3] + (cc[pid] || 0)) & 15); let p = o + 4;
    if (kind & 2) {
      const len = b[p];
      if (len >= 7 && b[p + 1] & 0x10) { let v = b[p + 2] * 2 ** 25 + b[p + 3] * 2 ** 17 + b[p + 4] * 2 ** 9 + b[p + 5] * 2 + (b[p + 6] >> 7); v = (v + ticks) % WRAP; b[p + 2] = Math.floor(v / 2 ** 25); b[p + 3] = Math.floor(v / 2 ** 17) & 255; b[p + 4] = Math.floor(v / 2 ** 9) & 255; b[p + 5] = Math.floor(v / 2) & 255; b[p + 6] = ((v % 2) << 7) | (b[p + 6] & 0x7f); }
      p += 1 + len;
    }
    if (kind & 1 && b[o + 1] & 0x40 && pid > 31 && b[p] === 0 && b[p + 1] === 0 && b[p + 2] === 1 && b[p + 3] >= 0xc0 && b[p + 3] <= 0xef) { const f = b[p + 7] >> 6; if (f & 2) stamp(b, p + 9, ticks); if (f === 3) stamp(b, p + 14, ticks); }
  }
  return b;
}

/* what's on the wall right now. a reel is eight seconds of hello and then sixteen pieces of twenty-two seconds */
export function onNow(now, show, films = [{ from: 0, reels: show }]) {
  const trip = Math.floor((now - START) / T), r = partAt(trip, films), s = now - START - trip * T, k = s < 8 ? -1 : Math.min(15, Math.floor((s - 8) / 22));
  return { part: r + 1, of: filmAt(trip, films).reels.length, now: k < 0 ? null : show[r][k], next: k < 15 ? show[r][k + 1] : show[partAt(trip + 1, films)][0], nextIn: Math.round((8 + (k + 1) * 22 - s) * 10) / 10 };
}

/* when the owl gets to a piece next. if he's standing there now, that counts. */
export function when(slug, now, show, films = [{ from: 0, reels: show }]) {
  const r = show.findIndex((row) => row.some((p) => p.slug === slug)); if (r < 0) return null;
  const k = show[r].findIndex((p) => p.slug === slug), first = Math.floor((now - START) / T), newest = films.at(-1);
  for (let trip = first; trip <= Math.max(first, newest.from) + newest.reels.length; trip++) {
    const next = START + trip * T + 8 + 22 * k; if (partAt(trip, films) === r && now <= next + 21) return { next, every: filmAt(trip, films).reels.length * T, now: next <= now };
  }
  return null;
}

/* the parts that are on over the next day, and who's in each, for the television guide */
export function coming(now, show, films, hours = 25) {
  const first = Math.floor((now - START) / T), out = [];
  for (let trip = first; trip * T < now - START + hours * 3600; trip++) { const r = partAt(trip, films); out.push({ at: new Date((START + trip * T) * 1000).toISOString(), part: r + 1, of: filmAt(trip, films).reels.length, by: [...new Set(show[r].map((p) => p.by))] }); }
  return out;
}
