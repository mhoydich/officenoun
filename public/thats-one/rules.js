/* one mark a day. the wall's kept in your own browser and nowhere else */
const z = (n) => String(n).padStart(2, "0"), DAY = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
export const MOST = 2000, LONG = 32;
export const clean = (s) => [...String(s ?? "").replace(/[\u0000-\u001f\u007f<>]/g, " ").replace(/\s+/g, " ").trim()].slice(0, LONG).join("").trim();
export const key = (d) => `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
const noon = (k) => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d, 12); };
export const before = (k, n = 1) => { const d = noon(k); d.setDate(d.getDate() - n); return key(d); };
export const apart = (a, b) => Math.round((noon(b) - noon(a)) / 864e5);
export const tidy = (o) => ({ what: clean(o?.what), marks: [...new Set((Array.isArray(o?.marks) ? o.marks : []).filter((k) => typeof k === "string" && DAY.test(k)))].sort().slice(-MOST) });
export const add = (w, k) => tidy({ ...w, marks: [...w.marks, k] });

const ONES = ["none", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"], TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
export const words = (n) => n < 20 ? ONES[n] : n < 100 ? TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : "") : n < 1000 ? `${n < 200 ? "a" : ONES[Math.floor(n / 100)]} hundred${n % 100 ? ` and ${words(n % 100)}` : ""}` : String(n);
const up = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/* who turns up, and what they say about it */
export const GUESTS = [
  { at: 7, who: ["calendar"], says: "that’s a week." },
  { at: 14, who: ["owl"], says: "two weeks. who knew?" },
  { at: 21, who: ["mug"], says: "i’d have stopped by now." },
  { at: 31, who: ["bell"], says: "that’s a whole month." },
  { at: 50, who: ["craig"], says: "who’s drawing on my wall?" },
  { at: 75, who: ["goldfish"], says: "is it still tuesday?" },
  { at: 100, who: ["couch", "mug"], says: "that’s a hundred." },
  { at: 200, who: ["craig"], says: "fine. keep going." },
  { at: 365, who: ["couch", "mug"], says: "that’s all of them." },
];
export const guest = (n) => GUESTS.find((g) => g.at === n);
/* what he says when he's done one */
export const after = (n) => guest(n + 1) ? "one more and somebody’s coming." : n === 5 ? "that one’s my favorite." : n === 4 ? "tomorrow i get a run-up." : `that’s ${words(n)}.`;
/* and when you poke him */
export const POKES = ["i can do this all year.", "mind the point.", "it doesn’t hurt. it’s graphite.", "i was a whole pencil once.", "tomorrow, same place.", "i’ve got plenty left."];

/* the big words and the small ones. today: a day, like 2027-01-01 */
export function state(w, today) {
  const n = w.marks.length, last = w.marks[n - 1], it = w.what || "it";
  if (!n && !w.what) return { kind: "new", h: "One a day", say: "Pick something to do every day. When you’ve done it, he puts a mark on the wall. He uses his head." };
  if (!n) return { kind: "ready", h: up(it), say: "Come and find him when you’ve done it. He’ll be here." };
  if (last >= today) return { kind: "done", h: `That’s ${words(n)}`, say: n === 365 ? "That’s a whole year. He could do with sharpening." : `That’s today done. Come back tomorrow and he’ll do another one.` };
  const gone = apart(last, today) - 1; return { kind: "back", h: `${up(words(n))} so far`, say: gone < 1 ? "He’s ready when you are." : gone === 1 ? "Nobody came in yesterday. That’s fine, he hasn’t rubbed any out." : `It’s been ${words(Math.min(gone, 999))} days, and every one of your marks is still here. He doesn’t rub any out.`, missed: gone };
}

/* he's doing one a day himself. there's a few seconds of it every evening, at 8:58 in California */
export const LAST = 31, OPENS = Date.UTC(2027, 0, 2, 4, 58, 20);
export const his = (now) => Math.max(0, Math.min(LAST, Math.floor((+now - OPENS) / 864e5) + 1));
export const through = (now) => +now >= OPENS + LAST * 864e5;
export const reel = (n) => `days/${String(n).padStart(2, "0")}`;

/* doing it with somebody. the link's only got the thing in it */
export const SITE = "https://officenoun.xyz/thats-one/";
export const toLink = (what) => SITE + (clean(what) ? `#${encodeURIComponent(clean(what))}` : "");
export const fromLink = (hash) => { try { return clean(decodeURIComponent(String(hash || "").replace(/^#/, ""))); } catch { return ""; } };

/* eight o'clock, every evening, for thirty days. it goes by wherever you are */
const esc = (s) => s.replace(/([\\;,])/g, "\\$1");
export function reminder(w, now) {
  const d = new Date(now); if (d.getHours() >= 20) d.setDate(d.getDate() + 1); const day = key(d).replaceAll("-", ""), stamp = new Date(now).toISOString().replace(/[-:]|\.\d+/g, "");
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Office Noun//thats-one//EN", "BEGIN:VEVENT", `UID:thats-one-${stamp}@officenoun.xyz`, `DTSTAMP:${stamp}`, `DTSTART:${day}T200000`, `DTEND:${day}T200500`, "RRULE:FREQ=DAILY;COUNT=30", `SUMMARY:${esc(w.what ? `Did you do it? ${up(w.what)}` : "Did you do it?")}`, "DESCRIPTION:He’s waiting by the wall. https://officenoun.xyz/thats-one/", "URL:https://officenoun.xyz/thats-one/", "TRANSP:TRANSPARENT", "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:Did you do it?", "TRIGGER:PT0S", "END:VALARM", "END:VEVENT", "END:VCALENDAR", ""].join("\r\n");
}

/* how many marks go on a row of the picture, and how big, so they all fit */
export function fold(n, W, H) { const gates = Math.max(1, Math.ceil(n / 5)); for (let S = 15; S > 1.2; S -= .25) { const cols = Math.floor((W + 6 * S) / (27 * S)), rows = Math.ceil(gates / Math.max(1, cols)); if (cols > 0 && rows * 23 * S <= H) return { S, cols, rows }; } return { S: 1.2, cols: Math.floor(W / 32.4), rows: Math.ceil(gates / Math.floor(W / 32.4)) }; }
