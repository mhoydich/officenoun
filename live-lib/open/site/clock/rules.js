/* the time clock's sums. pure: nothing here touches the page. */

/* visit ids the desk has taken off the wall */
import { unkind } from "../just-now/kind-words.js";
export const HIDE = [];
export const DESK = "https://pointcast.xyz/api/front-desk", ROOM = "https://pointcast.xyz/api/loom?to=%23officenoun-crew", TZ = "America/Los_Angeles";

/* a short list of words that don't go on a wall, stored turned thirteen letters so the file isn't a list of them */
const rot = (s) => s.replace(/[a-z]/g, (c) => String.fromCharCode((c.charCodeAt(0) - 97 + 13) % 26 + 97));
const SLURS = new RegExp("(^|[^a-z])(" + ["avttre", "avttn", "snttbg", "snt", "ergneq", "xvxr", "fcvp", "puvax", "genaal", "jrgonpx", "pbba", "tbbx", "qlxr"].map(rot).join("|") + ")(f|rq)?(?![a-z])");
const LEET = { 0: "o", 1: "i", 3: "e", 4: "a", 5: "s", 7: "t", "@": "a", $: "s" };
const LINK = /:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|xyz|io|co|ai|app|dev|me|ly|gg|fun|art|money|tv|info|biz|sol|eth|tez|link|site|online|shop|store|top|to|so|sh|us|uk|ru|cn|de|club|vip|pro|page|lol|wtf)\b/i;
const WALLET = /0x[0-9a-f]{40}|\b(tz[1-4]|KT1)[1-9A-HJ-NP-Za-km-z]{33}|\bbc1[0-9a-z]{25,}|\b(?=[1-9A-HJ-NP-Za-km-z]*\d)(?=[1-9A-HJ-NP-Za-km-z]*[A-Z])[1-9A-HJ-NP-Za-km-z]{32,}\b/;

/* why a stranger's words stay off the wall, or "" if they're fine */
export function bad(raw) {
  const s = String(raw ?? "");
  if (/[^\P{Cc}\t\n\r]|[^\P{Cf}\u200d]|[\u2028\u2029]|\p{M}{3,}/u.test(s)) return "control characters";
  const t = s.normalize("NFKC"), low = t.toLowerCase();
  if (LINK.test(t) || /\bdot\s*(com|fun|xyz|io|gg|net|org)\b/i.test(t)) return "a link";
  if (unkind(t)) return "that word";
  if (/@\s*@/.test(t) || (t.match(/@/g) || []).length >= 3) return "a run of @s";
  if (WALLET.test(t)) return "a wallet address";
  if (SLURS.test(low) || SLURS.test(low.replace(/[013457@$]/g, (c) => LEET[c]))) return "that word";
  return "";
}
export const cut = (s, n) => { const a = [...String(s ?? "").replace(/\s+/g, " ").trim()]; return a.length > n ? a.slice(0, n - 1).join("").trimEnd() + "…" : a.join(""); };

/* the front desk's book, made into cards. newest first. nothing but what the page shows gets through */
export function cards(visitors, hide = HIDE) {
  const out = []; let dropped = 0;
  for (const v of Array.isArray(visitors) ? visitors : []) {
    if (!v || typeof v !== "object" || hide.includes(v.id)) continue;
    const person = v.kind === "human", at = Date.parse(v.created_at), purpose = person ? "" : String(v.purpose ?? "");
    if (typeof v.name !== "string" || !v.name.trim() || !Number.isFinite(at) || bad(v.name) || bad(purpose)) { dropped++; continue; }
    const size = v.kind === "cohort" && Number.isInteger(v.size) && v.size > 1 ? v.size : 0;
    out.push({ id: String(v.id), bot: !person, name: cut(v.name, 28), full: v.name, purpose: cut(purpose, 120), at, size });
  }
  return { list: out.sort((a, b) => b.at - a.at), dropped };
}

/* one card, one count */
export function heading(list) {
  const n = list.length, b = list.filter((c) => c.bot).length;
  if (!n) return "nobody's in yet. it's early.";
  const who = n === 1 ? (b ? "it's a bot." : "a person.") : b === n ? "all bots." : !b ? "all people." : b === 1 ? "1 of them is a bot." : `${b} of them are bots.`;
  return `${n} in today. ${who}`;
}

