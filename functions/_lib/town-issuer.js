/* Reference Home Town Issuer & Federated Presence Verifier · v1 · CC0 · zero dependencies.
   Drop into any Cloudflare Worker / Pages Function (pointcast.xyz, officenoun.xyz, or a peer town)
   to issue federated Ed25519 Passports (URL Client IDs + PKCE + Email 6-digit code/magic link + FedCM)
   and verify in-band WebSocket presence handshakes (did:key badge OR federated Passport JWT). */

import {
  DEFAULT_ALLOWED_ISSUERS,
  b64uDecode,
  b64uEncode,
  discoverIssuer,
  pkceChallenge,
  randomToken,
  safeIssuer,
  sanitizePassport,
  signPassportJwt,
  timingSafeEqual,
  verifyWithJwksRefresh,
} from "./town-auth.js";

const enc = new TextEncoder();
const dec = new TextDecoder();
const LETTERS = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const ED_PREFIX = [0xed, 0x01];
const PKCE_VERIFIER_RE = /^[A-Za-z0-9._~-]{43,128}$/;
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,253}\.[^\s@]{2,63}$/;

/* ---- did:key decoding (wire-compatible with live-lib/open/badge.js) ---- */
function un58(s) {
  let n = 0n;
  for (const c of s) {
    const i = LETTERS.indexOf(c);
    if (i < 0) return [];
    n = n * 58n + BigInt(i);
  }
  const out = [];
  for (; n; n >>= 8n) out.unshift(Number(n & 255n));
  return out;
}

export function keyOfDid(did) {
  const hit = /^did:key:z(6Mk[1-9A-HJ-NP-Za-km-z]{44})$/.exec(did || "");
  if (!hit) return null;
  const all = un58(hit[1]);
  return all.length === 34 && all[0] === ED_PREFIX[0] && all[1] === ED_PREFIX[1] ? Uint8Array.from(all.slice(2)) : null;
}

/* ---- 1. OAuth 2.0 URL Client ID verification (zero manual app registration) ---- */
export async function verifyClientMetadata(clientId, redirectUri, { fetcher = fetch, trustedOrigins = DEFAULT_ALLOWED_ISSUERS } = {}) {
  let cUrl, rUrl;
  try {
    cUrl = new URL(String(clientId || "").trim());
    rUrl = new URL(String(redirectUri || "").trim());
  } catch {
    throw new Error("bad-client-url");
  }
  const clientOrigin = safeIssuer(cUrl.origin, ["*"]);
  if (!clientOrigin || cUrl.pathname !== "/.well-known/town.json" || cUrl.search || cUrl.hash) {
    throw new Error("bad-client-id");
  }
  if (rUrl.origin !== clientOrigin || rUrl.protocol !== "https:") {
    throw new Error("redirect-origin-mismatch");
  }

  const res = await fetcher(cUrl.href, {
    signal: AbortSignal.timeout(6000),
    headers: { accept: "application/json", "user-agent": "pointcast-town-issuer/1" },
  });
  if (!res.ok) throw new Error("client-metadata-unreachable");
  const doc = await res.json();
  if (!doc || doc.schema !== "pointcast.town/v1") throw new Error("bad-client-schema");
  const allowedRedirects = Array.isArray(doc.redirect_uris) ? doc.redirect_uris : [];
  if (!allowedRedirects.includes(rUrl.href)) throw new Error("redirect-not-allowed");

  const trustedSet = new Set((trustedOrigins || []).map((x) => String(x).trim().replace(/\/+$/, "").toLowerCase()));
  return {
    clientId: cUrl.href,
    site: clientOrigin,
    name: typeof doc.name === "string" ? doc.name.replace(/[\u0000-\u001f\u007f]+/g, " ").trim().slice(0, 64) : cUrl.hostname,
    redirectUri: rUrl.href,
    trusted: trustedSet.has(clientOrigin),
  };
}

