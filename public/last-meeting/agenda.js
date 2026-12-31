/* the last meeting of 2026: the order of business. pure: nothing here touches the page.
   everybody's copy works out the same meeting from the clock and the list of what's been handed in, so nobody has to run it. */
import { tidy, kind } from "../returns/rules.js";
export const START = Date.UTC(2026, 11, 31, 22), LONG = 600, END = START + LONG * 1000;
export const ROOM = "#last-meeting", HOME = "https://officenoun.xyz/last-meeting/", API = "https://pointcast.xyz/api/loom";
export const MOST = 100, NAME = 24, FIRST = 74, LAST = 480;

/* ours. an AI does all their talking, and the page says so */
export const CREW = {
  couch: { name: "the couch", noun: { body: "blue sky", head: "couch", glasses: "square red" } },
  owl: { name: "the owl", noun: { body: "slimegreen", head: "owl", glasses: "square yellow saturated" } },
  watch: { name: "the watch", noun: { body: "teal", head: "watch", glasses: "square black" } },
  gavel: { name: "the gavel", noun: { body: "redpinkish", head: "gavel", glasses: "square blue" } },
  pencil: { name: "the pencil", noun: { body: "blue sky", head: "pencil tip", glasses: "square red" } },
  mug: { name: "the mug", noun: { body: "orange", head: "mug", glasses: "square black" } }
};
export const ORDER = ["couch", "owl", "watch", "gavel", "pencil", "mug"];

/* `say` is what they say. `note` is what goes in the minutes */
export const OPENING = [
  { from: 0, to: 11, who: "couch", say: "right. is that everybody?", note: "The couch took the chair." },
  { from: 11, to: 20, who: "watch", say: "we’ve got ten minutes.", note: "" },
  { from: 20, to: 32, who: "pencil", say: "the printer sends its apologies. it didn’t say for what.", note: "The printer sent its apologies. It didn’t say for what." },
  { from: 32, to: 42, who: "pencil", say: "january can’t make it until tomorrow.", note: "January can’t make it until tomorrow." },
  { from: 42, to: 52, who: "pencil", say: "and monday’s not coming.", note: "Monday isn’t coming. Nobody minded." },
  { from: 52, to: 60, who: "owl", say: "what’s on the agenda?", note: "" },
  { from: 60, to: FIRST, who: "couch", say: "one item. any other business?", note: "The couch asked if there was any other business." }
];
export const CLOSING = [
  { from: LAST, to: 500, who: "couch", say: "is that everything?", note: "There was a pause. It was a nice one." },
  { from: 500, to: 545, who: "gavel", say: "then i move that we close 2026. all in favor?", note: "The gavel moved that 2026 be closed.", vote: true },
  { from: 545, to: 572, who: "couch", say: "the ayes have it. thanks for coming. all year, i mean.", note: "Carried." },
  { from: 572, to: LONG, who: "mug", say: "i’ll get the lights.", note: "The mug got the lights." }
];
/* our own business, for when nobody's saying anything */
export const OURS = [
  { who: "pencil", say: "i started the year longer.", by: "owl", re: "we can see that." },
  { who: "owl", say: "in march somebody said let’s circle back. did we?", by: "couch", re: "we’re doing it now." },
  { who: "gavel", say: "i’ve been used twice all year.", by: "watch", re: "and one of those was a walnut." },
  { who: "mug", say: "i’d like it in the minutes that i was full at nine.", by: "pencil", re: "it’s in." },
  { who: "couch", say: "four people got good news on me this year. i’d like that in there.", by: "pencil", re: "all four. underlined." },
  { who: "watch", say: "we finished early once. i checked, and we really had.", by: "mug", re: "i remember. nobody knew where to go." },
  { who: "owl", say: "what’s the thing by the window for?", by: "gavel", re: "nobody’s ever said." },
  { who: "mug", say: "somebody washed me in june and didn’t tell anybody. thank you, whoever that was.", by: "couch", re: "seconded." },
  { who: "watch", say: "it’s already tomorrow in tokyo. they say it’s fine.", by: "owl", re: "did they say anything else?" },
  { who: "gavel", say: "the plant’s still alive.", by: "couch", re: "let’s not all look at it at once." },
  { who: "owl", say: "whose jacket is that?", by: "mug", re: "it was here when we got here." },
  { who: "couch", say: "somebody left two dollars in me. it’s in the tray.", by: "watch", re: "it was four." },
  { who: "mug", say: "there’s a chip in me. i’d like to say it was always there.", by: "owl", re: "it wasn’t." },
  { who: "pencil", say: "there’s some room left at the bottom of the page.", by: "couch", re: "go on, then. anybody?" }
];
/* when the desk hasn't got to one yet. these have to be all right under anything at all, so none of them is a joke */
const PLAIN = ["seconded.", "i’ll second that.", "it’s in the minutes.", "seconded, and written down.", "got that. it’s in."];

