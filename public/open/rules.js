/* the open office's sums: when it's open, the clock everybody shares, what goes in the room, and the words.
   pure: nothing here touches the page. */
import { ROOM, GONE, cleanName, deskName } from "./copied/seats.js";
import { rude } from "./copied/words.js";
import { API } from "../just-now/rules.js";

export { ROOM, API, GONE, deskName, rude };
export const MIN = 60 * 1000;
export const TZ = "America/Los_Angeles";

/* ---- when it's open: weekdays, 9 to 11 pacific, from january 4, 2027, except the days off ---- */
export const FIRST = Date.parse("2027-01-04T09:00:00-08:00");
const HOUR = 9, LONG = 2 * 60 * MIN;
const pacific = new Intl.DateTimeFormat("en-US", { timeZone: TZ, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric" });
const parts = (t) => Object.fromEntries(pacific.formatToParts(new Date(t)).map((p) => [p.type, Number(p.value)]));
/* nine in the morning in el segundo on that date, winter or summer */
function nine(y, m, d) {
  const guess = Date.UTC(y, m - 1, d, HOUR + 8);
  return guess + (HOUR - parts(guess).hour) * 60 * MIN;
}
/* ---- days off: the ones most american offices take, and what the page says on each. add 2028's before 2028 ---- */
export const OFF = {
  "2027-01-18": "it's martin luther king day here.",
  "2027-02-15": "it's presidents' day here.",
  "2027-05-31": "it's memorial day here.",
  "2027-06-18": "juneteenth's tomorrow, so we're off today.",
  "2027-07-05": "yesterday was the fourth of july, so we're off today.",
  "2027-09-06": "it's labor day here.",
  "2027-11-25": "it's thanksgiving here.",
  "2027-11-26": "yesterday was thanksgiving, and everybody's still full.",
  "2027-12-24": "it's christmas eve here.",
  "2027-12-31": "it's new year's eve here.",
};
const iso = (y, m, d) => new Date(Date.UTC(y, m - 1, d)).toISOString().slice(0, 10);
export function dayOff(t) { const p = parts(t); return OFF[iso(p.year, p.month, p.day)] ?? ""; }

/* { on, opens, closes }: the show that's on, or the next one */
export function show(t) {
  const from = Math.max(t, FIRST), p = parts(from);
  for (let i = 0; ; i++) {
    const day = new Date(Date.UTC(p.year, p.month - 1, p.day + i)), week = day.getUTCDay();
    if (week === 0 || week === 6 || OFF[day.toISOString().slice(0, 10)]) continue;
    const opens = nine(day.getUTCFullYear(), day.getUTCMonth() + 1, day.getUTCDate()), closes = opens + LONG;
    if (t < closes) return { on: t >= opens, opens, closes };
  }
}

/* ---- the clock: work from :00 to :25 and :30 to :55, the race in between. the same for everybody ---- */
export const WORK = 25 * MIN, ROUND = 30 * MIN;
export function clock(t) {
  const into = ((t % ROUND) + ROUND) % ROUND, work = into < WORK;
  return { work, left: (work ? WORK : ROUND) - into, turns: t - into + (work ? WORK : ROUND) };
}
export const count = (ms) => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };

/* ---- times, in the visitor's own zone unless a test says otherwise ---- */
const say = (t, options, timeZone) => new Intl.DateTimeFormat("en-US", { ...options, timeZone }).format(new Date(t)).replace(/\u202f/g, " ").toLowerCase();
export const timeOf = (t, zone) => say(t, { hour: "numeric", minute: "2-digit" }, zone);
export const dateOf = (t, zone) => say(t, { month: "long", day: "numeric", year: "numeric" }, zone);
export function whenOf(at, now, zone) {
  const day = (t) => say(t, { year: "numeric", month: "numeric", day: "numeric" }, zone), clockTime = timeOf(at, zone);
  if (day(at) === day(now)) return `today at ${clockTime}`;
  if (day(at) === day(now + 24 * 60 * MIN)) return `tomorrow at ${clockTime}`;
  return `${say(at, { weekday: "long", month: "long", day: "numeric" }, zone)} at ${clockTime}`;
}

/* ---- the name, on the way in ---- */
export const SAY = {
  person: "is that a first and a last name? just the first one, please.",
  private: "leave out the numbers and the addresses, please.",
  coin: "no coins or wallets in here, please. any other name's fine.",
  ad: "that sounds like an ad. what do your friends call you?",
  other: "that one won't go on a plate. try another.",
  long: "ten letters or fewer. the plate's only so big.",
  taken: (name) => `somebody called ${name} is in already. if that's you, sit down again. if it isn't, add a letter.`
};
/* { name, why }. why is "" when it's fine, "heavy" and "unsafe" get the careful card, and the rest are in SAY */
export function checkIn(raw) {
  const c = cleanName(raw);
  if (c.why) return { name: "", why: c.why };
  return c.long ? { name: "", why: "long" } : { name: c.name, why: "" };
}
/* no name: any empty desk on the first page with one. not the first, so two people arriving together don't both get it */
export function freeDesk(list, random = Math.random) {
  const taken = new Set(list.map((s) => s.seat));
  for (let page = 0; ; page++) {
    const free = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => n + page * 8).filter((n) => !taken.has(n));
    if (free.length) return free[Math.floor(random() * free.length)];
  }
}
/* the letters on the video are plain ones, so a name in japanese says "desk 4" there */
export const showsOnVideo = (name) => /[a-z0-9]/i.test(String(name).normalize("NFKD"));

