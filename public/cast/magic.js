/* Office Cast · Magic Links (Friend Door Invites + Passphrase-Locked Carry Links + Deep Links) · CC0
   Zero dependencies, runs identically in browsers (WebCrypto) and Node >= 20.
   - All magic payloads live in the URL #fragment, which browsers never send to web servers.
   - Magic Door Link (#door=...): signed by your badge for 15 minutes so a friend can tap once,
     pick a name, get their own Auth (badge + wallets + locker), and follow you automatically.
   - Magic Carry Link (#carry=...): encrypts your Auth seed with PBKDF2-SHA256 (600,000 rounds)
     + AES-256-GCM so you can scan a QR code or email the link to your phone with zero server trust. */

import { b64u, cleanLine, keyOf, makeBadge, normalizeChannel, un64u } from "./protocol.js";

export const DOOR_DOMAIN = "office-cast door 1";
export const CARRY_AAD = "office-cast-carry-v1";
export const DEFAULT_DOOR_TTL = 15 * 60;
export const MAX_DOOR_TTL = 60 * 60;
export const DEFAULT_CARRY_ROUNDS = 600_000;
export const MIN_CARRY_ROUNDS = 100_000;
export const MAX_CARRY_ROUNDS = 2_000_000;
export const MIN_CARRY_PASS = 8;

const enc = new TextEncoder();
const dec = new TextDecoder("utf-8", { fatal: true });

/* ---- 1. Magic Door Link (#door=...) : Invite a friend in 1 tap ---- */
function doorLines(d) {
  return [
    DOOR_DOMAIN,
    d.host,
    d.hostName,
    d.channel || "",
    d.note || "",
    d.nonce,
    String(d.iat),
    String(d.exp),
  ];
}

export async function createMagicDoor(host, opts = {}) {
  if (!host?.keys?.privateKey || !keyOf(host.address)) throw new Error("bad-host");
  const now = Number.isInteger(opts.nowSec) ? opts.nowSec : Math.floor(Date.now() / 1000);
  const ttl = Math.floor(Math.max(60, Math.min(MAX_DOOR_TTL, Number(opts.ttlSeconds) || DEFAULT_DOOR_TTL)));
  const channel = opts.channel ? normalizeChannel(opts.channel) || "" : "";
  const note = opts.note ? cleanLine(opts.note, 80) : "";
  const door = {
    v: 1,
    host: host.address,
    hostName: cleanLine(host.name || "a friend", 32) || "a friend",
    ...(channel ? { channel } : {}),
    ...(note ? { note } : {}),
    nonce: b64u(globalThis.crypto.getRandomValues(new Uint8Array(9))),
    iat: now,
    exp: now + ttl,
  };
  const sigBytes = new Uint8Array(
    await globalThis.crypto.subtle.sign("Ed25519", host.keys.privateKey, enc.encode(doorLines(door).join("\n")))
  );
  door.sig = b64u(sigBytes);
  return door;
}

export function encodeMagicDoor(door) {
  return b64u(enc.encode(JSON.stringify(door)));
}

export function decodeMagicDoor(raw) {
  try {
    const clean = String(raw || "").replace(/^#?door=/, "").trim();
    if (!clean || clean.length > 1600) return null;
    const obj = JSON.parse(dec.decode(un64u(clean)));
    if (!obj || obj.v !== 1 || !keyOf(obj.host) || typeof obj.sig !== "string" || obj.sig.length !== 86) return null;
    return obj;
  } catch {
    return null;
  }
}

export async function verifyMagicDoor(door, opts = {}) {
  if (!door || door.v !== 1 || !keyOf(door.host) || typeof door.sig !== "string") return { ok: false, reason: "invalid" };
  const now = Number.isInteger(opts.nowSec) ? opts.nowSec : Math.floor(Date.now() / 1000);
  if (!Number.isSafeInteger(door.iat) || !Number.isSafeInteger(door.exp)) return { ok: false, reason: "invalid" };
  if (door.exp - door.iat > MAX_DOOR_TTL || door.iat > now + 60) return { ok: false, reason: "invalid" };
  if (now >= door.exp) return { ok: false, reason: "expired" };
  try {
    const rawPub = keyOf(door.host);
    const sigBytes = un64u(door.sig);
    if (!rawPub || sigBytes.length !== 64) return { ok: false, reason: "invalid" };
    const pubKey = await globalThis.crypto.subtle.importKey("raw", rawPub, { name: "Ed25519" }, false, ["verify"]);
    const valid = await globalThis.crypto.subtle.verify(
      "Ed25519",
      pubKey,
      sigBytes,
      enc.encode(doorLines(door).join("\n"))
    );
    return valid ? { ok: true, door } : { ok: false, reason: "bad-signature" };
  } catch {
    return { ok: false, reason: "invalid" };
  }
}

export function buildDoorUrl(origin, door) {
  return `${origin.replace(/\/$/, "")}/cast/#door=${encodeMagicDoor(door)}`;
}

/* ---- 2. Magic Carry Link (#carry=...) : Passphrase-locked device handoff ---- */
async function deriveCarryKey(passphrase, salt, rounds, usage) {
  const subtle = globalThis.crypto.subtle;
  const base = await subtle.importKey("raw", enc.encode(passphrase.normalize("NFKC")), "PBKDF2", false, ["deriveKey"]);
  return subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations: rounds },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    [usage]
  );
}