/* ---- 2. RFC 7636 PKCE S256 verification ---- */
export async function verifyPkce(verifier, challenge) {
  if (typeof verifier !== "string" || !PKCE_VERIFIER_RE.test(verifier)) return false;
  if (typeof challenge !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(challenge)) return false;
  const computed = await pkceChallenge(verifier);
  return timingSafeEqual(computed, challenge);
}

/* ---- 3. Stateless Email Magic Link + 6-digit OTP (fixes iOS in-app browser link drops) ---- */
function randomSixDigits() {
  const limit = Math.floor(0x100000000 / 1_000_000) * 1_000_000;
  const buf = new Uint32Array(1);
  do {
    crypto.getRandomValues(buf);
  } while (buf[0] >= limit);
  return String(buf[0] % 1_000_000).padStart(6, "0");
}

async function hmacKey(secret) {
  if (typeof secret !== "string" || secret.length < 16) throw new Error("weak-secret");
  return crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

async function hmacSign(secret, text) {
  const key = await hmacKey(secret);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(text));
  return b64uEncode(new Uint8Array(sig));
}

export async function createEmailChallenge(rawEmail, secret, { ttlSeconds = 600, nowSec = Math.floor(Date.now() / 1000) } = {}) {
  const email = String(rawEmail || "").trim().toLowerCase();
  if (!EMAIL_RE.test(email)) throw new Error("bad-email");
  const code = randomSixDigits();
  const magic = randomToken(24);
  const exp = nowSec + Math.max(60, Math.min(900, ttlSeconds));
  const payload = b64uEncode(enc.encode(JSON.stringify({ email, exp })));
  const codeMac = await hmacSign(secret, `email-code:1:${payload}:${code}`);
  const magicMac = await hmacSign(secret, `email-magic:1:${payload}:${magic}`);
  return {
    email,
    code,
    magic,
    exp,
    /* Store this sealed string in an HttpOnly cookie; nothing is stored in a database. */
    sealed: `${payload}.${codeMac}.${magicMac}`,
  };
}

export async function verifyEmailChallenge(rawEmail, { code, magic }, sealed, secret, { nowSec = Math.floor(Date.now() / 1000) } = {}) {
  if (typeof sealed !== "string") return { ok: false, reason: "bad-challenge" };
  const parts = sealed.split(".");
  if (parts.length !== 3) return { ok: false, reason: "bad-challenge" };
  const [payload, codeMac, magicMac] = parts;
  let parsed;
  try {
    parsed = JSON.parse(dec.decode(b64uDecode(payload)));
  } catch {
    return { ok: false, reason: "bad-challenge" };
  }
  const email = String(rawEmail || "").trim().toLowerCase();
  if (!parsed?.email || parsed.email !== email) return { ok: false, reason: "email-mismatch" };
  if (typeof parsed.exp !== "number" || nowSec > parsed.exp) return { ok: false, reason: "expired" };

  if (typeof code === "string" && /^\d{6}$/.test(code.replace(/\s+/g, ""))) {
    const clean = code.replace(/\s+/g, "");
    const expected = await hmacSign(secret, `email-code:1:${payload}:${clean}`);
    return timingSafeEqual(expected, codeMac) ? { ok: true, email, via: "code" } : { ok: false, reason: "wrong-code" };
  }
  if (typeof magic === "string" && magic.length >= 16) {
    const expected = await hmacSign(secret, `email-magic:1:${payload}:${magic}`);
    return timingSafeEqual(expected, magicMac) ? { ok: true, email, via: "magic" } : { ok: false, reason: "wrong-magic" };
  }
  return { ok: false, reason: "missing-code" };
}

/* ---- 4. Ed25519 JWKS export & Passport JWT minting ---- */
export async function exportPublicJwks(publicKey, kid = "town-ed25519-1") {
  const jwk = await crypto.subtle.exportKey("jwk", publicKey);
  if (jwk.kty !== "OKP" || jwk.crv !== "Ed25519" || !jwk.x) throw new Error("bad-public-key");
  return {
    keys: [{ kty: "OKP", crv: "Ed25519", use: "sig", alg: "EdDSA", kid, x: jwk.x }],
  };
}

