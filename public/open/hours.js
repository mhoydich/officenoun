/* Open Office hours. The desks and invitations use this same Pacific calendar. */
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
