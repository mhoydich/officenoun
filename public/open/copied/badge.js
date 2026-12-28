/* a copy of live-lib/open/badge.js, written by scripts/open-page.mjs. change that one, not this one. */
/* a badge is a key your phone makes the first time you sit down. it's never sent to us, and every note you send is signed with
   it. so the room can tell it's the same you as yesterday, and nobody gets to be you by typing your name. CC0
   it only wants crypto.subtle with ed25519, which browsers, workers and node all have. nothing here fetches or keeps anything. */
const LETTERS = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz", ED = [0xed, 0x01];
const LATE = 15; /* minutes a note can take to get here, or a phone's clock can be off by */
const text = new TextEncoder();

function b58(bytes) {
  let n = 0n, s = "";
  for (const b of bytes) n = n * 256n + BigInt(b);
  for (; n; n /= 58n) s = LETTERS[Number(n % 58n)] + s;
  return s;
}
function un58(s) {
  let n = 0n;
  for (const c of s) n = n * 58n + BigInt(LETTERS.indexOf(c));
  const out = [];
  for (; n; n >>= 8n) out.unshift(Number(n & 255n));
  return out;
}
const b64 = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const un64 = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

/* the public half of the key, written the usual way (did:key). it goes in the note's from.address, which is what that's for */
export const address = (raw) => `did:key:z${b58([...ED, ...raw])}`;
export function keyOf(a) {
  const hit = /^did:key:z(6Mk[1-9A-HJ-NP-Za-km-z]{44})$/.exec(a ?? "");
  if (!hit) return null;
  const all = un58(hit[1]);
  return all.length === 34 && all[0] === ED[0] && all[1] === ED[1] ? Uint8Array.from(all.slice(2)) : null;
}
/* the twelve letters in the link somebody posts. they're made from the badge and the account together, so all they can ever show
   is that this account's the same person as this badge. if a friend passes the link on, it says nothing about the friend */
export async function pass(a, on, who) {
  if (!keyOf(a) || !on || !who) return "";
  return b58(new Uint8Array(await crypto.subtle.digest("SHA-256", text.encode(["office noun badge 1", a, on, who.toLowerCase()].join("\n"))))).slice(-12);
}

/* what gets signed: which room, who, what they said and the minute they said it. so a note can't be moved, renamed or saved for later */
const whole = (room, name, said, minute) => text.encode(["office noun badge 1", room, name, said, minute].join("\n"));

/* a badge from its seed, 32 random bytes that the whole key comes from. the same seed is the same badge on any device */
const PKCS8 = [0x30, 0x2e, 2, 1, 0, 0x30, 5, 6, 3, 0x2b, 0x65, 0x70, 4, 0x22, 4, 0x20];
export async function make(seed = crypto.getRandomValues(new Uint8Array(32))) {
  const der = Uint8Array.from([...PKCS8, ...seed]), ed = { name: "Ed25519" };
  const { x } = await crypto.subtle.exportKey("jwk", await crypto.subtle.importKey("pkcs8", der, ed, true, ["sign"]));
  return { keys: { privateKey: await crypto.subtle.importKey("pkcs8", der, ed, false, ["sign"]) }, address: address(un64(x)), seed };
}
/* A fresh move can say the same thing twice in one minute, e.g. sit, share, hide.
   Make it distinct before signing. A retry keeps the original move. */
export const deskUpdate = body => body + "\nmove " + b64(crypto.getRandomValues(new Uint8Array(9)));

/* the note's body, with one more line on the end */
export async function sign(keys, room, name, said, now) {
  const minute = Math.floor(now / 60000).toString(36), s = await crypto.subtle.sign("Ed25519", keys.privateKey, whole(room, name, said, minute));
  return `${said}\nsigned ${minute} ${b64(new Uint8Array(s))}`;
}
async function good(m, room) {
  const raw = keyOf(m?.from?.address), hit = /^([\s\S]+)\nsigned ([0-9a-z]{5,6}) ([\w-]{86})$/.exec(String(m?.body ?? "").trim());
  if (!raw || !hit || !(Math.abs(Date.parse(m.at) / 60000 - parseInt(hit[2], 36)) <= LATE)) return "";
  try {
    const key = await crypto.subtle.importKey("raw", raw, { name: "Ed25519" }, false, ["verify"]);
    return (await crypto.subtle.verify("Ed25519", key, un64(hit[3]), whole(room, m.from.name, hit[1], hit[2]))) ? hit[3] : "";
  } catch { return ""; }
}

/* which of these notes are really from the badge they say: a map of note id to address, for seats(). the same signature twice is
   somebody playing an old note back, so only the first one counts. a note that isn't in here is only a name, the same as if
   it hadn't been signed, so somebody whose phone has the wrong time still gets a desk */
const known = new Map();
export async function proofs(messages, room) {
  const out = new Map(), used = new Set(), list = [...(messages ?? [])].sort((a, b) => Date.parse(a.at) - Date.parse(b.at) || (a.seq ?? 0) - (b.seq ?? 0));
  for (const m of list) {
    if (!m?.from?.address || !m.id) continue;
    const k = JSON.stringify([room, m.id, m.at, m.from.address, m.from.name, m.body]);
    if (!known.has(k)) { if (known.size > 2000) known.clear(); known.set(k, await good(m, room)); }
    const s = known.get(k);
    if (s && !used.has(s)) { used.add(s); out.set(m.id, m.from.address); }
  }
  return out;
}

/* ---- somewhere else you are, and the post that says so ---- */
export const PLACES = ["x", "bluesky"]; /* the two where anybody can look a post up without a key */
const CLAIM = /^i'm ([\w.:-]{1,80}) on (x|bluesky), post (\w{5,30})$/;
/* A GitHub profile belongs to this visit only. It never goes into a saved badge. */
export function githubName(raw) {
  if (typeof raw !== "string") return "";
  const name = raw.trim().replace(/^(?:(?:https:\/\/)?(?:www\.)?github\.com\/|@)/i, "").replace(/\/$/, "");
  return /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/.test(name) && !name.includes("--") ? name.toLowerCase() : "";
}
export const claim = c => c.on === "github" ? `i'm ${c.who} on github, public bio` : `i'm ${c.who} on ${c.on}, post ${c.id}`;
export function claims(body) {
  const out = [];
  for (const l of String(body ?? "").split("\n").slice(1, 4)) {
    const line = l.trim(), hit = CLAIM.exec(line);
    if (hit) out.push({ on: hit[2], who: hit[1], id: hit[3] });
    const gh = /^i'm ([a-z0-9-]{1,39}) on github, public bio$/.exec(line);
    if (gh && githubName(gh[1]) === gh[1]) out.push({ on: "github", who: gh[1], id: "bio" });
  }
  return out;
}

/* the link somebody pastes, as { on, who, id }, or null */
export function post(link) {
  const s = String(link ?? "").trim();
  let hit = /^(?:https?:\/\/)?(?:www\.|mobile\.)?(?:x|twitter)\.com\/(?:i\/web|(\w{1,15}))\/status\/(\d{5,25})(?:[/?#]|$)/i.exec(s);
  if (hit) return { on: "x", who: hit[1] ?? "i", id: hit[2] };
  hit = /^(?:https?:\/\/)?bsky\.app\/profile\/([\w.:-]{3,80})\/post\/(\w{8,20})(?:[/?#]|$)/i.exec(s);
  return hit ? { on: "bluesky", who: hit[1], id: hit[2] } : null;
}
export const page = c => c.on === "github" ? `https://github.com/${githubName(c.who)}` :
  c.on === "x" ? `https://x.com/${c.who}` : `https://bsky.app/profile/${c.who}`;