const ID = /^m_[0-9a-z]{4,24}$/, long = (s) => [...s].length;
const sum = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.codePointAt(0)) % 1000003; return h; };
/* some things aren't business, and matter more than a meeting */
export const HEAVY = /\b(kill(ing)?|hurt(ing)?|harm(ing)?) (my ?self|me)\b|\bsuicid|\bend(ing)? (my life|it all)\b|\bwant(ed)? to die\b|\b(my |the )?will to live\b|\breason to live\b|\bdon.?t want to (be here|live|wake up)\b|自殺|自杀|死にたい|不想活/i;
const NO = {
  handle: "That looks like a handle, and anybody can read the minutes.", secret: "That looks like a secret phrase. Please don’t type that anywhere, here included.",
  email: "That looks like an email address, and anybody can read the minutes.", phone: "That looks like a phone number, and anybody can read the minutes.",
  coin: "No coins, tokens or wallet addresses in this one.", link: "No links, please. Just say it.", other: "The pencil would rather not write that one down. Is there another way to say it?"
};
export const refuse = (t) => { const k = kind(t); return k ? NO[k] || NO.other : ""; };
export function check(sayRaw, nameRaw) {
  const say = tidy(sayRaw), name = tidy(nameRaw).replace(/[\s.,:;]+$/, "");
  if (long(say) < 2) return { say, name, why: "Say what it is first." };
  if (long(say) > MOST) return { say, name, why: "That’s a bit long for the minutes. A hundred letters or fewer." };
  if (long(name) > NAME) return { say, name, why: "That name won’t fit on the line." };
  return { say, name, why: refuse(say) || (name ? refuse(name) : "") };
}
export const words = (say, name, seed) => [`business: ${say}`, ...(name ? [`name: ${name}`] : []), `noun: ${seed}`, HOME].join("\n");

/* what people have handed in, oldest first, and what the desk has posted. `signed` says whether the desk's word is good.
   people can answer our post on X too. it asks them there if they'd like it read out, and the desk brings those in itself */
export function read(messages, signed = () => false, hide = []) {
  const items = [], re = new Map(), struck = new Set(hide), floor = [], used = new Set(), seen = new Set();
  const list = (Array.isArray(messages) ? messages : []).filter((m) => m && ID.test(m.id || "") && !m.hidden && Number.isFinite(Date.parse(m.at))).sort((a, b) => a.seq - b.seq);
  for (const m of list) {
    const body = String(m.body || ""), line = (k) => (new RegExp(`^${k}: (.*)$`, "m").exec(body) || [])[1] || "", word = (/^desk: (\S+)$/m.exec(body) || [])[1];
    if (word) {
      if (used.has(word) || !signed(word)) continue; used.add(word);
      for (const l of body.split("\n")) {
        let k; if ((k = /^strike (m_[0-9a-z]+)$/.exec(l))) struck.add(k[1]);
        else if ((k = /^re (m_[0-9a-z]+) ([a-z]+): (.{1,160})$/.exec(l)) && CREW[k[2]]) re.set(k[1], { by: k[2], re: tidy(k[3]) });
        else if ((k = /^from x, ([^:]{1,24}): (.{2,280})$/.exec(l))) items.push({ id: `${m.id}x${items.length}`, seq: m.seq, at: Date.parse(m.at), say: tidy(k[2]), name: tidy(k[1]), x: true, seed: 1 + sum(k[1]) });
        else if ((k = /^floor ([a-z]+): (.{1,160})$/.exec(l)) && CREW[k[1]]) floor.push({ id: m.id + k[1], seq: m.seq, at: Date.parse(m.at), who: k[1], say: tidy(k[2]) });
      }
      continue;
    }
    const c = check(line("business"), line("name")), seed = Number(line("noun")), key = `${c.say}|${c.name}`.toLowerCase();
    if (!line("business") || c.why || HEAVY.test(c.say + " " + c.name) || (m.from || {}).kind !== "human" || seen.has(key)) continue; seen.add(key);
    items.push({ id: m.id, seq: m.seq, at: Date.parse(m.at), say: c.say, name: c.name, seed: Number.isInteger(seed) && seed > 0 && seed < 1e9 ? seed : 1 + sum(m.id) });
  }
  return { items: items.filter((i) => !struck.has(i.id)), re, floor };
}
export const second = (item, re) => { const r = re && re.get(item.id), h = sum(item.id); return r || { by: ORDER[h % ORDER.length], re: PLAIN[h % PLAIN.length] }; };

