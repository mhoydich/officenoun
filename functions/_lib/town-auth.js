/* Stateless federated Town Passport helpers for Cloudflare Pages Functions & Node. CC0.
   No database, no third-party cookies, no dependencies. Ed25519 (EdDSA) verification via WebCrypto. */

import { readJson } from "./read-limited.js";

export const TX_COOKIE = "__Host-town_tx";
export const SESSION_COOKIE = "__Host-town_passport";
export const FEDCM_COOKIE = "__Host-town_fedcm";
export const MAX_SESSION_SECONDS = 7 * 24 * 60 * 60;
export const TX_TTL_SECONDS = 10 * 60;
export const CLOCK_SKEW_SECONDS = 60;

// A site listed in an example or a directory has no authority by default.
export const DEFAULT_ALLOWED_ISSUERS = Object.freeze([]);

const enc = new TextEncoder();
const dec = new TextDecoder();
// Cache only public signing keys, never visitor or request data.
const jwksCache = new Map();
const JWKS_TTL_MS = 5 * 60 * 1000;

export function b64uEncode(bytes) {
  let s = "";
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function b64uDecode(str) {
  if (typeof str !== "string" || !/^[A-Za-z0-9_-]+$/.test(str)) throw new Error("bad-b64u");
  const pad = str.length % 4 === 0 ? "" : "=".repeat(4 - (str.length % 4));
  const bin = atob(str.replace(/-/g, "+").replace(/_/g, "/") + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export function randomToken(bytes = 32) {
  return b64uEncode(crypto.getRandomValues(new Uint8Array(bytes)));
}

export async function pkceChallenge(verifier) {
  const digest = await crypto.subtle.digest("SHA-256", enc.encode(verifier));
  return b64uEncode(new Uint8Array(digest));
}

export function timingSafeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string") return false;
  const ab = enc.encode(a);
  const bb = enc.encode(b);
  if (ab.length !== bb.length) return false;
  let diff = 0;
  for (let i = 0; i < ab.length; i++) diff |= ab[i] ^ bb[i];
  return diff === 0;
}

/* Safe HTTPS issuer origin: blocks IP literals, localhost, credentials, and non-https schemes. */
export function townOrigin(raw) {
  if (typeof raw !== "string" || !raw.trim()) return "";
  let u;
  try {
    u = new URL(raw.trim());
  } catch {
    return "";
  }
  if (u.protocol !== "https:" || u.username || u.password || u.port || u.pathname !== "/" || u.search || u.hash) return "";
  const host = u.hostname.toLowerCase();
  if (
    !host ||
    !host.includes(".") ||
    host === "localhost" ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    /^\d{1,3}(\.\d{1,3}){3}$/.test(host) ||
    host.includes(":")
  ) {
    return "";
  }
  return u.origin;
}

export function safeIssuer(raw, allowedIssuers = DEFAULT_ALLOWED_ISSUERS) {
  const origin = townOrigin(raw);
  if (!origin || !Array.isArray(allowedIssuers)) return "";
  return allowedIssuers.some(entry => townOrigin(entry) === origin) ? origin : "";
}

export function allowedFromEnv(env) {
  const raw = env && typeof env.TOWN_ALLOWED_ISSUERS === "string" ? env.TOWN_ALLOWED_ISSUERS.trim() : "";
  // Discovery examples are never authorization to accept a login on this host.
  return [...new Set(raw.split(",").map(townOrigin).filter(Boolean))];
}

// Pages branches can share bindings. Only the registered HTTPS host may start a session.
export function isClient(url, env) {
  return url.protocol === "https:" && townOrigin(env?.TOWN_CLIENT_ORIGIN) === url.origin;
}

export function unavailable() {
  return jsonResponse({ ok: false, reason: "not-configured" }, 503);
}

export function decodeTransaction(value, nowSec) {
  if (typeof value !== "string" || value.length > 3800) return null;
  try {
    const tx = JSON.parse(dec.decode(b64uDecode(value)));
    if (!Number.isSafeInteger(tx?.exp) || tx.exp <= nowSec || tx.exp > nowSec + TX_TTL_SECONDS) return null;
    if (typeof tx.nonce !== "string" || !/^[\w-]{22,64}$/.test(tx.nonce)) return null;
    return tx;
  } catch { return null; }
}

export function safeReturnTo(raw, fallback = "/") {
  if (typeof raw !== "string" || !raw.startsWith("/") || raw.startsWith("//") || raw.includes("\\")) return fallback;
  try {
    const u = new URL(raw, "https://town.invalid");
    if (u.origin !== "https://town.invalid" || u.pathname.startsWith("//")) return fallback;
    return `${u.pathname}${u.search}${u.hash}`;
  } catch {
    return fallback;
  }
}

export function parseCookies(header) {
  const out = Object.create(null);
  if (typeof header !== "string" || !header) return out;
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx <= 0) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = Object.hasOwn(out, k) ? "" : v;
  }
  return out;
}

