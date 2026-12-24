/* what the fire takes, and when. pure: nothing here touches the page. */
import { kind, tidy } from "../returns/rules.js";
import { heavy } from "./careful.js";
export { heavy, tidy };

export const HOME = "https://officenoun.xyz/fire/", ROOM = "#the-fire", API = "https://pointcast.xyz/api/loom";
/* taken down by the desk, by message id */
export const HIDE = [];
export const MAX = { words: 60, name: 24 };
const long = (s) => [...s].length;

export const SAY = {
  empty: "one thing. any size.",
  person: "is that a person? first names only, please.",
  private: "leave out the numbers and we'll take it.",
  coin: "no coins or wallets at this fire.",
  other: "that one won't go on. try other words.",
  long: "sixty letters or fewer. the paper's only so big.",
  name: "that name's too long for the paper. twenty-four letters."
};

/* ---- is that a person? two capitalised words in a row that aren't ordinary ones ---- */
const ORDINARY = new Set(`a an and are am at be been being but by can for from had has have he her his i if in is it its me my no not of off on or our out she so that the their them then there they this to up us was we were what when will with you your all any every each one two three four five six seven eight nine ten first second last next new old big little more most some such only just very too also
monday tuesday wednesday thursday friday saturday sunday january february march april may june july august september october november december spring summer autumn fall winter christmas eve day night week weekend month year today tonight tomorrow yesterday morning afternoon evening holiday holidays thanksgiving easter halloween valentine valentines black cyber prime happy merry
meeting meetings email emails reply call calls phone zoom teams slack google docs drive sheets microsoft excel word outlook calendar invite invites deck decks slide slides budget version final draft report reports review reviews sync standup stand circle back touch base follow action items item deadline deadlines quick low high tide rounding being waiting hold work working job office desk printer paper jam coffee mug snack lunch dinner breakfast kitchen fridge microwave chair chairs stairs door doors window windows elevator parking traffic commute bus train car cars flight flights airport road rain heat cold snow weather sun
password passwords login update updates app apps software wifi internet laptop screen keyboard mouse cable cables charger battery inbox spam alerts notifications group chat video camera mute reading writing doing saying getting going looking trying making having taking asking checking saving spending buying selling paying moving cleaning cooking running sleeping driving scrolling refreshing small talk open plan floor team teams mandatory fun happy hour annual performance self assessment time sheet sheets expense expense's daylight savings leap middle management human resources real estate social media news feed reality television season finale dry january flat tire customer service wait times auto renew free trial terms conditions fine print junk mail snooze button alarm clock other people's other`.split(/\s+/));
const WORD = /^\p{Lu}(?:\p{Ll}+|['’]\p{Lu}\p{Ll}+)(?:['’-]\p{Lu}?\p{Ll}+)*$/u;
const own = /^(my|our|your|his|her|their)$/i;
export function person(raw) {
  const s = String(raw ?? "").normalize("NFKC"), shouting = s === s.toUpperCase();
  const bits = s.split(/(\s+|[,.;:!?()"“”]+)/);
  let before = "";
  for (let i = 0; i < bits.length; i += 2) {
    let w = bits[i].replace(/['’]s$/iu, "");
    if (shouting && [...w].length > 1) w = w[0] + w.slice(1).toLowerCase();
    const looks = WORD.test(w) && !ORDINARY.has(w.toLowerCase());
    if (looks && before && !own.test(before)) return true;
    before = looks && /^\s+$/.test(bits[i + 1] || "") ? w : "";
  }
  /* a title and a name, or an initial and a name */
  return /\b(Mr|Mrs|Ms|Mx|Dr|Prof)\.?\s+\p{Lu}\p{Ll}+/u.test(s) || /(^|\s)\p{Lu}\.\s?\p{Lu}\p{Ll}{2,}/u.test(s);
}
/* numbers, emails, addresses, wallets, links, handles */
const ADDRESS = /\b\d{1,6}[a-z]?\s+([\p{L}'.]+\s+){0,3}(street|st|road|rd|avenue|ave|lane|ln|drive|dr|boulevard|blvd|court|ct|way|place|pl|terrace|crescent|highway|hwy)\b\.?|\b(apartment|apt|unit|flat|suite|room)\s*#?\s*\d+|\b(calle|avenida|avda|jalan|jl\.?|gang)\s+[\p{L} .]*\d+|\d+\s*(号|號|番地|丁目)|p\.? ?o\.? box \d+|[\p{L}]+ (street|road|avenue) \d+/iu;
export function barred(raw) {
  const s = String(raw ?? "").normalize("NFKC"), k = kind(raw);
  if (k === "coin") return /0x[0-9a-f]{8}|\b(tz[1-4]|KT1|bc1)[0-9a-z]{20,}|[1-9A-HJ-NP-Za-km-z]{32,}|\.(eth|tez|sol)\b/i.test(s) ? "private" : "coin";
  if (["handle", "secret", "email", "phone", "link"].includes(k) || ADDRESS.test(s) || /@\s?\p{L}{2,}|\d[\d\s().-]{6,}\d/u.test(s)) return "private";
  return k ? "other" : "";
}

/* the whole look at a paper. careful comes before everything, the name, the numbers and the length */
export function check(wordsRaw, nameRaw = "") {
  const words = tidy(wordsRaw), name = tidy(nameRaw), no = (why) => ({ words, name, why });
  /* the name box too: somebody might carry on in it. not when the two only add up to something by being side by side */
  if (heavy(wordsRaw) || heavy(nameRaw)) return no("heavy");
  if (!words) return no("empty");
  if (person(wordsRaw) || person(nameRaw)) return no("person");
  const b = barred(wordsRaw) || barred(nameRaw);
  if (b) return no(b);
  if (long(words) > MAX.words) return no("long");
  if (long(name) > MAX.name) return no("name");
  return no("");
}

/* ---- the calendar of it ---- */
const AIR_ENDS = Date.parse("2026-12-26T00:00:00-08:00");
const LIT = Date.parse("2026-12-24T16:00:00-08:00"), DAY_ONE = Date.parse("2026-12-24T00:00:00-08:00"), OVER = Date.parse("2026-12-27T00:00:00-08:00");
/* whether "burn it on the air" is there, and the one line about the channel, if it's time for one */
export function when(t) {
  const channel = t < DAY_ONE || t >= OVER ? "" : t < LIT ? "the fire's on the channel from 4pm pacific today." : t < AIR_ENDS ? "the fire's on the channel now." : "the office had its fire on the channel.";
  return { air: t < AIR_ENDS, channel };
}

/* ---- the line in the room, and reading it back ---- */
export const line = (p) => ({ to: ROOM, from: { name: p.name || "somebody", kind: "human" }, kind: "note", body: `done with: ${p.words}\n${HOME}` });
export function read(room, hide = HIDE) {
  const messages = Array.isArray(room?.messages) ? room.messages : [], ops = Array.isArray(room?.ops) ? room.ops : [];
  const down = new Set([...hide, ...ops.filter((o) => o?.op === "hide").map((o) => o.id)]), out = [];
  for (const m of messages) {
    if (!m || m.hidden || m.via || m.parent || down.has(m.id) || (m.from || {}).kind !== "human") continue;
    const words = (/^done with: (.+)$/m.exec(String(m.body || "")) || [])[1];
    if (!words) continue;
    const name = tidy(m.from.name);
    out.push(check(words, name === "somebody" ? "" : name));
  }
  return out;
}
export const shareText = (words) => `i'm done with ${words.replace(/[.!?。！？\s]+$/u, "")}. it's on the fire.`;