/* the whole meeting, in seconds from the start. handing something in later never changes what's already been said */
export function program(items, re = new Map(), floor = []) {
  const takes = (s) => Math.min(12, 4.4 + long(s) * .05) + 3.6;
  const all = [...items.map((i) => ({ ...i, person: true })), ...floor].map((i) => ({ ...i, ready: Math.max(FIRST, (i.at - START) / 1000 + 14) })).sort((a, b) => a.ready - b.ready || a.seq - b.seq);
  const ahead = all.filter((i) => i.ready === FIRST).reduce((n, i) => n + takes(i.say), 0), f = Math.min(1, (LAST - FIRST - 24) / Math.max(1, ahead));
  const out = OPENING.map((x) => ({ ...x, kind: "chair" })); let t = FIRST, k = 0, o = 0, run = 0, quiet = 0;
  while (t < LAST - 3) {
    const next = all[k], mine = OURS[o], room = LAST - t;
    if (next && next.ready <= t && !(run >= 3 && mine && f === 1)) {
      const d = Math.min(room, Math.max(2.6, takes(next.say) * f)); k++; run++; quiet = 0;
      if (next.person) { const s = second(next, re); out.push({ from: t, to: t + d, kind: "business", id: next.id, name: next.name, x: next.x, seed: next.seed, say: next.say, by: s.by, re: s.re }); }
      else out.push({ from: t, to: t + d, kind: "ours", who: next.who, say: next.say });
      t += d;
    } else if (mine && (run >= 3 || quiet >= Math.max(5, Math.min(18, (room - (OURS.length - o) * 9) / (OURS.length - o))))) {
      const d = Math.min(room, takes(mine.say)); out.push({ from: t, to: t + d, kind: "ours", ...mine }); t += d; o++; run = 0; quiet = 0;
    } else { t += 1; quiet += 1; }
  }
  const read_ = new Set(out.map((x) => x.id)), left = items.filter((i) => !read_.has(i.id)).map((i) => { const s = second(i, re); return { from: LONG, to: LONG, kind: "business", id: i.id, name: i.name, x: i.x, seed: i.seed, say: i.say, by: s.by, re: s.re, late: true }; });
  return [...out, ...CLOSING.map((x) => ({ ...x, kind: "chair" })), ...left];
}
export const phase = (now) => now < START ? "before" : now < END ? "on" : "after";
/* what's being said this second, or nothing if the floor's open */
export const current = (list, now) => { const t = (now - START) / 1000; return list.find((x) => x.from <= t && t < x.to) || null; };
export const said = (list, now) => { const t = (now - START) / 1000; return list.filter((x) => x.from <= t); };

const Two = (n) => String(n).padStart(2, "0");
export function until(ms) { const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return h ? `${h}:${Two(m)}:${Two(s % 60)}` : `${m}:${Two(s % 60)}`; }
/* the invitation */
export const INVITE = { title: "The last meeting of 2026", details: `Ten minutes, one item: any other business.\n\nSay one thing for the record before the year closes, and it goes in the minutes. Some of the people are real and some of them are ours.\n\nThere’s no camera and no microphone. You type. It ends on time.\n\nIt’s a public meeting, so nothing private.\n\n${HOME}` };
const stamp = (t) => new Date(t).toISOString().replace(/[-:]|\.\d+/g, "");
export const google = () => `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: "TEMPLATE", text: INVITE.title, dates: `${stamp(START)}/${stamp(END)}`, details: INVITE.details, location: HOME })}`;
const fold = (l) => { const out = []; let now = "", n = 0; for (const ch of l) { const b = new TextEncoder().encode(ch).length; if (n + b > 73) { out.push(now); now = " "; n = 1; } now += ch; n += b; } return [...out, now].join("\r\n"); };
export const ics = () => ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Office Noun//The last meeting of 2026//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "BEGIN:VEVENT", "UID:last-meeting-2026@officenoun.xyz", "DTSTAMP:20261231T160000Z", `DTSTART:${stamp(START)}`, `DTEND:${stamp(END)}`, `SUMMARY:${INVITE.title}`, `DESCRIPTION:${INVITE.details.replace(/\\/g, "\\\\").replace(/([,;])/g, "\\$1").replace(/\n/g, "\\n")}`, `LOCATION:${HOME}`, `URL:${HOME}`, "BEGIN:VALARM", "ACTION:DISPLAY", "TRIGGER:-PT5M", `DESCRIPTION:${INVITE.title}`, "END:VALARM", "END:VEVENT", "END:VCALENDAR", ""].map(fold).join("\r\n");
export const post = () => `https://x.com/intent/post?text=${encodeURIComponent("what would you put on the record for 2026? the last meeting of the year has one item, and it’s any other business.")}&url=${encodeURIComponent(HOME)}`;