export async function mintPassport(subject, { issuer, audience, privateKey, kid = "town-ed25519-1", nonce, ttlSeconds = 3600, nowSec = Math.floor(Date.now() / 1000) }) {
  const safeIss = safeIssuer(issuer, ["*"]);
  if (!safeIss) throw new Error("bad-issuer");
  const safeAud = safeIssuer(audience, ["*"]);
  if (!safeAud) throw new Error("bad-audience");
  const clean = sanitizePassport({ ...subject, iss: safeIss, iat: nowSec, exp: nowSec + Math.max(60, Math.min(7 * 86400, ttlSeconds)) });
  if (!clean) throw new Error("bad-subject");
  const claims = { ...clean, aud: safeAud };
  if (typeof nonce === "string" && nonce) claims.nonce = nonce;
  return signPassportJwt(claims, privateKey, { kid });
}

/* ---- 5. FedCM manifest builder (/fedcm.json) ---- */
export function fedcmConfig(issuerOrigin, { name = "PointCast", iconUrl = "" } = {}) {
  const origin = safeIssuer(issuerOrigin, ["*"]);
  if (!origin) throw new Error("bad-issuer");
  return {
    accounts_endpoint: `${origin}/api/fedcm/accounts`,
    client_metadata_endpoint: `${origin}/api/fedcm/client-metadata`,
    id_assertion_endpoint: `${origin}/api/fedcm/id-assertion`,
    login_url: `${origin}/auth`,
    branding: {
      name,
      ...(iconUrl ? { icons: [{ url: iconUrl, size: 32 }] } : {}),
    },
  };
}

/* ---- 6. Federated WebSocket presence verifier (Durable Object ready) ---- */
export async function verifyPresenceHandshake(frame, { site, room, nonce, allowedIssuers = DEFAULT_ALLOWED_ISSUERS, fetcher = fetch, nowSec = Math.floor(Date.now() / 1000) } = {}) {
  if (!frame || typeof frame !== "object" || !site || !room || !nonce) return null;

  /* Path A: keyless did:key badge signature over "town presence 1\n<site>\n<room>\n<nonce>" */
  if (frame.type === "badge") {
    const rawPub = keyOfDid(frame.did);
    if (!rawPub || typeof frame.sig !== "string") return null;
    try {
      const sig = b64uDecode(frame.sig);
      if (sig.length !== 64) return null;
      const key = await crypto.subtle.importKey("raw", rawPub, { name: "Ed25519" }, false, ["verify"]);
      const payload = enc.encode(["town presence 1", String(site), String(room), String(nonce)].join("\n"));
      const ok = await crypto.subtle.verify("Ed25519", key, sig, payload);
      if (!ok) return null;
      const name = typeof frame.name === "string" ? frame.name.replace(/[\u0000-\u001f\u007f]+/g, " ").trim().slice(0, 32) : "";
      return { verified: true, level: "L1", kind: "human", sub: frame.did, name: name || null, handle: null, nounId: null, proofs: [] };
    } catch {
      return null;
    }
  }

  /* Path B: federated Passport JWT verified against issuer JWKS */
  if (frame.type === "auth" && typeof frame.token === "string") {
    try {
      const parts = frame.token.split(".");
      if (parts.length !== 3) return null;
      const payload = JSON.parse(dec.decode(b64uDecode(parts[1])));
      const issuer = safeIssuer(payload?.iss, allowedIssuers);
      if (!issuer) return null;
      const meta = await discoverIssuer(issuer, { fetcher });
      const passport = await verifyWithJwksRefresh(frame.token, meta.jwksUri, {
        expectedIssuer: issuer,
        expectedAudience: `https://${site}`,
        fetcher,
        nowSec,
      });
      return {
        verified: true,
        level: passport.level,
        kind: passport.kind,
        sub: passport.sub,
        name: passport.name,
        handle: passport.handle,
        nounId: passport.nounId,
        proofs: passport.proofs,
      };
    } catch {
      return null;
    }
  }

  return null;
}
