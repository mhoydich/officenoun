/* who you are, as far as this phone knows: your name, your socials, the days you've been in, and your badge (copied/badge.js).
   it's all kept in this browser and none of it is sent anywhere by itself. there's no account, so there's nothing to log in to.
   if you want to be you on your other devices too, your badge goes in a passkey. that's yours, and we never see it. */
import { keyOf, make } from "./copied/badge.js";
import { checkIn } from "./rules.js";

/* any page on the site can say hi with this one: { name } */
const HINT = "officenoun.me";
export const PLACES = [["x", "x"], ["bluesky", "bluesky"], ["instagram", "instagram"], ["threads", "threads"], ["tiktok", "tiktok"], ["farcaster", "farcaster"]];
export const MOST = 6;

/* ---- the drawer it's kept in. a private window may not have one, and then a visit is only a visit ---- */
let drawer = null;
const open = () => drawer ??= new Promise((ok, no) => {
  const r = indexedDB.open("officenoun", 1);
  r.onupgradeneeded = () => r.result.createObjectStore("people", { keyPath: "address" });
  r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => no(r.error);
});
async function use(mode, what) {
  const db = await open();
  return new Promise((ok, no) => {
    const t = db.transaction("people", mode), r = what(t.objectStore("people"));
    t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => no(t.error);
  });
}
const soon = (p, ms = 1500) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error("slow")), ms))]);

/* ---- a handle, tidied. people paste the whole address, or put an @ on it, and both are fine ---- */
export function handle(raw) {
  const s = String(raw ?? "").trim().replace(/^https?:\/\//i, "").replace(/[?#].*$/, "").replace(/\/+$/, "");
  const last = s.replace(/^(www\.|mobile\.|m\.)?(x|twitter|instagram|threads|tiktok|bsky|farcaster|warpcast)\.(com|net|app|xyz)\/(profile\/)?/i, "").replace(/^@/, "");
  return /^[\w][\w.-]{0,49}$/.test(last) && !last.endsWith(".") ? last : "";
}

/* ---- the days ---- */
export const dayOf = (t) => new Date(t).toLocaleDateString("en-CA");
const NTH = ["first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth"];
export const nth = (n) => NTH[n - 1] ?? `${n}${[11, 12, 13].includes(n % 100) ? "th" : ({ 1: "st", 2: "nd", 3: "rd" })[n % 10] ?? "th"}`;
/* the day this would be if they sat down now */
export const dayNumber = (p, t) => p.days.length + (p.days.includes(dayOf(t)) ? 0 : 1);

/* only what this file wrote, however it got there */
function tidy(p) {
  const c = checkIn(p?.name ?? "");
  if (!c.name || c.name !== p.name) return null;
  const ok = new Set(PLACES.map(([k]) => k)), on = (Array.isArray(p.on) ? p.on : []).filter((o) => ok.has(o?.on) && handle(o.who) === o.who).slice(0, MOST);
  return { name: p.name, address: p.address ?? "", keys: p.keys ?? null, seed: p.seed?.length === 32 ? p.seed : null, far: !!p.far, last: Number(p.last) || 0,
    on: on.map((o) => ({ on: o.on, who: o.who, id: /^\w{5,30}$/.test(o.id ?? "") ? o.id : "" })), days: (Array.isArray(p.days) ? p.days : []).filter((d) => /^\d{4}-\d\d-\d\d$/.test(d)).slice(-400) };
}

/* everybody who's sat down from this browser, the latest first */
export async function everybody() {
  let all = [];
  try { all = (await soon(use("readonly", (s) => s.getAll()))) ?? []; } catch { /* fine */ }
  const list = all.map(tidy).filter(Boolean).sort((a, b) => b.last - a.last);
  if (list.length) return list;
  try { const p = tidy(JSON.parse(localStorage.getItem(HINT))); return p ? [p] : []; } catch { return []; }
}
export async function keep(p) {
  try { localStorage.setItem(HINT, JSON.stringify({ name: p.name })); } catch { /* fine */ }
  if (!p.address) return;
  try { await soon(use("readwrite", (s) => s.put({ ...p }))); } catch { /* fine */ }
}
export async function forget(p) {
  try { localStorage.removeItem(HINT); } catch { /* fine */ }
  if (p?.address) try { await soon(use("readwrite", (s) => s.delete(p.address))); } catch { /* fine */ }
}
/* somebody new. an old browser that can't make a key still gets to sit down, it just can't have a badge */
export async function start(name) {
  const p = { name, address: "", keys: null, seed: null, far: false, on: [], days: [], last: Date.now() };
  try { Object.assign(p, await soon(make())); } catch { /* fine */ }
  return p;
}

/* ---- your other devices. the badge's seed and your name go inside a passkey, in the part that's handed back when you use it.
   face id, touch id or whatever your phone does is what opens it, and it goes wherever your passkeys go. there's nothing to
   check on a server, because having the badge is the whole point, so the challenge is only there because it has to be. ---- */
const any = () => crypto.getRandomValues(new Uint8Array(32)), text = new TextEncoder();
export const canGoFar = async () => { try { return !!window.PublicKeyCredential && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable(); } catch { return false; } };
/* 64 bytes at most: the seed, then as much of the name as fits */
export function packed(seed, name) {
  const n = [...name];
  while (text.encode(n.join("")).length > 32) n.pop();
  return Uint8Array.from([...seed, ...text.encode(n.join(""))]);
}
export async function goFar(p) {
  await navigator.credentials.create({ publicKey: {
    challenge: any(), rp: { name: "Office Noun" }, user: { id: packed(p.seed, p.name), name: p.name, displayName: p.name }, attestation: "none",
    pubKeyCredParams: [{ type: "public-key", alg: -7 }, { type: "public-key", alg: -257 }], authenticatorSelection: { residentKey: "required", userVerification: "required" },
  } });
  p.far = true; await keep(p);
}
/* whoever's in the passkey, or null */
export async function comeBack() {
  const c = await navigator.credentials.get({ publicKey: { challenge: any(), userVerification: "required" } });
  return unpacked(new Uint8Array(c?.response?.userHandle ?? []));
}
export async function unpacked(bytes) {
  if (bytes.length < 33) return null;
  const { name } = checkIn(new TextDecoder().decode(bytes.slice(32)));
  return name ? { name, ...(await make(bytes.slice(0, 32))), far: true, on: [], days: [], last: Date.now() } : null;
}
/* what the Loom remembers about a badge: the days it was in, and where else it said it was. sent is what ?from= gives back */
export function remember(p, sent, room) {
  if (!keyOf(p.address)) return p;
  const mine = (Array.isArray(sent) ? sent : []).filter((m) => m?.to === room && Number.isFinite(Date.parse(m.at))).sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  p.days = [...new Set([...p.days, ...mine.map((m) => dayOf(Date.parse(m.at)))])].sort();
  for (const m of mine) for (const [, who, on, id] of String(m.body ?? "").matchAll(/i'm ([\w.:-]{1,80}) on (x|bluesky), post (\w{5,30})(?!\w|…)/g)) if (!p.on.some((o) => o.on === on)) p.on.push({ on, who, id });
  return p;
}
