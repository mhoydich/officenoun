/* Reverse Magic Link ("mailto: Knock") · v1 · CC0 · zero outbound email cost.
   Instead of sending magic links that land in spam or break in iOS in-app browsers, the visitor
   taps a mailto: link and sends a blank email from their own Mail app. A Cloudflare Email Worker
   verifies aligned DKIM=pass and unlocks the open browser tab. */

import { b64uDecode, b64uEncode, timingSafeEqual } from "./town-auth.js";

export const KNOCK_COOKIE = "town_knock";
export const KNOCK_TTL_SECONDS = 10 * 60;
export const UNLOCKED_TTL_SECONDS = 3 * 60;

const WORDS = [
  "bench", "chair", "clock", "coffee", "desk", "door", "folio", "kettle",
  "lamp", "ledger", "memo", "paper", "pencil", "plant", "shelf", "stamp",
];
const CODE_RE = /\b([a-z]{4,8}-\d{4})\b/i;
const EMAIL_RE = /^[^\s@]{1,64}@([a-z0-9-]+(?:\.[a-z0-9-]+)+)$/i;
const enc = new TextEncoder();
const dec = new TextDecoder();

function uniformInt(max) {
  const limit = Math.floor(0x100000000 / max) * max;
  const buf = new Uint32Array(1);
  do {
    crypto.getRandomValues(buf);
  } while (buf[0] >= limit);
  return buf[0] % max;
}

export function generateKnockCode() {
  const word = WORDS[uniformInt(WORDS.length)];
  const num = String(uniformInt(10000)).padStart(4, "0");
  return `${word}-${num}`;
}

export function extractKnockCode(subject) {
  const m = CODE_RE.exec(String(subject || ""));
  return m ? m[1].toLowerCase() : "";
}

export function buildMailto(code, doorAddress = "door@officenoun.xyz") {
  const subject = `knock ${code}`;
  const body = "Hit send to open the door. No password needed.";
  return `mailto:${doorAddress}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

/* First-principles anti-spoofing: require DKIM=pass AND domain alignment with From address. */
export function verifyDkimAligned(authResultsHeader, rawFrom) {
  const email = String(rawFrom || "").trim().toLowerCase();
  const em = EMAIL_RE.exec(email);
  if (!em) return { ok: false, reason: "bad-from" };
  const fromDomain = em[1].toLowerCase();

  const header = String(authResultsHeader || "").toLowerCase();
  if (!header) return { ok: false, reason: "missing-auth-results" };

  /* Split Authentication-Results clauses and inspect every dkim=pass result for domain alignment. */
  const clauses = header.split(";");
  for (const clause of clauses) {
    if (!/\bdkim\s*=\s*pass\b/.test(clause)) continue;
    const dMatch = /\bheader\.d\s*=\s*@?([a-z0-9.-]+)/.exec(clause);
    if (!dMatch) continue;
    const dkimDomain = dMatch[1].replace(/^\.+|\.+$/g, "");
    if (dkimDomain === fromDomain || fromDomain.endsWith(`.${dkimDomain}`)) {
      return { ok: true, email, domain: dkimDomain };
    }
  }
  return { ok: false, reason: "dkim-unaligned" };
}

/* Seal/unseal the HttpOnly town_knock cookie (optional HMAC when TOWN_COOKIE_SECRET is set). */
async function hmac(secret, text) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64uEncode(new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(text))));
}

export async function sealKnockCookie(data, secret = "") {
  const body = b64uEncode(enc.encode(JSON.stringify(data)));
  if (!secret) return body;
  const mac = await hmac(secret, `town-knock:1:${body}`);
  return `${body}.${mac}`;
}

export async function unsealKnockCookie(raw, secret = "") {
  if (typeof raw !== "string" || !raw) return null;
  const parts = raw.split(".");
  if (secret) {
    if (parts.length !== 2) return null;
    const expected = await hmac(secret, `town-knock:1:${parts[0]}`);
    if (!timingSafeEqual(expected, parts[1])) return null;
  } else if (parts.length !== 1) {
    return null;
  }
  try {
    return JSON.parse(dec.decode(b64uDecode(parts[0])));
  } catch {
    return null;
  }
}

/* Drop-in Cloudflare Email Worker handler: email(message, env) -> handleIncomingKnockEmail(message, { kv: env.TOWN_KNOCK_KV }). */
export async function handleIncomingKnockEmail(message, { kv, nowSec = Math.floor(Date.now() / 1000) } = {}) {
  if (!kv) return { ok: false, reason: "kv-not-bound" };
  const from = typeof message?.from === "string" ? message.from : "";
  const headers = message?.headers;
  const getHeader = (name) => (typeof headers?.get === "function" ? headers.get(name) : headers?.[name] || headers?.[name.toLowerCase()] || "");

  const subject = getHeader("subject");
  const authResults = getHeader("authentication-results");
  const code = extractKnockCode(subject);
  if (!code) return { ok: false, reason: "no-code" };

  const dkim = verifyDkimAligned(authResults, from);
  if (!dkim.ok) return { ok: false, reason: dkim.reason };

  const key = `knock:${code}`;
  const raw = await kv.get(key);
  if (!raw) return { ok: false, reason: "unknown-code" };

  let record;
  try {
    record = JSON.parse(raw);
  } catch {
    return { ok: false, reason: "bad-record" };
  }
  if (record.status !== "pending" || typeof record.exp !== "number" || nowSec > record.exp) {
    return { ok: false, reason: "expired-or-used" };
  }

  await kv.put(
    key,
    JSON.stringify({
      status: "unlocked",
      email: dkim.email,
      domain: dkim.domain,
      unlockedAt: nowSec,
      exp: nowSec + UNLOCKED_TTL_SECONDS,
    }),
    { expirationTtl: UNLOCKED_TTL_SECONDS },
  );
  return { ok: true, code, email: dkim.email };
}
