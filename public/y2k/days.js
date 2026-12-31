/* what's on the wall, and what he'd have said on any day. sums and words only, nothing here touches the page.
   he went down two minutes before midnight on december 31, 1999. a mark is one day, and the first one's january 1, 2000. */
export const DOWN = [1999, 12, 31], FIRST = 2000, NAME = "doris";
const DAY = 864e5, utc = (y, m, d) => Date.UTC(y, m - 1, d), ZERO = utc(...DOWN);
export const nth = (y, m, d) => Math.round((utc(y, m, d) - ZERO) / DAY);
export const today = (now = new Date()) => Math.max(1, nth(now.getFullYear(), now.getMonth() + 1, now.getDate()));
export const date = (n) => { const t = new Date(ZERO + n * DAY); return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate(), w: t.getUTCDay() }; };
export const MONTHS = "january february march april may june july august september october november december".split(" ");
export const said = (n) => { const t = date(n); return `${MONTHS[t.m - 1]} ${t.d}, ${t.y}`; };
export const group = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, ",");
/* the days of a year that have happened, first and last */
export const span = (y, last) => [nth(y, 1, 1), Math.min(last, nth(y, 12, 31))];

/* written on the wall, big enough to read from the stairs */
export const WALL = [
  ["2000-01-01", "server's fine. better give it a day."], ["2000-01-08", "still fine. better give it a week."], ["2000-02-29", "leap day. if it goes, it goes today."], ["2000-03-01", "it didn't go."], ["2000-12-31", "one year. nobody's come down. busy, probably."],
  ["2001-06-14", "finished the good tins."], ["2002-12-20", "heard music upstairs. somebody laughed for ages."], ["2003-05-09", "the radio went in the middle of a song i liked."],
  ["2004-07-19", "named the server. she's called doris."], ["2005-03-03", "doris beeped!"], ["2005-03-04", "it was my watch."], ["2006-10-21", "learned the harmonica. most of it."], ["2007-08-02", "peaches."],
  ["2008-01-01", "trying roman numerals."], ["2008-02-01", "no."], ["2009-04-17", "a spider's moved in. he's very good about noise."], ["2010-01-01", "ran out of wall. this is the other wall."],
  ["2011-06-21", "drew a window."], ["2012-06-21", "it's a nice window. moved my chair."], ["2013-11-11", "beans."], ["2014-11-11", "beans, on a plate."], ["2015-09-09", "what if it's fine?"], ["2015-09-10", "no. too risky."],
  ["2016-02-29", "leap day. stayed up."], ["2017-03-12", "the bulb's gone. this is in the dark."], ["2017-04-30", "found the spare. it was behind the beans."], ["2018-05-05", "the spider's got kids now."], ["2019-12-30", "cleaned everything, twice."],
  ["2020-03-16", "it's very quiet upstairs."], ["2021-07-06", "somebody came in, watered a plant and left."], ["2022-05-02", "they're back. new shoes, by the sound of it."],
  ["2023-02-14", "somebody upstairs is talking to a computer."], ["2023-02-15", "it's talking back. so i was right."], ["2024-02-29", "leap day. you never know."], ["2025-10-09", "my birthday. last of the peaches."],
  ["2026-08-24", "new people upstairs. no footsteps at all."], ["2026-12-31", "27 years. doris is fine. i'm fine."]
].map(([on, text]) => ({ n: nth(...on.split("-").map(Number)), on, text }));
/* and some of them have a drawing */
export const DREW = { "2004-07-19": "server", "2006-10-21": "harp", "2007-08-02": "peach", "2009-04-17": "spider", "2011-06-21": "window", "2013-11-11": "tin", "2014-11-11": "plate", "2018-05-05": "kids", "2021-07-06": "plant", "2022-05-02": "shoes", "2025-10-09": "cake" };
for (const w of WALL) if (DREW[w.on]) w.drew = DREW[w.on];
const BIG = new Map(WALL.map((w) => [w.n, w.text]));

