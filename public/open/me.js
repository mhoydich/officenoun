/* who you are, as far as this phone knows: your name, your socials, the days you've been in, and your badge (copied/badge.js).
   it's all kept in this browser and none of it is sent anywhere by itself. there's no account, so there's nothing to log in to.
   a private picture can carry the same badge to another device. old passkeys can still be read here. */
import { keyOf, make } from "./copied/badge.js";
import { checkIn } from "./rules.js";

/* any page on the site can say hi with this one: { name } */
const HINT = "officenoun.me";
export const PLACES = [["x", "x"], ["bluesky", "bluesky"], ["instagram", "instagram"], ["threads", "threads"], ["tiktok", "tiktok"], ["farcaster", "farcaster"]];
export const MOST = 6;

/* ---- the drawer it's kept in. a private window may not have one, and then a visit is only a visit ---- */
// Only fresh badges and deliberate imports may create a record. A stale tab may only update one.
const stored = new WeakSet();
let drawer = null, channel = null;
export function watchBadges(refresh) {
  window.addEventListener("storage", e => { if (e.key === HINT || e.key === null) refresh(); });
  window.addEventListener("pageshow", e => { if (e.persisted) refresh(); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) refresh(); });
  try {
    channel = new BroadcastChannel("town:passport");
    channel.onmessage = e => { if (["local", "signout"].includes(e.data?.kind)) refresh(); };
  } catch { /* storage events and checks when using a badge still work */ }
}
function changed() {
  // A notification carries no name, badge ID or key. Another tab reads its own drawer.
  try {
    // The one-time card preview writes a choice without subscribing to future events.
    const sender = channel || new BroadcastChannel("town:passport");
    sender.postMessage({ kind: "local" });
    if (!channel) sender.close();
  } catch { /* optional */ }
}
export async function stillHere(p) {
  if (!stored.has(p)) return true; // A visitor may be using a new badge without persistent storage.
  try { return await soon(use("readonly", s => s.getKey(p.address))) === p.address; }
  catch { return false; }
}
const open = () => drawer ??= new Promise((ok, no) => {
  const r = indexedDB.open("officenoun", 1);
  r.onupgradeneeded = () => r.result.createObjectStore("people", { keyPath: "address" });
  r.onsuccess = () => ok(r.result);
  r.onerror = () => no(r.error);
  r.onblocked = () => no(new Error("storage-blocked"));
});
async function use(mode, what) {
  const db = await soon(open());
  return new Promise((ok, no) => {
    const t = db.transaction("people", mode), r = what(t.objectStore("people"));
    t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => no(t.error);
  });
}
function soon(p, ms = 1500) {
  let timer;
  const timeout = new Promise((_, no) => { timer = setTimeout(() => no(new Error("slow")), ms); });
  return Promise.race([p, timeout]).finally(() => clearTimeout(timer));
}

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

// Keep the optional PointCast suggestion on the badge. Local edits must preserve the
// current record's preference, even if the tab has an old copy or a private picture.
const validShortcut = value => typeof value === "string" && /^[a-f0-9]{64}$/.test(value);
function withShortcut(p, shortcut) {
  const row = { ...p };
  if (validShortcut(shortcut)) row.pointcast = shortcut;
  else delete row.pointcast;
  return row;
}

/* only what this file wrote, however it got there */
function tidy(p) {
  const c = checkIn(p?.name ?? "");
  if (!c.name || c.name !== p.name) return null;
  const ok = new Set(PLACES.map(([k]) => k)), on = (Array.isArray(p.on) ? p.on : []).filter((o) => ok.has(o?.on) && handle(o.who) === o.who).slice(0, MOST);
  return { ...(validShortcut(p.pointcast) ? { pointcast: p.pointcast } : {}),
    name: p.name, address: p.address ?? "", keys: p.keys ?? null, seed: p.seed?.length === 32 ? p.seed : null, far: !!p.far, last: Number(p.last) || 0,
    on: on.map((o) => ({ on: o.on, who: o.who, id: /^\w{5,30}$/.test(o.id ?? "") ? o.id : "" })), days: (Array.isArray(p.days) ? p.days : []).filter((d) => /^\d{4}-\d\d-\d\d$/.test(d)).slice(-400) };
}

