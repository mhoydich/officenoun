/* Experimental inbound email handoff. Only an authenticated delivery verifier can
   supply a mailbox, recipient and signed subject. Raw mail headers are untrusted. */
import { b64uDecode, b64uEncode, randomToken, timingSafeEqual } from "./town-auth.js";

export const KNOCK_COOKIE = "__Host-town_knock";
export const KNOCK_TTL_SECONDS = 10 * 60;
const codePattern = /^[a-zA-Z0-9_-]{32}$/;
const mailbox = /^[a-z0-9._+-]{1,64}@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i;
const enc = new TextEncoder(), dec = new TextDecoder();

export function knockConfigured(env) {
  const store = env?.TOWN_KNOCK_STORE;
  return typeof env?.TOWN_COOKIE_SECRET === "string" && env.TOWN_COOKIE_SECRET.trim().length >= 32 &&
    typeof env.TOWN_DOOR_EMAIL === "string" && mailbox.test(env.TOWN_DOOR_EMAIL) &&
    typeof env.TOWN_INBOUND_VERIFIER?.verify === "function" &&
    ["begin", "unlock", "status", "take"].every(method => typeof store?.[method] === "function");
}

export function generateKnockCode() { return randomToken(24); }
export function extractKnockCode(subject) {
  const code = typeof subject === "string" && subject.startsWith("knock ") ? subject.slice(6) : "";
  return codePattern.test(code) ? code : "";
}
export function buildMailto(code, address) {
  if (!mailbox.test(address) || !codePattern.test(code)) throw Error("bad-request");
  return "mailto:" + address + "?subject=" + encodeURIComponent("knock " + code) +
    "&body=" + encodeURIComponent("Send this only if you opened the request on your own device.");
}

async function mac(secret, body) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64uEncode(new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode("town-knock:2:" + body))));
}
export async function sealKnockCookie(data, secret) {
  if (typeof secret !== "string" || secret.trim().length < 32) throw Error("unconfigured");
  const body = b64uEncode(enc.encode(JSON.stringify(data)));
  return body + "." + await mac(secret, body);
}
export async function unsealKnockCookie(raw, secret) {
  if (typeof secret !== "string" || secret.trim().length < 32 || typeof raw !== "string" || raw.length > 512) return null;
  const parts = raw.split(".");
  if (parts.length !== 2 || !timingSafeEqual(await mac(secret, parts[0]), parts[1])) return null;
  try {
    const data = JSON.parse(dec.decode(b64uDecode(parts[0])));
    return typeof data?.code === "string" && codePattern.test(data.code) && Number.isSafeInteger(data.exp) ? data : null;
  } catch { return null; }
}

/* The trusted adapter checks an authenticated delivery, including protected
   subject, envelope recipient and provider-verified mailbox. The store must
   conditionally transition an unexpired pending record exactly once. */
export async function handleIncomingKnockEmail(delivery, env, nowSec = Math.floor(Date.now() / 1000)) {
  if (!knockConfigured(env)) return { ok: false, reason: "unconfigured" };
  const verified = await env.TOWN_INBOUND_VERIFIER.verify(delivery);
  if (verified?.to !== env.TOWN_DOOR_EMAIL || typeof verified.email !== "string" || !mailbox.test(verified.email)) {
    return { ok: false, reason: "unverified" };
  }
  const code = extractKnockCode(verified.subject);
  if (!code) return { ok: false, reason: "no-code" };
  const ok = await env.TOWN_KNOCK_STORE.unlock(code, verified.email, nowSec);
  return ok === true ? { ok: true } : { ok: false, reason: "expired-or-used" };
}
