/* when they come in, and what to tell somebody about it where they are. it's all worked out on their own screen */
export const BUSY = Date.UTC(2027, 0, 4, 3, 25), OVER = BUSY + 15 * 36e5, LAST = Date.UTC(2027, 0, 13);
/* they come out of a bit of sky near the big dipper, and down here that hardly gets up */
const SOUTH = /^(?:Australia|Antarctica)\/|^Pacific\/(?:Auckland|Chatham|Fiji|Tongatapu|Apia|Noumea)$|^America\/(?:Sao_Paulo|Argentina\/.+|Buenos_Aires|Santiago|Punta_Arenas|Montevideo|Asuncion|La_Paz|Lima|Campo_Grande|Cuiaba|Bahia)$|^Africa\/(?:Johannesburg|Maputo|Harare|Lusaka|Windhoek|Gaborone|Maseru|Mbabane|Lubumbashi|Blantyre|Luanda)$|^Indian\/(?:Mauritius|Reunion|Antananarivo|Mayotte)$/;
const part = (ms, zone, o) => new Intl.DateTimeFormat("en-US", { timeZone: zone, ...o }).format(ms).replace(/\u202f/g, " ");
export const clock = (ms, zone) => part(ms, zone, { hour: "numeric", minute: "2-digit" }).toLowerCase();
export const day = (ms, zone) => part(ms, zone, { weekday: "long" });
export const city = (zone) => String(zone || "UTC").split("/").pop().replace(/_/g, " ");
const hours = (ms, zone) => { const [h, m] = part(ms, zone, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).split(":").map(Number); return h + m / 60; };
export function advice(zone, now) {
  const at = clock(BUSY, zone), d = day(BUSY, zone), h = hours(BUSY, zone);
  if (now > LAST) return { kind: "gone", head: "They’ve been and gone.", lines: ["They’ll be in again next January, on the 3rd or the 4th. They always are."] };
  if (SOUTH.test(zone)) return { kind: "south", head: "You’re a long way south for this one.", lines: ["They come out of a bit of sky near the Big Dipper, and where you are that hardly gets up at all.", "You can have the ones on this page, though."] };
  if (now > OVER) return { kind: "over", head: "You’ve missed the rush.", lines: [`They were busiest at ${at} on ${d}, where you are.`, "A few stragglers come in until about January 12. The rest will be in next January."] };
  if (h < 6.5) return { kind: "night", head: `Go out at about ${at} on ${d}.`, lines: ["That’s the middle of the night, and it’s also when they’re busiest. Where you are it’ll be dark and they’ll be high up, so you’ve got the best seats there are.", "If that’s too late for you, any time after midnight will do."] };
  if (h < 13) return { kind: "morning", head: `Go out before it gets light on ${d}.`, lines: [`They’re busiest at ${at}, but you’ll have the sun out by then.`, "The last few hours of the night before that are your best ones."] };
  return { kind: "evening", head: `Go out after midnight on ${d} night.`, lines: [`They’re busiest at ${at}${h < 18 ? ", when it’s hardly dark," : ","} and the bit of sky they come from is still low down then.`, "It climbs all night. The last few hours before it gets light on Monday are the good ones."] };
}
/* how many somebody counted, and what the card says about it */
export const MOST = 999, LONG = 24;
export const tidy = (s) => [...String(s || "").normalize("NFC").replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff<>]/g, " ").replace(/\s+/g, " ").trim()].slice(0, LONG).join("").trim();
export const count = (v) => { const s = String(v ?? "").replace(/\D/g, ""); return s === "" ? null : Math.min(MOST, Number(s.slice(0, 6))); };
export const words = (n) => n === null ? ["how many", "came in?"] : n === 0 ? ["none came in.", "i was there, though."] : n === 1 ? ["one came in.", "i saw it."] : n < 10 ? [`${n} came in.`, "i said hi to all of them."] : n < 40 ? [`${n} came in.`, "i counted."] : n < 100 ? [`${n} came in.`, "it was busy."] : [`${n} came in.`, "that’s everybody."];
export const toHash = (n, by) => n === null ? "" : `#${n}${by ? "/" + encodeURIComponent(by) : ""}`;
export function fromHash(h) { try { const m = /^#(\d{1,3})(?:\/(.*))?$/.exec(h || ""); return m ? { n: count(m[1]), by: tidy(decodeURIComponent(m[2] || "")) } : null; } catch { return null; } }
