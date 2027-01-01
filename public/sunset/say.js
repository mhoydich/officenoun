/* what there is to say about it */
const many = (n, one) => `${n} ${one}${n === 1 ? "" : "s"}`;
/* to the nearest minute, the way the almanacs do it */
export const clock = (ms, tz) => new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone: tz }).format(Math.round(ms / 6e4) * 6e4).replace(/\u202f/g, " ").toLowerCase();
export const day = (ms, tz) => new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", timeZone: tz }).format(ms);
/* 46 seconds, 1 minute 12, 2 minutes */
export function span(s) { s = Math.abs(s); const m = Math.floor(s / 60), r = s % 60; return m ? many(m, "minute") + (r ? ` ${many(r, "second")}` : "") : many(r, "second"); }
export const wait = (ms) => { const m = Math.max(1, Math.round(ms / 6e4)), h = Math.floor(m / 60); return [h && many(h, "hour"), m % 60 && many(m % 60, "minute")].filter(Boolean).join(" ") || "1 minute"; };
/* the watch's answer, and the same thing in a sentence */
export const answer = (later) => later == null ? "hard to say." : Math.abs(later) < 1 ? "to the second." : `${span(later)} ${later > 0 ? "later" : "earlier"}.`;
export function tell(place, s, now, tz) {
  const where = place.name, far = place.guess || place.near ? "" : ", by your clock";
  if (s.none) return s.up ? [`The sun isn’t going down in ${where} today.`, s.back ? `The next sunset’s on ${day(s.back, tz)}.` : "", ""] : [`The sun’s not coming up in ${where} today.`, s.back ? `It’ll be back on ${day(s.back, tz)}, for a minute or two.` : "", ""];
  const later = s.later == null ? null : Math.abs(s.later) < 1 ? "at the same time, to the second. That hardly ever happens." : answer(s.later);
  const one = s.gone ? `It went down at ${clock(s.ms, tz)} in ${where}${far}.` : s.ms - now > 432e5 ? `The next one’s at ${clock(s.ms, tz)} in ${where}${far}.` : `Sunset’s at ${clock(s.ms, tz)} in ${where}${far}.`;
  const two = s.ms - now > 432e5 ? (later ? `The one after that’s ${later}` : "") : later ? `Tomorrow it’s ${later}` : "Tomorrow there isn’t one.";
  const three = s.month == null ? "" : Math.abs(s.month) < 1 ? "A month from now it’ll be about the same." : `A month from now it’ll be ${many(Math.abs(s.month), "minute")} ${s.month > 0 ? "later" : "earlier"}.`;
  return [one, two, three];
}
/* who's there and who's talking, by where the sun is. tick is every few seconds */
export function scene(s, alt, tick, past = 0) {
  const all = undefined, couch = ["couch"]; if (s.none) return s.up ? { who: all, by: "watch", say: tick % 3 ? "" : "any minute now." } : { who: couch, by: "couch", say: "i’m saving our spots." };
  if (alt < -12) return { who: couch, by: "couch", say: "i’m saving our spots." };
  if (alt <= -.833) { if (!past) return { who: all, by: "", say: "" }; if (past < 9e4) return { who: all, by: "mug", say: "i blinked." }; return tick % 3 === 0 ? { who: all, by: "couch", say: "same time tomorrow?" } : tick % 3 === 1 ? { who: all, by: "watch", say: answer(s.later) } : { who: all, by: "", say: "" }; }
  if (alt <= 0) return { who: all, by: "", say: "" }; if (alt < 6) return { who: all, by: "pencil", say: tick % 3 ? "" : "here it goes." }; if (alt < 14) return { who: all, by: "couch", say: tick % 3 ? "" : "not long now." };
  return { who: all, by: "owl", say: tick % 3 ? "" : "you’re early." };
}
/* #Tokyo,35.7,139.7 */
export function fromLink(hash) { try { const m = decodeURIComponent(hash.replace(/^#/, "")).match(/^([^,<>]{1,40}),(-?\d{1,2}(?:\.\d+)?),(-?\d{1,3}(?:\.\d+)?)$/); if (!m || Math.abs(+m[2]) > 90 || Math.abs(+m[3]) > 180) return null; return { name: m[1].trim(), lat: +m[2], lon: +m[3] }; } catch { return null; } }
export const toLink = (p) => `#${encodeURIComponent(p.name)},${p.lat.toFixed(1)},${p.lon.toFixed(1)}`;
const plain = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f’'.\-]/g, "").replace(/ł/g, "l").replace(/ø/g, "o").trim();
const land = (c) => { const [a, b] = c.split("-"); try { const n = new Intl.DisplayNames(["en"], { type: "region" }).of(a) || a; return b ? `${b}, ${a === "US" ? "USA" : n}` : n; } catch { return c; } };
export const towns = (T) => T.split("\n").map((l) => { const [n, c, a, b] = l.split("|"); return { name: n, land: c, k: plain(n), lat: a / 50, lon: b / 50 }; });
export function match(q, list, n = 6) { const k = plain(q.split(",")[0]); if (k.length < 2) return []; return [...list.filter((t) => t.k === k), ...list.filter((t) => t.k !== k && t.k.startsWith(k))].slice(0, n).map((t) => ({ ...t, land: land(t.land) })); }