/* everybody who's sat down from this browser, the latest first */
export async function everybody() {
  let all = [];
  try { all = (await soon(use("readonly", (s) => s.getAll()))) ?? []; } catch { /* fine */ }
  const list = all.map(tidy).filter(Boolean).sort((a, b) => b.last - a.last);
  for (const p of list) if (p.address) stored.add(p);
  if (list.length) return list;
  try { const p = tidy(JSON.parse(localStorage.getItem(HINT))); return p ? [p] : []; } catch { return []; }
}
export async function keep(p) {
  const existing = stored.has(p);
  if (p.address) {
    try {
      let written = false;
      await use("readwrite", store => {
        const read = store.get(p.address);
        read.onsuccess = () => {
          if (existing && !read.result) return;
          store.put(withShortcut(p, read.result?.pointcast));
          written = true;
        };
      });
      if (!written) return false;
      stored.add(p);
    } catch { if (existing) return false; /* a fresh badge can still work for this visit */ }
  }
  try { localStorage.setItem(HINT, JSON.stringify({ name: p.name })); } catch { /* fine */ }
  if (!existing && stored.has(p)) changed();
  return stored.has(p);
}
/* Select by public id and preserve this badge's local visits and handles in one transaction.
   A failed or slow read must never be mistaken for an empty drawer when restoring a picture. */
export async function rememberBadge(person, { pointcast } = {}) {
  // A PointCast preview passes "" for a one-time choice or a digest to remember it.
  if (pointcast !== undefined && pointcast !== "" && !validShortcut(pointcast)) throw Error("invalid-shortcut");
  if (!keyOf(person?.address) || !person.keys?.privateKey) throw Error("no-badge");
  let next, failure = "badge-removed";
  try {
    await use("readwrite", store => {
      const lookup = store.getAll();
      lookup.onsuccess = () => {
        const rows = lookup.result.map(tidy).filter(Boolean);
        const previous = rows.find(p => p.address === person.address);
        if (!previous && stored.has(person)) return;
        if (pointcast !== undefined) {
          // A second tab could have changed the badge, removed the match, or linked another.
          const changed = previous && (previous.name !== person.name || previous.pointcast !== person.pointcast);
          const alreadyLinked = pointcast && rows.some(row => row.address !== person.address && row.pointcast === pointcast);
          if (changed || alreadyLinked || (pointcast && previous?.pointcast && previous.pointcast !== pointcast)) {
            failure = "badge-changed";
            return;
          }
        }
        const last = rows.reduce((latest, p) => Math.max(latest, p.last + 1), Date.now());
        next = withShortcut({ ...person, last }, pointcast || previous?.pointcast);
        if (previous) {
          next.days = previous.days;
          next.on = previous.on;
          next.far = previous.far || person.far;
        }
        store.put(next);
      };
    });
  } catch { throw Error("storage-unavailable"); }
  if (!next) throw Error(failure);
  stored.add(next);
  try { localStorage.setItem(HINT, JSON.stringify({ name: next.name })); } catch { /* optional hint */ }
  changed();
  return next;
}
export async function forgetPointCast(p) {
  if (!stored.has(p) || !validShortcut(p.pointcast)) return false;
  let removed = false;
  await use("readwrite", store => {
    const read = store.get(p.address);
    read.onsuccess = () => {
      if (read.result?.pointcast !== p.pointcast) return;
      store.put(withShortcut(read.result));
      removed = true;
    };
  });
  if (removed) changed();
  return removed;
}
export async function forget(p) {
  if (p?.address) {
    try {
      const removed = await use("readwrite", store => {
        const key = store.getKey(p.address);
        key.onsuccess = () => { if (key.result === p.address) store.delete(p.address); };
        return key;
      });
      if (stored.has(p) && removed !== p.address) return false;
    } catch { return false; }
  }
  try { localStorage.removeItem(HINT); } catch { /* fine */ }
  changed();
  return true;
}
/* somebody new. an old browser that can't make a key still gets to sit down, it just can't have a badge */
export async function start(name) {
  const p = { name, address: "", keys: null, seed: null, far: false, on: [], days: [], last: Date.now() };
  try { Object.assign(p, await soon(make())); } catch { /* fine */ }
  return p;
}

/* Read legacy badges only. WebAuthn user handles are identifiers, not secret storage. */
const any = () => crypto.getRandomValues(new Uint8Array(32));
export const canGoFar = async () => { try { return !!window.PublicKeyCredential && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable(); } catch { return false; } };
/* whoever's in the passkey, or null */
export async function comeBack() {
  const c = await navigator.credentials.get({ publicKey: { challenge: any(), userVerification: "required" } });
  return unpacked(new Uint8Array(c?.response?.userHandle ?? []));
}
export async function unpacked(bytes) {
  if (bytes.length < 33 || bytes.length > 64) return null;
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
