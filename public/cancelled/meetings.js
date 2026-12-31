/* meetings that aren't happening. pure: nothing here touches the page. */
import { hash } from "../returns/rules.js";
export const HOME = "https://officenoun.xyz/cancelled/";
/* what it was, why it's off, and who isn't coming */
export const MEETINGS = [
  { id: "alignment", what: "Alignment", why: "We’re aligned.", who: ["owl", "gavel", "mug"] },
  { id: "brainstorm", what: "Brainstorm", why: "Somebody had it in the shower.", who: ["pencil", "owl", "couch"] },
  { id: "catch-up", what: "Catch-up", why: "We’re caught up.", who: ["mug", "couch", "watch"] },
  { id: "team-building", what: "Team building", why: "The team’s built.", who: ["gavel", "pencil", "watch"] },
  { id: "quick-call", what: "A quick call", why: "It was an email.", who: ["watch", "owl", "pencil"] },
  { id: "low-hanging-fruit", what: "Low-hanging fruit", why: "We ate it.", who: ["mug", "owl", "gavel"] },
  { id: "the-couch", what: "A word with the couch", why: "It’s got somebody on it.", who: ["couch", "pencil", "mug"] },
  { id: "lessons-learned", what: "Lessons learned", why: "We’ve learned them.", who: ["owl", "watch", "couch"] },
  { id: "deep-dive", what: "Deep dive", why: "It was four feet.", who: ["pencil", "gavel", "owl"] },
  { id: "pre-meeting", what: "The pre-meeting", why: "We had a meeting about it.", who: ["gavel", "watch", "mug"] },
  { id: "printer", what: "Training on the new printer", why: "It’s asked for some space.", who: ["mug", "pencil", "owl"] },
  { id: "all-hands", what: "All hands", why: "We counted. It’s an odd number.", who: ["couch", "gavel", "watch"] }
];
const NGA = "the National Gallery of Art", MET = "the Met", nga = (id) => `https://www.nga.gov/artworks/${id}`, met = (id) => `https://www.metmuseum.org/art/collection/search/${id}`;
/* people who are good at it */
export const REST = [
  { id: "sargent", title: "Nonchaloir (Repose)", by: "John Singer Sargent", year: "1911", at: NGA, url: nga(35080), say: "She had the 2:30 cancelled too." },
  { id: "inman", title: "Rip Van Winkle Awakening from his Long Sleep", by: "Henry Inman", year: "1823", at: NGA, url: nga(214256), say: "He only meant to close his eyes." },
  { id: "cassatt", title: "Little Girl in a Blue Armchair", by: "Mary Cassatt", year: "1878", at: NGA, url: nga(61368), say: "She’s cleared her afternoon." },
  { id: "manet", title: "Boating", by: "Édouard Manet", year: "1874", at: MET, url: met(436947), say: "He’s got a hard stop at four." },
  { id: "mayer", title: "Leisure and Labor", by: "Frank Blackwell Mayer", year: "1858", at: NGA, url: nga(166461), say: "One of them’s had his cancelled." },
  { id: "vermeer", title: "A Maid Asleep", by: "Johannes Vermeer", year: "about 1656", at: MET, url: met(437878), say: "She’s just resting her eyes." },
  { id: "bruegel", title: "The Harvesters", by: "Pieter Bruegel the Elder", year: "1565", at: MET, url: met(435809), say: "Find the one lying down. That’s you." },
  { id: "homer", title: "Breezing Up (A Fair Wind)", by: "Winslow Homer", year: "1876", at: NGA, url: nga(30228), say: "There’s no signal out there." },
  { id: "pissarro", title: "Young Peasant Girls Resting in the Fields near Pontoise", by: "Camille Pissarro", year: "1882", at: NGA, url: nga(164952), say: "They’re not talking about work." },
  { id: "brown", title: "The Longshoremen’s Noon", by: "John George Brown", year: "1879", at: NGA, url: nga(166433), say: "That’s what a lunch hour used to look like." }
];
export const credit = (r) => `${r.title}, ${r.by}, ${r.year}`;
export const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], CODE = ["MO", "TU", "WE", "TH", "FR"];
const Two = (n) => String(n).padStart(2, "0"), good = (t) => /^([01]\d|2[0-3]):[0-5]\d$/.test(t || "") ? t : "15:00";
/* o: { m: which meeting, day: 1 Monday to 5 Friday, at: "15:00", weekly } */
export const tidy = (o) => ({ m: MEETINGS.some((x) => x.id === o.m) ? o.m : MEETINGS[0].id, day: [1, 2, 3, 4, 5].includes(Number(o.day)) ? Number(o.day) : 4, at: good(o.at), weekly: !!o.weekly });
export const meeting = (o) => MEETINGS.find((x) => x.id === o.m) || MEETINGS[0];
/* each meeting opens on a different picture, and the next time round it's another one */
export const restFor = (o, turn = 0) => REST[(MEETINGS.findIndex((x) => x.id === meeting(o).id) + turn * 3) % REST.length];
export const link = (raw) => { const o = tidy(raw); return `${HOME}#${o.m}~${o.day}~${o.at.replace(":", "")}${o.weekly ? "~w" : ""}`; };
export function open(h) { const b = String(h || "").replace(/^#/, "").split("~"); if (!MEETINGS.some((x) => x.id === b[0])) return null; return tidy({ m: b[0], day: b[1], at: /^\d{4}$/.test(b[2] || "") ? `${b[2].slice(0, 2)}:${b[2].slice(2)}` : "", weekly: b[3] === "w" }); }
export const clock = (t) => { const [h, m] = t.split(":").map(Number); return `${h % 12 || 12}:${Two(m)}`; };
export const ends = (t) => { const [h, m] = t.split(":").map(Number), n = (h * 60 + m + 30) % 1440; return `${Two(Math.floor(n / 60))}:${Two(n % 60)}`; };
const half = (t) => Number(t.split(":")[0]) < 12 ? "am" : "pm";
export const span = (o) => `${clock(o.at)} to ${clock(ends(o.at))} ${half(ends(o.at))}`;
/* the next one of those that hasn't started */
export function next(o, now) { const [h, m] = o.at.split(":").map(Number), d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m); while (d.getDay() !== o.day || d <= now) d.setDate(d.getDate() + 1); return d; }
const local = (d) => `${d.getFullYear()}${Two(d.getMonth() + 1)}${Two(d.getDate())}T${Two(d.getHours())}${Two(d.getMinutes())}00`;
export const title = (o) => `Cancelled: ${meeting(o).what[0].toLowerCase()}${meeting(o).what.slice(1)}`;
export const about = (o, r) => `${meeting(o).why}\n\nThe half hour’s yours. Nobody needs anything from you until ${clock(ends(o.at))}.\n\nHere’s somebody who’s good at it: ${credit(r)}\n${r.url}\n\n${HOME}`;
export function google(raw, r, now, zone) { const o = tidy(raw), s = next(o, now), e = new Date(+s + 18e5); return `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: "TEMPLATE", text: title(o), dates: `${local(s)}/${local(e)}`, ...(zone ? { ctz: zone } : {}), ...(o.weekly ? { recur: `RRULE:FREQ=WEEKLY;BYDAY=${CODE[o.day - 1]}` } : {}), details: about(o, r), trp: "true" })}`; }
const fold = (l) => { const out = []; let now = "", n = 0; for (const ch of l) { const b = new TextEncoder().encode(ch).length; if (n + b > 73) { out.push(now); now = " "; n = 1; } now += ch; n += b; } return [...out, now].join("\r\n"); }, esc = (s) => s.replace(/\\/g, "\\\\").replace(/([,;])/g, "\\$1").replace(/\n/g, "\\n");
export function ics(raw, r, now) { const o = tidy(raw), s = next(o, now), e = new Date(+s + 18e5); return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Office Noun//Cancelled//EN", "CALSCALE:GREGORIAN", "BEGIN:VEVENT", `UID:cancelled-${hash(link(o) + local(s))}@officenoun.xyz`, `DTSTAMP:${now.toISOString().replace(/[-:]|\.\d+/g, "")}`, `DTSTART:${local(s)}`, `DTEND:${local(e)}`, ...(o.weekly ? [`RRULE:FREQ=WEEKLY;BYDAY=${CODE[o.day - 1]}`] : []), `SUMMARY:${esc(title(o))}`, `DESCRIPTION:${esc(about(o, r))}`, `URL:${HOME}`, "TRANSP:OPAQUE", "END:VEVENT", "END:VCALENDAR", ""].map(fold).join("\r\n"); }
export const post = (o) => `https://x.com/intent/post?text=${encodeURIComponent(`i’ve cancelled a meeting with you. it was ${meeting(o).what[0].toLowerCase()}${meeting(o).what.slice(1)}.`)}&url=${encodeURIComponent(link(o))}`;