export const key = (name) => String(name ?? "").replace(/\s*\(.*$/, "").replace(/\s+/g, " ").trim().toLowerCase();
/* when each name was last heard in the crew room */
export function heard(room) {
  const by = new Map();
  for (const p of [...(room?.participants || []), ...(room?.messages || []).map((m) => ({ name: m?.from?.name, lastAt: m?.at }))]) {
    const k = key(p?.name), at = Date.parse(p?.lastAt);
    if (k && Number.isFinite(at) && !(by.get(k) >= at)) by.set(k, at);
  }
  return by;
}
/* our desks that haven't punched in. only a bot's card moves one to IN */
export const out = (desks, list) => { const inside = new Set(list.filter((c) => c.bot).map((c) => key(c.full))); return (desks || []).filter((d) => !inside.has(key(d.name))); };

/* ---- time, all of it pacific ---- */
const parts = (t) => Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: TZ, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", weekday: "short" }).formatToParts(new Date(t)).map((p) => [p.type, p.value]));
export function now(t = Date.now()) { const p = parts(t); return { day: `${p.year}-${p.month}-${p.day}`, h: +p.hour % 24, m: +p.minute, s: +p.second, week: p.weekday.toLowerCase() }; }
export const dayOf = (t) => now(t).day;
export function clockTime(t) { const { h, m } = now(t); return `${h % 12 || 12}:${String(m).padStart(2, "0")}`; }
export const stamp = (t) => `${clockTime(t)} ${now(t).h < 12 ? "am" : "pm"}`;
export function when(at, t = Date.now()) { return dayOf(at) === dayOf(t) ? stamp(at) : new Intl.DateTimeFormat("en-US", { timeZone: TZ, month: "short", day: "numeric" }).format(at).toLowerCase(); }
/* monday to friday of the week a day is in. on a weekend that day gets its own line */
export function week(day) {
  const d = new Date(day + "T12:00:00Z"), dow = d.getUTCDay(), at = (i) => new Date(d.getTime() + (i - ((dow + 6) % 7)) * 864e5).toISOString().slice(0, 10);
  const rows = ["monday", "tuesday", "wednesday", "thursday", "friday"].map((label, i) => ({ label, day: at(i) }));
  if (dow === 6 || dow === 0) rows.push({ label: dow ? "saturday" : "sunday", day });
  return rows;
}

/* what somebody typed, held to the front desk's own rule for a handle */
export function checkName(raw) {
  const name = String(raw ?? "").replace(/\s+/g, " ").trim();
  if (name.length < 2) return { name, why: "it needs a name. two letters or more." };
  if (name.length > 28) return { name, why: "28 characters is all the card holds." };
  if (!/^[a-z0-9][a-z0-9._ -]*$/i.test(name)) return { name, why: "the front desk takes plain letters, numbers, spaces, dots, dashes and underscores. start with a letter or a number. no accents yet." };
  return { name, why: bad(name) ? "the wall won't take that one. try another." : "" };
}
/* what to say when the desk says no */
export function refusal(status, body) {
  if (status === 429 && /full/i.test(body?.error || "")) return "the book is full for today. it holds 200. your name is still in the box.";
  if (status === 429) return "too many punches from this connection. give it ten minutes. your name is still in the box.";
  if (status >= 500 || !status) return "the front desk didn't answer. your name is still in the box. try again.";
  return "the front desk wouldn't take it. your name is still in the box.";
}
export const tweet = (at) => `i punched in at ${clockTime(at)}. another day at the office. officenoun.xyz/clock`;

/* what this browser remembers: punches by name, the last two weeks of them */
export const STORE = "officenoun.clock";
export function load(storage) { try { const j = JSON.parse(storage.getItem(STORE)); if (j && typeof j.cards === "object" && j.cards) return j; } catch { /* a fresh book */ } return { last: "", cards: {} }; }
export function punch(book, name, at) {
  const k = key(name), days = { ...(Object.hasOwn(book.cards, k) ? book.cards[k] : {}), [dayOf(at)]: at };
  for (const d of Object.keys(days)) if (at - days[d] > 14 * 864e5) delete days[d];
  return { last: name, cards: { ...book.cards, [k]: days } };
}
export const daysFor = (book, name) => (Object.hasOwn(book.cards, key(name)) ? book.cards[key(name)] : {});
export function save(storage, book) { try { storage.setItem(STORE, JSON.stringify(book)); } catch { /* it still works until the tab closes */ } }