export function formatCookie(name, value, { maxAge, path = "/", httpOnly = true, secure = true, sameSite = "Lax" } = {}) {
  const parts = [`${name}=${value}`, `Path=${path}`, `SameSite=${sameSite}`];
  if (typeof maxAge === "number") parts.push(`Max-Age=${Math.max(0, Math.floor(maxAge))}`);
  if (httpOnly) parts.push("HttpOnly");
  if (secure) parts.push("Secure");
  return parts.join("; ");
}

function safeHttpsEndpoint(raw, expectedOrigin) {
  if (typeof raw !== "string" || !raw.trim()) return "";
  try {
    const u = new URL(raw.trim());
    if (u.protocol !== "https:" || u.origin !== expectedOrigin || u.username || u.password || u.hash) return "";
    return u.href;
  } catch {
    return "";
  }
}

/* Only use endpoints advertised by the trusted issuer. Never guess paths on a failed discovery. */
export async function discoverIssuer(issuerOrigin, { fetcher = fetch } = {}) {
  if (!issuerOrigin || townOrigin(issuerOrigin) !== issuerOrigin) throw Error("bad-issuer");
  const r = await fetcher(issuerOrigin + "/.well-known/town.json", {
    signal: AbortSignal.timeout(6000), redirect: "manual",
    headers: { accept: "application/json", "user-agent": "officenoun-town-auth/1" },
  });
  if (!r.ok) throw Error("issuer-unavailable");
  const doc = await readJson(r);
  if (doc?.schema !== "pointcast.town/v1" || doc.site !== issuerOrigin || !doc.issuer) throw Error("bad-issuer-metadata");
  const iss = doc.issuer;
  const jwksUri = safeHttpsEndpoint(iss.jwks_uri, issuerOrigin);
  if (!jwksUri) throw Error("bad-issuer-metadata");
  return {
    issuer: issuerOrigin, jwksUri,
    authorizationEndpoint: safeHttpsEndpoint(iss.authorization_endpoint, issuerOrigin),
    tokenEndpoint: safeHttpsEndpoint(iss.token_endpoint, issuerOrigin),
    fedcmConfig: safeHttpsEndpoint(iss.fedcm_config, issuerOrigin),
  };
}

export async function fetchJwks(jwksUri, { fetcher = fetch, now = Date.now(), forceRefresh = false } = {}) {
  const cached = jwksCache.get(jwksUri);
  if (!forceRefresh && cached && cached.expiresAt > now) return cached.jwks;
  const r = await fetcher(jwksUri, {
    signal: AbortSignal.timeout(6000), redirect: "manual",
    headers: { accept: "application/json", "user-agent": "officenoun-town-auth/1" },
  });
  if (!r.ok) throw new Error("jwks-unavailable");
  const jwks = await readJson(r);
  if (!Array.isArray(jwks?.keys) || !jwks.keys.length || jwks.keys.length > 32 || jwks.keys.some(k => k?.d !== undefined)) throw new Error("bad-jwks");
  if (jwksCache.size >= 32 && !cached) jwksCache.delete(jwksCache.keys().next().value);
  jwksCache.set(jwksUri, { jwks, expiresAt: now + JWKS_TTL_MS });
  return jwks;
}

export function clearJwksCache() {
  jwksCache.clear();
}

export function sanitizePassport(claims) {
  if (!claims || typeof claims !== "object") return null;
  const sub = claims.sub;
  if (typeof sub !== "string" || sub.length > 160 || sub.trim() !== sub || /[\u0000-\u001f\u007f]/.test(sub)) return null;
  const iss = typeof claims.iss === "string" ? claims.iss.trim().replace(/\/+$/, "") : "";
  if (!sub || !iss) return null;
  const cleanStr = (v, max) => (typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]+/g, " ").trim().slice(0, max) : "");
  const kind = claims.kind === "agent" ? "agent" : "human";
  const level = ["L0", "L1", "L2", "L3"].includes(claims.level) ? claims.level : "L2";
  const nounId = Number.isInteger(claims.nounId) && claims.nounId >= 0 && claims.nounId <= 10_000_000 ? claims.nounId : null;
  const proofs = Array.isArray(claims.proofs)
    ? claims.proofs.filter((p) => typeof p === "string" && /^[a-z0-9_-]{1,20}:[^\s]{1,120}$/i.test(p)).slice(0, 12)
    : [];
  return {
    iss,
    sub,
    handle: cleanStr(claims.handle, 120) || null,
    name: cleanStr(claims.name, 48) || null,
    nounId,
    kind,
    level,
    proofs,
    iat: Number.isFinite(claims.iat) ? Math.floor(claims.iat) : null,
    exp: Number.isFinite(claims.exp) ? Math.floor(claims.exp) : null,
  };
}

