/* cutting the film up for youtube, and the pace it's sent at · CC0
   youtube takes a live stream as small files over https: five seconds each at most, and every one starts with a keyframe. */
import { SEG, START } from "./walls.js";
export const STATION = "https://walls-tv.officenoun.pages.dev/walls/", DOOR = "https://a.upload.youtube.com/http_upload_hls";
export const LEAD = 60, PER = 8; /* sent a minute early; seven of four seconds and one of two */
export const isKey = (k) => typeof k === "string" && /^[A-Za-z0-9_-]{16,80}$/.test(k);
/* the key on its own, or the whole address youtube shows with the key in it */
export const tidy = (k) => { const s = String(k ?? "").replace(/\s/g, ""), m = /[?&]cid=([^&]+)/.exec(s); return m ? m[1] : s; };

/* where a thirty-second piece can be cut: the table (stream 0) in front of every second keyframe */
export function cuts(b) {
  const tables = []; for (let o = 0; o < b.length; o += 188) if (!(b[o + 1] & 31) && !b[o + 2]) tables.push(o);
  const out = []; for (let i = 0; i < tables.length; i += 2) out.push({ from: tables[i], to: tables[i + 2] ?? b.length, t: i * 2, lasts: Math.min(2, tables.length - i) * 2 });
  return out;
}
export const fileName = (base, seq) => "walls" + base.toString(36) + "-" + seq + ".ts";

/* the list youtube reads: this file, and up to two before it if this run sent them */
export function list(base, seq, from) {
  const first = Math.max(from, seq - 2), out = ["#EXTM3U", "#EXT-X-VERSION:3", "#EXT-X-TARGETDURATION:4", "#EXT-X-MEDIA-SEQUENCE:" + first];
  for (let s = first; s <= seq; s++) out.push("#EXTINF:" + (s % PER === PER - 1 ? 2 : 4).toFixed(3) + ",", fileName(base, s));
  return out.join("\n") + "\n";
}

/* one minute of film: two pieces, sixteen files. t is the minute cloudflare woke us up for. */
export async function minute(t, { base, load, send, now, sleep }) {
  const first = Math.round((t + LEAD - START) / SEG), said = []; let from;
  for (let n = first; n < first + 60 / SEG; n++) {
    if (n < base) continue;
    const b = await load(n); if (!b) { said.push(n + " wouldn't load"); from = undefined; continue; }
    const files = cuts(b); if (files.length !== PER) { said.push(n + " cut into " + files.length); from = undefined; continue; }
    for (const [i, c] of files.entries()) {
      const early = START + n * SEG + c.t - LEAD - now(); if (early > 0) await sleep(early * 1000);
      const seq = (n - base) * PER + i; from ??= seq;
      let video = await send(fileName(base, seq), b.subarray(c.from, c.to)); if (video >= 500) { await sleep(400); video = await send(fileName(base, seq), b.subarray(c.from, c.to)); }
      const text = await send("walls.m3u8", list(base, seq, from));
      if (![video, text].every((s) => s >= 200 && s < 300)) said.push(seq + " " + video + "/" + text);
      if ([video, text].some((s) => s === 400 || s === 401 || s === 403 || s === 405)) return { first, said, stopped: true };
    }
  }
  return { first, said };
}
