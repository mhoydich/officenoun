/* the office channel · which reel is on when.
   Trips are counted from START, one every T seconds, and a reel only changes between two of them. Every reel is the
   same length and starts at the same timestamp, so the clock runs straight on across a change. The packet counters
   do too, as long as each piece is moved on by every packet already sent that office day, whichever reels sent them. */
import { START, DAY, onNow } from "./channel.js";
import { show } from "./open/hours.js";

export const OPEN = 900; /* the morning show. see live-lib/open/live.js */

const ZONE = "America/Los_Angeles";
const clock = new Intl.DateTimeFormat("en-US", { timeZone: ZONE, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" });

/* what a clock in El Segundo says at this moment */
function pacific(secs) {
  const p = {}; for (const { type, value } of clock.formatToParts(secs * 1000)) p[type] = value;
  return { date: p.year + "-" + p.month + "-" + p.day, h: Number(p.hour), m: Number(p.minute), as: Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) / 1000 };
}

/* the moment an El Segundo clock says this date and time. A time that spring skips lands an hour off. */
export function when(date, hhmm) {
  const [y, mo, d] = date.split("-").map(Number), [h, m] = hhmm.split(":").map(Number), wall = Date.UTC(y, mo - 1, d, h, m) / 1000;
  const guess = wall - (pacific(wall).as - wall);
  return wall - (pacific(guess).as - guess);
}

const nextDate = (date) => new Date(Date.parse(date + "T12:00:00Z") + DAY * 1000).toISOString().slice(0, 10);

/* one date's lines, in order, starting at 00:00. A line naming a reel that does not exist is ignored. */
function lines(date, schedule, reels) {
  const order = (a, b) => a.at.localeCompare(b.at), good = schedule.filter((s) => reels[s.reel] && (!s.from || s.from <= date));
  const usual = good.filter((s) => !s.on).sort(order), special = good.filter((s) => s.on === date).sort(order);
  if (!usual.length) usual.push({ at: "00:00", reel: Math.max(...Object.keys(reels).map(Number).filter((n) => n !== OPEN)) });
  const day = special.length ? [...usual.filter((s) => s.at < special[0].at), ...special] : usual;
  return morning(date, day[0].at === "00:00" ? day : [{ at: "00:00", reel: usual.at(-1).reel }, ...day], schedule, reels);
}

/* the morning show goes in on its own days, from nine to eleven, on a timetable that asks for it. whatever the day had on at eleven comes back then */
function morning(date, day, schedule, reels) {
  if (!schedule.open || !reels[OPEN]) return day;
  const nine = when(date, "09:00") * 1000, s = show(nine); if (!s.on || s.opens !== nine) return day;
  return [...day.filter((l) => l.at < "09:00"), { at: "09:00", reel: OPEN }, { ...day.filter((l) => l.at <= "11:00").at(-1), at: "11:00" }, ...day.filter((l) => l.at > "11:00")];
}

/* every change over a few dates: from which trip, which reel */
function changes(date, days, schedule, reels, T) {
  const out = [];
  for (let i = 0; i < days; i++, date = nextDate(date)) for (const s of lines(date, schedule, reels)) {
    const from = Math.ceil((when(date, s.at) - START) / T);
    while (out.length && out.at(-1).from >= from) out.pop();
    out.push({ from, reel: reels[s.reel] });
  }
  return out;
}

/* for one trip: the reel that is on, and cc = packets per stream already sent since the office day began */
export function onTrip(trip, schedule, reels) {
  const T = Object.values(reels)[0].T, perDay = DAY / T, first = Math.floor(trip / perDay) * perDay;
  const list = changes(pacific(START + first * T).date, 2, schedule, reels, T), cc = {}; let reel = list[0].reel;
  list.forEach((c, i) => {
    if (c.from > trip) return;
    reel = c.reel;
    const trips = Math.min(list[i + 1]?.from ?? trip, trip) - Math.max(c.from, first);
    if (trips > 0) for (const pid in c.reel.cc) cc[pid] = (cc[pid] || 0) + c.reel.cc[pid] * trips;
  });
  return { reel, cc };
}

const title = (reel) => reel.title || "the office channel", lang = (reel) => reel.lang || "en";

/* the next 24 hours, one entry each time the reel changes */
export function guide(now, schedule, reels) {
  const T = Object.values(reels)[0].T, trip = Math.floor((now - START) / T), out = []; let last;
  const list = changes(pacific(now).date, 3, schedule, reels, T).filter((c, i, all) => !i || c.reel !== all[i - 1].reel);
  list.forEach((c, i) => {
    const at = START + c.from * T;
    if (at >= now + DAY || (list[i + 1] && list[i + 1].from <= trip) || c.reel === last) return;
    last = c.reel;
    const p = pacific(at), local = (p.h % 12 || 12) + ":" + String(p.m).padStart(2, "0") + (p.h < 12 ? " am" : " pm");
    out.push({ at: new Date(at * 1000).toISOString(), local, title: title(c.reel), lang: lang(c.reel) });
  });
  return out;
}

/* everything /live/now says */
export function nowPlaying(now, schedule, reels) {
  const T = Object.values(reels)[0].T, trip = Math.floor((now - START) / T), { reel } = onTrip(trip, schedule, reels);
  const on = onNow(now, reel); if (reel.v === OPEN && now % 1800 >= 1500) on.now = { at: 0, name: "the horses", line: "they're named after what everybody's working on. then it's back to it." };
  if (on.next === reel.chapters[0]) on.next = onTrip(trip + 1, schedule, reels).reel.chapters[0];
  return { v: reel.v, T: reel.T, chapters: reel.chapters, ...on, title: title(reel), lang: lang(reel), guide: guide(now, schedule, reels) };
}
