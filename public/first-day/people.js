/* who works here, what they're called, and why you might remember it. the sums for your first week. nothing in here draws */
const P = (day, id, name, head, body, glasses, why) => ({ day, id, name, head, body, glasses, why });
export const PEOPLE = [
  P(1, "couch", "dave", "couch", "blue sky", "square red", "He’s the first Dave."),
  P(1, "owl", "linda", "owl", "slimegreen", "square yellow saturated", "She’s been here all night."),
  P(1, "stapler", "craig", "stapler", "red", "square blue", "He holds everything together."),
  P(1, "mug", "other dave", "mug", "orange", "square black", "There’s always another one."),
  P(1, "pencil", "big dave", "pencil tip", "blue sky", "square red", "He used to be bigger."),
  P(1, "gavel", "also dave", "gavel", "redpinkish", "square blue", "He’ll be the judge of that."),
  P(2, "rabbit", "warren", "rabbit", "teal", "square magenta", "It’s where rabbits live."),
  P(2, "piano", "keith", "piano", "gold", "square red", "It’s the keys."),
  P(2, "pizza", "margaret", "pizza", "computerblue", "square black", "It’s Margherita on her passport."),
  P(3, "fox", "todd", "fox", "bluegrey", "square black", "A tod’s a male fox. You’d have to know that."),
  P(3, "mailbox", "bill", "mailbox", "darkbrown", "square yellow saturated", "That’s mostly what’s in there."),
  P(3, "shark", "finn", "shark", "orange", "square red", "You’ll see that part first."),
  P(4, "cookie", "chip", "cookie", "blue sky", "square blue", "He’s got several."),
  P(4, "toaster", "crispin", "toaster", "redpinkish", "square yellow saturated", "More so if you leave him in."),
  P(4, "tree", "doug", "fir", "darkbrown", "square red", "He’s a Douglas."),
  P(5, "spaghetti", "al", "spaghetti", "green", "square blue", "It’s Al Dente on the paperwork."),
  P(5, "paintbrush", "art", "paintbrush", "purple", "square yellow saturated", "His parents had plans."),
  P(5, "sand castle", "sandy", "sand castle", "computerblue", "square red", "She leaves before high tide."),
  P(6, "crown", "regina", "queencrown", "magenta", "square black", "It’s Latin for queen, and she’ll tell you."),
  P(6, "crystal ball", "crystal", "crystalball", "purple", "square red", "She knew you’d say that."),
  P(6, "mountain", "cliff", "mountain snowcap", "teal", "square blue", "Don’t call him Hill."),
  P(7, "cheese", "jack", "cheese", "computerblue", "square red", "He’s from Monterey."),
  P(7, "weight", "barb", "weight", "orange yellow", "square magenta", "Her last name’s Bell."),
  P(7, "moon", "night dave", "moon", "bluegrey", "square yellow saturated", "He’s only in when you’re not."),
];
export const WEEK = 7, ASKS = 6, ONE = new Map(PEOPLE.map((p) => [p.id, p])), up = (s) => String(s).replace(/(^|\s)\S/g, (c) => c.toUpperCase());
const WORDS = ["none", "one", "two", "three", "four", "five", "six", "seven"]; export const word = (n) => WORDS[n] || String(n);
/* the same numbers every time for the same seed, so it can be checked */
export function dice(seed) { let a = (seed >>> 0) || 1; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const mix = (list, rnd) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const isDave = (p) => /dave$/.test(p.name), newOn = (day) => PEOPLE.filter((p) => p.day === day), metBy = (day) => PEOPLE.filter((p) => p.day <= day);
/* which room they're in. two to a room, and every day's people are further down the hall */
export const base = (day) => (day - 1) * 3, room = (p) => base(p.day) + Math.floor(newOn(p.day).indexOf(p) / 2);
/* four names, one of them right. a dave always comes with other daves */
export function choices(who, known, rnd) {
  const rest = known.filter((p) => p !== who), near = mix(rest.filter((p) => isDave(p) === isDave(who)), rnd), far = mix(rest.filter((p) => isDave(p) !== isDave(who)), rnd);
  return mix([who, ...[...near, ...far].slice(0, 3)], rnd).map((p) => p.name);
}
/* one day. who asks you before you've been shown anybody, who's new, and who asks you after */
export function plan(day, forgot, rnd) {
  const fresh = newOn(day), known = metBy(day), old = metBy(day - 1); if (day === 1) return { fresh, before: [], after: mix(fresh, rnd).map((who) => ({ who, names: choices(who, known, rnd) })) };
  const again = mix(old.filter((p) => forgot.includes(p.id)), rnd), rest = mix(old.filter((p) => !forgot.includes(p.id)), rnd), before = [...again, ...rest].slice(0, ASKS - fresh.length);
  return { fresh, before: before.map((who) => ({ who, names: choices(who, old, rnd) })), after: mix(fresh, rnd).map((who) => ({ who, names: choices(who, known, rnd) })) };
}
/* when you get to each of them. it gets faster, because it always does */
export function times(n, slow = false, from = 1.7) { const t = []; let a = from; for (let i = 0; i < n; i++) { t.push(+a.toFixed(3)); a += slow ? 3.2 : Math.max(.95, 1.55 * .9 ** i); } return { at: t, end: +a.toFixed(3) }; }
export const SCORE = ["None of them. They’ve all noticed.", "One of six. That’s who you’ll be having lunch with.", "Two of six. You can get a long way on “hey, you”.", "Three of six. That’s half of everybody.", "Four of six. Craig got two, and he’s Craig.", "Five of six. You’ve done this before.", "All six. They’re a bit worried about you."];
export const wrong = (who, said) => { const o = PEOPLE.find((p) => p.name === said); return `${o ? `${up(o.name)}’s the ${o.id}. ` : ""}This is ${up(who.name)}. ${who.why}`; };
const ORD = ["", "First day", "Day two", "Day three", "Day four", "Day five", "Day six", "Day seven"]; export const called = (day) => ORD[day] || "First day";
export const sent = (day, right) => `${called(day).toLowerCase()}. six people asked me what they’re called and i got ${right === 6 ? "all six" : right ? word(right) : "none of them"}.`;
/* the name on the sign, from a link or a box. letters and a few marks, and not too long */
export const tidy = (s) => String(s ?? "").replace(/[^\p{L}\p{M}\p{N} .'’&-]/gu, "").replace(/\s+/g, " ").trim().slice(0, 18).trim();
export const fromLink = (hash) => { try { return tidy(decodeURIComponent(String(hash || "").replace(/^#/, "").replace(/\+/g, " "))); } catch { return ""; } };
export const toLink = (name) => "https://officenoun.xyz/first-day/" + (tidy(name) ? "#" + encodeURIComponent(tidy(name)) : "");
/* which day you're on. it's kept in your own browser, and it only moves on when the date does, or when you say so */
export function read(s) { try { const o = JSON.parse(s); const day = Number(o.day); if (!Number.isInteger(day) || day < 1 || day > WEEK || !/^\d{4}-\d\d-\d\d$/.test(o.on)) return null; return { day, on: o.on, forgot: (Array.isArray(o.forgot) ? o.forgot : []).filter((i) => ONE.has(i)) }; } catch { return null; } }
export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const next = (kept, on) => !kept ? 1 : kept.on === on ? kept.day : Math.min(WEEK, kept.day + 1);
