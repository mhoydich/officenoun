/* Optional first-party Town sessions. The static visitor desk uses local badges.
   Only configured HTTPS clients can start or complete a provider flow. CC0. */
import {
  FEDCM_COOKIE, MAX_SESSION_SECONDS, SESSION_COOKIE, TX_COOKIE, TX_TTL_SECONDS,
  allowedFromEnv, b64uDecode, b64uEncode, decodeTransaction, discoverIssuer, formatCookie,
  isClient, jsonResponse, parseCookies, randomToken, safeIssuer, unavailable, verifyWithJwksRefresh,
} from "../_lib/town-auth.js";
import { readJson } from "../_lib/read-limited.js";

const clear = name => formatCookie(name, "", { maxAge: 0 });
const end = () => ({ "set-cookie": clear(FEDCM_COOKIE) });

function peekIssuer(jwt) {
  if (typeof jwt !== "string" || jwt.length > 3800) return "";
  try {
    const parts = jwt.split(".");
    if (parts.length !== 3) return "";
    return JSON.parse(new TextDecoder().decode(b64uDecode(parts[1])))?.iss;
  } catch { return ""; }
}

async function verify(jwt, issuer, origin, fetcher, nowSec, nonce) {
  if (!issuer) throw Error("unsupported-issuer");
  const meta = await discoverIssuer(issuer, { fetcher });
  return verifyWithJwksRefresh(jwt, meta.jwksUri, {
    expectedIssuer: issuer, expectedAudience: origin, expectedNonce: nonce, fetcher, nowSec,
  });
}

export async function onRequestGet({ request, env }, { fetcher = fetch, nowSec = Math.floor(Date.now() / 1000) } = {}) {
  const url = new URL(request.url);
  const allowed = allowedFromEnv(env);
  if (!isClient(url, env) || !allowed.length) return unavailable();
  const jwt = parseCookies(request.headers.get("cookie"))[SESSION_COOKIE];
  if (!jwt) return jsonResponse({ ok: false, reason: "unauthorized" }, 401);
  try {
    const issuer = safeIssuer(peekIssuer(jwt), allowed);
    const passport = await verify(jwt, issuer, url.origin, fetcher, nowSec);
    return jsonResponse({ ok: true, passport });
  } catch {
    return jsonResponse({ ok: false, reason: "unauthorized" }, 401, { "set-cookie": clear(SESSION_COOKIE) });
  }
}

export async function onRequestPost({ request, env }, { fetcher = fetch, nowSec = Math.floor(Date.now() / 1000) } = {}) {
  const url = new URL(request.url);
  if (request.headers.get("origin") !== url.origin) return jsonResponse({ ok: false, reason: "cross-origin-refused" }, 403);
  if (!isClient(url, env)) return unavailable();
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json")
    return jsonResponse({ ok: false, reason: "json-required" }, 415);
  let body;
  try { body = await readJson(request, 8192); }
  catch { return jsonResponse({ ok: false, reason: "bad-json" }, 400); }

  if (body?.action === "logout") {
    const response = jsonResponse({ ok: true, signedOut: true });
    for (const name of [SESSION_COOKIE, TX_COOKIE, FEDCM_COOKIE]) response.headers.append("set-cookie", clear(name));
    return response;
  }
  const allowed = allowedFromEnv(env);
  if (!allowed.length) return unavailable();
  const issuer = safeIssuer(body?.issuer, allowed);
  if (!issuer) return jsonResponse({ ok: false, reason: "unsupported-issuer" }, 400);
  if (body.action === "fedcm_begin") {
    let meta;
    try { meta = await discoverIssuer(issuer, { fetcher }); } catch { /* no provider to offer */ }
    if (!meta?.fedcmConfig) return jsonResponse({ ok: false, reason: "fedcm-unavailable" }, 502);
    const nonce = randomToken(24);
    const tx = { issuer, origin: url.origin, nonce, exp: nowSec + TX_TTL_SECONDS };
    const value = b64uEncode(new TextEncoder().encode(JSON.stringify(tx)));
    return jsonResponse({ ok: true, nonce, configURL: meta.fedcmConfig }, 200, {
      "set-cookie": formatCookie(FEDCM_COOKIE, value, { maxAge: TX_TTL_SECONDS, sameSite: "Strict" }),
    });
  }
  if (body.action !== "fedcm") return jsonResponse({ ok: false, reason: "unknown-action" }, 400);
  const cookies = parseCookies(request.headers.get("cookie"));
  const tx = decodeTransaction(cookies[FEDCM_COOKIE], nowSec);
  if (!tx || tx.issuer !== issuer || tx.origin !== url.origin)
    return jsonResponse({ ok: false, reason: "missing-transaction" }, 400, end());
  const token = body.token;
  if (!token || typeof token !== "string" || token.length > 3800)
    return jsonResponse({ ok: false, reason: "bad-token" }, 400, end());
  try {
    const passport = await verify(token, issuer, url.origin, fetcher, nowSec, tx.nonce);
    const maxAge = Math.min(MAX_SESSION_SECONDS, passport.exp - nowSec);
    const response = jsonResponse({ ok: true, passport }, 200, end());
    response.headers.append("set-cookie", formatCookie(SESSION_COOKIE, token, { maxAge }));
    return response;
  } catch {
    return jsonResponse({ ok: false, reason: "invalid-passport" }, 401, end());
  }
}