/* Verify an Ed25519 (EdDSA) JWT against a JWKS document. */
export async function verifyPassportJwt(token, jwks, { expectedIssuer, expectedAudience, expectedNonce, nowSec = Math.floor(Date.now() / 1000) } = {}) {
  if (typeof token !== "string" || token.length > 3800) throw new Error("bad-token");
  const parts = token.split(".");
  if (parts.length !== 3) throw new Error("bad-token");
  const [hPart, pPart, sPart] = parts;
  let header, payload, sig;
  try {
    header = JSON.parse(dec.decode(b64uDecode(hPart)));
    payload = JSON.parse(dec.decode(b64uDecode(pPart)));
    sig = b64uDecode(sPart);
  } catch {
    throw new Error("bad-token");
  }
  if (!header || header.alg !== "EdDSA" || header.crit !== undefined || header.b64 !== undefined || sig.length !== 64) throw new Error("unsupported-alg");
  if (!payload || typeof payload !== "object") throw new Error("bad-payload");

  if (expectedIssuer && payload.iss !== expectedIssuer) throw new Error("issuer-mismatch");
  if (expectedAudience) {
    const aud = payload.aud;
    const okAud = Array.isArray(aud) ? aud.includes(expectedAudience) : aud === expectedAudience;
    if (!okAud) throw new Error("audience-mismatch");
  }
  if (expectedNonce && (typeof payload.nonce !== "string" || !timingSafeEqual(payload.nonce, expectedNonce))) {
    throw new Error("nonce-mismatch");
  }
  if (typeof payload.exp !== "number" || !Number.isFinite(payload.exp)) throw new Error("missing-exp");
  if (nowSec >= payload.exp) throw new Error("token-expired");
  if (!Number.isSafeInteger(payload.iat) || payload.iat > nowSec + CLOCK_SKEW_SECONDS || payload.exp <= payload.iat ||
      payload.exp - payload.iat > MAX_SESSION_SECONDS) throw new Error("bad-token-lifetime");
  if (typeof payload.nbf === "number" && nowSec + CLOCK_SKEW_SECONDS < payload.nbf) throw new Error("token-not-yet-valid");

  const keys = Array.isArray(jwks?.keys) ? jwks.keys : [];
  const candidates = keys.filter((k) => {
    if (!k || k.kty !== "OKP" || k.crv !== "Ed25519" || typeof k.x !== "string") return false;
    if (k.use && k.use !== "sig") return false;
    if (k.alg && k.alg !== "EdDSA") return false;
    if (k.key_ops && (!Array.isArray(k.key_ops) || !k.key_ops.includes("verify"))) return false;
    if (header.kid !== undefined && (typeof header.kid !== "string" || !header.kid || k.kid !== header.kid)) return false;
    return true;
  });
  if (!candidates.length) throw new Error("no-matching-key");

  const signingInput = enc.encode(`${hPart}.${pPart}`);
  let verified = false;
  for (const jwk of candidates) {
    try {
      const rawPub = b64uDecode(jwk.x);
      if (rawPub.length !== 32) continue;
      const key = await crypto.subtle.importKey("raw", rawPub, { name: "Ed25519" }, false, ["verify"]);
      if (await crypto.subtle.verify("Ed25519", key, sig, signingInput)) {
        verified = true;
        break;
      }
    } catch {
      /* try next candidate */
    }
  }
  if (!verified) throw new Error("bad-signature");

  const passport = sanitizePassport(payload);
  if (!passport) throw new Error("bad-claims");
  return passport;
}

/* Helper for signing Ed25519 Passport JWTs (used by Home Towns and unit tests). */
export async function signPassportJwt(claims, privateKey, { kid } = {}) {
  const header = kid ? { alg: "EdDSA", typ: "JWT", kid } : { alg: "EdDSA", typ: "JWT" };
  const hPart = b64uEncode(enc.encode(JSON.stringify(header)));
  const pPart = b64uEncode(enc.encode(JSON.stringify(claims)));
  const sig = new Uint8Array(await crypto.subtle.sign("Ed25519", privateKey, enc.encode(`${hPart}.${pPart}`)));
  return `${hPart}.${pPart}.${b64uEncode(sig)}`;
}

/* Verify against cached JWKS first; if key rotation caused a miss/signature error, force-refresh JWKS once. */
export async function verifyWithJwksRefresh(token, jwksUri, { expectedIssuer, expectedAudience, expectedNonce, fetcher = fetch, nowSec = Math.floor(Date.now() / 1000) } = {}) {
  const nowMs = nowSec * 1000;
  const cachedWasPresent = jwksCache.has(jwksUri);
  const jwks = await fetchJwks(jwksUri, { fetcher, now: nowMs, forceRefresh: false });
  try {
    return await verifyPassportJwt(token, jwks, { expectedIssuer, expectedAudience, expectedNonce, nowSec });
  } catch (err) {
    if (cachedWasPresent && (err?.message === "no-matching-key" || err?.message === "bad-signature")) {
      const fresh = await fetchJwks(jwksUri, { fetcher, now: nowMs, forceRefresh: true });
      return verifyPassportJwt(token, fresh, { expectedIssuer, expectedAudience, expectedNonce, nowSec });
    }
    throw err;
  }
}

export function jsonResponse(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body) + "\n", {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "private, no-store",
      vary: "Cookie",
      "x-content-type-options": "nosniff",
      "x-frame-options": "DENY",
      "referrer-policy": "no-referrer",
      "x-robots-tag": "noindex",
      ...extraHeaders,
    },
  });
}