/* the same number for the same day, whoever's looking */
export function rnd(seed) { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const ANY = [["beans.", 26], ["soup.", 9], ["nothing.", 12], ["still fine.", 8], ["all quiet.", 8], ["swept.", 4], ["did my stretches.", 3], ["heard a door.", 3], ["thought i heard a beep.", 3], ["counted the tins.", 3], ["counted the tins again. same.", 2], ["sang a bit.", 2], ["couldn't sleep. counted these.", 2], ["moved the chair. moved it back.", 2], ["found a pen.", 1], ["lost the pen.", 1], ["slept on the other side.", 2], ["crackers.", 4], ["checked the lights. green.", 6], ["green.", 1], ["peaches!", 1], ["had a good think.", 2], ["thinking about soup.", 2], ["somebody walked over my head.", 3], ["wrote a letter. haven't got a stamp.", 1], ["did the tins by height.", 1], ["did the tins by color.", 1]];
const DORIS = [["doris hummed.", 5], ["read to doris.", 2], ["doris is warm today.", 2], ["told doris about my day. short chat.", 2]], SPIDER = [["the spider says hello.", 3], ["the spider's redecorating.", 2]], TUNE = [["played the harmonica.", 3]], WINDOW = [["looked out of the window.", 4], ["sunny.", 4], ["nice out.", 2]], KIDS = [["babysat.", 2], ["one of the spiders waved.", 1]];
const FRIDAY = [["casual friday.", 7]], MONDAY = [["monday. you can tell.", 7]];
const at = (s) => nth(...s.split("-").map(Number));
const MET = at("2004-07-19"), WEB = at("2009-04-17"), HARP = at("2006-10-21"), PANE = at("2011-06-21"), BABY = at("2018-05-05"), DARK = [at("2017-03-12"), at("2017-04-29")], QUIET = [at("2020-03-16"), at("2022-05-01")], NOISY = at("2026-08-24");
function plain(n) {
  const t = date(n); let list = ANY.slice();
  if (n > MET) list.push(...DORIS); if (n > HARP) list.push(...TUNE); if (n > WEB) list.push(...SPIDER); if (n > PANE) list.push(...WINDOW); if (n > BABY) list.push(...KIDS);
  if (t.w === 5) list.push(...FRIDAY); if (t.w === 1) list.push(...MONDAY);
  if ((n >= QUIET[0] && n <= QUIET[1]) || n >= NOISY) list = list.filter(([s]) => !/walked over|heard a door/.test(s));
  let r = rnd(n)() * list.reduce((a, b) => a + b[1], 0); for (const [s, w] of list) if ((r -= w) < 0) return s; return "beans.";
}
/* what he'd have said on day n */
export function diary(n) {
  if (BIG.has(n)) return BIG.get(n); const t = date(n), md = t.m * 100 + t.d;
  if (n >= DARK[0] && n <= DARK[1]) return ["dark.", "still dark.", "found a tin. don't know what of.", "it was beans.", "i think this is the wall."][n % 5];
  if (md === 1231) return "new year's eve. stayed up, in case."; if (md === 101) return "it's fine. better give it another year."; if (md === 1225) return n > MET ? "merry christmas, doris." : "merry christmas."; if (md === 1009) return "my birthday. peaches."; if (md === 229) return "leap day. stayed up.";
  if (t.y === 2008 && t.m === 1) return "roman numerals.";
  if (n > 1 && !BIG.has(n - 1) && plain(n - 1) === "thought i heard a beep." && diary(n - 1) === "thought i heard a beep.") return "it wasn't a beep.";
  return plain(n);
}
/* how his hand was that year: [color, how shaky, how thick] */
const HAND = [[2000, "cream", .05, 1], [2001, "cream", .1, 1], [2003, "nail", .14, .6], [2005, "pink", .12, 1], [2008, "cream", .1, 1], [2010, "cream", .08, 1], [2012, "mint", .12, 1], [2015, "mint", .2, 1.1], [2016, "cream", .16, 1], [2018, "yellow", .12, 1], [2019, "cream", .1, 1], [2020, "blue", .08, 1], [2023, "cream", .12, 1], [2025, "nail", .16, .6], [2026, "pink", .1, 1]];
export function hand(n) { const y = date(n).y; let h = HAND[0]; for (const x of HAND) if (y >= x[0]) h = x; const dark = n >= DARK[0] && n <= DARK[1]; return { color: h[1], shake: dark ? .9 : h[2], thick: h[3], dark }; }
export const roman = (d) => ["", "x", "xx", "xxx"][Math.floor(d / 10)] + ["", "i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix"][d % 10];
export const CHALK = { cream: "#ffeecb", nail: "#8d9bc9", pink: "#ff9fb0", mint: "#79d3bd", yellow: "#ffb81f", blue: "#8fb4ff" };

/* what he says when a note comes under the door */
export const HUH = ["huh.", "and the server?", "nobody said.", "i'll write that down.", "i need to sit down. i am sitting down.", "is that good?", "since when?", "wait till doris hears.", "are you sure?", "i'll be up in a minute."];
export const huh = (text) => HUH[[...text].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % HUH.length];