/* ---- the note that goes in the room, one for each move ---- */
export const note = (act, name, job = "") => ({ to: ROOM, from: { name, kind: "human" }, kind: "note", body: act === "out" ? "out" : `${act} ${job}` });

/* ---- the post, if they'd like one. it's theirs, so they can change every word before it goes ---- */
export const HERE = "https://officenoun.xyz/open/";
const OF = { inbox: "my inbox", taxes: "my taxes", laundry: "my laundry", dishes: "the dishes", homework: "my homework", invoices: "my invoices", code: "some code", writing: "some writing",
  reading: "some reading", studying: "some studying", cleaning: "some cleaning", packing: "my packing", "thank yous": "my thank yous", "phone call": "a phone call", admin: "some admin" };
export const postWords = ({ jobs, done, on, us = "Office Noun" }) =>
  `${done ? "i finished" : "i'm working on"} ${listOf([...new Set(jobs)].slice(-4).map((j) => OF[j] ?? j))} at the ${us} office. ${on ? "there's a horse race on the break." : "there's a desk free."}`;
/* the link says whose desk to look for, and me= is what the check looks for. see pass() in badge.js */
export const linkTo = (name, letters) => HERE + (name || letters ? "?" : "") + [name && `with=${encodeURIComponent(name)}`, letters && `me=${letters}`].filter(Boolean).join("&");
export function postLink(on, p, url) {
  const e = encodeURIComponent, words = postWords({ ...p, us: on === "x" ? "@officenoun" : "Office Noun" });
  return on === "x" ? `https://x.com/intent/post?text=${e(words)}&url=${e(url)}` : on === "bluesky" ? `https://bsky.app/intent/compose?text=${e(`${words} ${url}`)}` : `https://www.threads.com/intent/post?text=${e(words)}&url=${e(url)}`;
}
/* where the check on a post is. officenoun.xyz is only pages, so it asks next door */
export const check = (host) => (host === "officenoun.xyz" ? "https://officenoun.pages.dev/open/post" : "/open/post");
export const WHY = {
  link: "that isn't a link to a post on x or bluesky. in the app, tap share on your post, then copy link.",
  "no badge": "that post hasn't got your link in it. it's the one that starts officenoun.xyz/open.",
  other: (by, you) => `that post's from ${by}, and you told us ${you}. if you're ${by}, change it in your socials and post again.`,
  gone: "we can't see that post. if your account's private, we can't look.",
  busy: "they're not answering just now. try again in a minute.",
};

/* ---- the words ---- */
export const listOf = (a) => a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} and ${a.at(-1)}`;
/* who's in, for somebody who can't see the board */
export function boardLine(list) {
  if (!list.length) return "eight desks, and nobody's in yet.";
  const one = (s) => `${s.name}${s.staff ? ", an ai" : ""}, ${s.job}${s.done ? ", finished" : ""}`;
  return `${list.length === 1 ? "one person's" : `${list.length} are`} in. ${list.map(one).join(". ")}.`;
}
