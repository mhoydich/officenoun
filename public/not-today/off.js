/* what you're not supposed to do on new year's day, and who gets the day off because of it. they're all real ones */
export const OFF = [
  { k: "money", noun: { body: "green", head: "wallet", glasses: "square blue" }, who: "the wallet", job: "Paying somebody back", cant: "can’t pay anybody back", why: "You’d be paying people all year.", say: "ask me tomorrow.", busy: "go on. pay them back.", plea: "Try me tomorrow. I open at nine.", stamp: "closed" },
  { k: "trash", noun: { body: "purple", head: "trashcan", glasses: "square yellow saturated" }, who: "the trash can", job: "The trash", cant: "can’t take out the trash", why: "Nothing’s supposed to leave the house today. Not even that.", say: "nobody leaves the house.", busy: "i think it’s your turn.", plea: "Nothing goes out, and that includes me.", stamp: "staying in" },
  { k: "laundry", noun: { body: "blue sky", head: "washingmachine", glasses: "square red" }, who: "the washing machine", job: "The laundry", cant: "can’t do the laundry", why: "You’d wash your luck out.", say: "it’s my day off.", busy: "give me the socks.", plea: "I get one day a year, and I’ve unplugged.", stamp: "unplugged" },
  { k: "dishes", noun: { body: "orange", head: "mug", glasses: "square black" }, who: "the mug", job: "The dishes", cant: "can’t do the dishes", why: "If you’re being careful about the laundry, it’s the dishes too.", say: "i’m fine like this.", busy: "not too hot, please.", plea: "I’m quite happy as I am.", stamp: "still dirty" },
  { k: "work", noun: { body: "teal", head: "laptop", glasses: "square red" }, who: "the laptop", job: "Any real work", cant: "can’t do any real work", why: "A little bit of work’s good luck. A big job’s very bad luck.", say: "i can do one email.", busy: "4,112 unread.", plea: "I can do one email. Please make it a nice one.", stamp: "asleep" },
  { k: "chicken", noun: { body: "redpinkish", head: "chicken", glasses: "square red" }, who: "the chicken", job: "Chicken for dinner", cant: "can’t cook a chicken", why: "Chickens scratch backward, and you want to be going forward.", say: "have the peas.", busy: "don’t look at me.", plea: "Have the black-eyed peas. I’m begging you.", stamp: "very relieved" },
];
export const KEYS = OFF.map((o) => o.k), one = (k) => OFF.find((o) => o.k === k) || OFF[2];
/* the first day of the lunar new year. no sweeping, and nothing goes out, so the trash can gets a second day */
export const LUNAR = ["2027-02-06", "2028-01-26", "2029-02-13", "2030-02-03", "2031-01-23", "2032-02-11"];
const two = (n) => String(n).padStart(2, "0"), ymd = (d) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`, MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const long = (d) => `${MON[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
/* which sort of day it is where you are: "off" (new year's day), "lunar" or "on" */
export const day = (d) => d.getMonth() === 0 && d.getDate() === 1 ? "off" : LUNAR.includes(ymd(d)) ? "lunar" : "on";
export const isOff = (k, d) => day(d) === "off" || (day(d) === "lunar" && k === "trash");
/* the day a note's good for: today if he's off today, and the next one if he isn't */
export function good(k, d) { const t = new Date(d.getFullYear(), d.getMonth(), d.getDate()); if (isOff(k, d)) return t; const ny = new Date(t.getFullYear() + 1, 0, 1); if (k === "trash") { const l = LUNAR.find((s) => s > ymd(t)); if (l) { const [y, m, n] = l.split("-").map(Number), q = new Date(y, m - 1, n); if (q < ny) return q; } } return ny; }
/* how long they've got. it goes by the clock where you are */
export function left(d) { const m = Math.max(1, Math.ceil((new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1) - d) / 6e4)), h = Math.floor(m / 60), q = m % 60; return [h ? `${h} hour${h === 1 ? "" : "s"}` : "", q || !h ? `${q} minute${q === 1 ? "" : "s"}` : ""].filter(Boolean).join(" and "); }
export const until = (k, d) => Math.round((Date.UTC(good(k, d).getFullYear(), good(k, d).getMonth(), good(k, d).getDate()) - Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5);
/* a name to put on it. letters, a few marks, and not too long */
export const tidy = (s) => [...String(s ?? "").normalize("NFC").replace(/[^\p{L}\p{M}\p{N} .,'’&-]/gu, "").replace(/\s+/g, " ").trim()].slice(0, 22).join("").trim();
export const line = (k, name) => `${tidy(name) || "I"} ${one(k).cant} today.`;
export function pack(k, name) { const n = tidy(name); return "#" + one(k).k + (n ? "." + encodeURIComponent(n).replace(/\./g, "%2E") : ""); }
export function open(h) { const m = /^#([a-z]+)(?:\.(.{1,400}))?$/.exec(String(h ?? "")); if (!m || !KEYS.includes(m[1])) return null; let n = ""; try { n = tidy(decodeURIComponent(m[2] || "")); } catch { n = ""; } return { k: m[1], name: n }; }