export async function createCarryToken(person, passphrase, opts = {}) {
  if (!person || !(person.seed instanceof Uint8Array) || person.seed.length !== 32) throw new Error("bad-seed");
  if (typeof passphrase !== "string" || passphrase.trim().length < MIN_CARRY_PASS) throw new Error("pass-short");
  const rounds = Number.isInteger(opts.rounds) ? opts.rounds : DEFAULT_CARRY_ROUNDS;
  if (rounds < MIN_CARRY_ROUNDS || rounds > MAX_CARRY_ROUNDS) throw new Error("bad-rounds");

  const salt = globalThis.crypto.getRandomValues(new Uint8Array(16));
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const aes = await deriveCarryKey(passphrase, salt, rounds, "encrypt");
  const inner = {
    name: cleanLine(person.name || "visitor", 32) || "visitor",
    role: person.role === "agent" ? "agent" : "human",
    address: person.address || "",
    seed: b64u(person.seed),
  };
  const ct = new Uint8Array(
    await globalThis.crypto.subtle.encrypt(
      { name: "AES-GCM", iv, additionalData: enc.encode(CARRY_AAD) },
      aes,
      enc.encode(JSON.stringify(inner))
    )
  );
  const envelope = {
    v: 1,
    r: rounds,
    s: b64u(salt),
    i: b64u(iv),
    c: b64u(ct),
  };
  return b64u(enc.encode(JSON.stringify(envelope)));
}

export async function openCarryToken(raw, passphrase) {
  if (typeof passphrase !== "string" || passphrase.trim().length < MIN_CARRY_PASS) throw new Error("wrong-pass");
  const clean = String(raw || "").replace(/^#?carry=/, "").trim();
  if (!clean || clean.length > 2048) throw new Error("bad-carry");
  let env;
  try {
    env = JSON.parse(dec.decode(un64u(clean)));
  } catch {
    throw new Error("bad-carry");
  }
  if (!env || env.v !== 1 || !Number.isInteger(env.r) || env.r < MIN_CARRY_ROUNDS || env.r > MAX_CARRY_ROUNDS) {
    throw new Error("bad-carry");
  }
  const salt = un64u(env.s);
  const iv = un64u(env.i);
  const ct = un64u(env.c);
  if (salt.length !== 16 || iv.length !== 12 || ct.length < 32) throw new Error("bad-carry");

  const aes = await deriveCarryKey(passphrase, salt, env.r, "decrypt");
  let inner;
  try {
    const buf = await globalThis.crypto.subtle.decrypt(
      { name: "AES-GCM", iv, additionalData: enc.encode(CARRY_AAD) },
      aes,
      ct
    );
    inner = JSON.parse(dec.decode(new Uint8Array(buf)));
  } catch {
    throw new Error("wrong-pass");
  }

  const seed = un64u(inner.seed);
  if (seed.length !== 32) throw new Error("bad-carry");
  const badge = await makeBadge(seed);
  if (inner.address && inner.address !== badge.address) throw new Error("wrong-pass");
  return {
    ...badge,
    name: cleanLine(inner.name || "visitor", 32) || "visitor",
    role: inner.role === "agent" ? "agent" : "human",
  };
}

export function buildCarryUrl(origin, carryToken) {
  return `${origin.replace(/\/$/, "")}/cast/#carry=${carryToken}`;
}

export function buildCarryMailto(carryUrl, name = "") {
  const subject = name ? `Office Cast magic link for ${name}` : "Your Office Cast magic link";
  const body = [
    "Open this link on your phone or other computer, then type the passphrase you picked:",
    "",
    carryUrl,
    "",
    "Keep your passphrase separate from this email. The link stays in your browser and never goes to a server.",
  ].join("\n");
  return `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

/* ---- 3. URL Fragment Router (#door=, #carry=, #ch=, #cast=, #nye, #confetti, #games, #game=) ---- */
export function parseMagicHash(hash) {
  const h = String(hash || "").replace(/^#/, "").trim();
  if (!h) return { kind: "none" };
  if (h === "nye" || h === "2027" || h === "confetti") return { kind: "surface", surface: "nye" };
  if (h === "games" || h === "arcade") return { kind: "surface", surface: "arcade" };
  if (h.startsWith("game=")) {
    const g = decodeURIComponent(h.slice(5)).trim();
    return ["sweep", "midnights", "cannon", "crew-shift"].includes(g) ? { kind: "game", game: g } : { kind: "none" };
  }
  if (h.startsWith("door=")) return { kind: "door", raw: h.slice(5) };
  if (h.startsWith("carry=")) return { kind: "carry", raw: h.slice(6) };
  if (h.startsWith("ch=")) {
    const ch = normalizeChannel(decodeURIComponent(h.slice(3)));
    return ch ? { kind: "channel", channel: ch } : { kind: "none" };
  }
  if (h.startsWith("cast=")) {
    const id = decodeURIComponent(h.slice(5)).trim().replace(/^oc1:/, "");
    return /^[0-9a-f]{64}$|^m_[a-z0-9]{6,24}$/.test(id) ? { kind: "cast", id } : { kind: "none" };
  }
  return { kind: "none" };
}
