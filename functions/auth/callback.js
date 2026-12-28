/* GET /auth/callback?code=...&state=...
   Completes the PKCE exchange with the Home Town, verifies the Ed25519 Passport JWT via JWKS,
   and sets a first-party HttpOnly cookie on this domain. Zero database. CC0. */
import {
  MAX_SESSION_SECONDS,
  SESSION_COOKIE,
  TX_COOKIE,
  allowedFromEnv,
  decodeTransaction,
  isClient,
  unavailable,
  discoverIssuer,
  formatCookie,
  jsonResponse,
  parseCookies,
  safeIssuer,
  safeReturnTo,
  timingSafeEqual,
  verifyWithJwksRefresh,
} from "../_lib/town-auth.js";

import { readJson } from "../_lib/read-limited.js";

function clearTx(secure) {
  return formatCookie(TX_COOKIE, "", { maxAge: 0, path: "/", httpOnly: true, secure, sameSite: "Lax" });
}

export async function onRequestGet({ request, env }, { fetcher = fetch, nowSec = Math.floor(Date.now() / 1000) } = {}) {
  const url = new URL(request.url);
  const allowed = allowedFromEnv(env);
  if (!isClient(url, env) || !allowed.length) return unavailable();
  const secure = true;
  const clearHeader = clearTx(secure);

  const errorParam = url.searchParams.get("error");
  if (errorParam) {
    return jsonResponse({ ok: false, reason: "denied" }, 400, { "set-cookie": clearHeader });
  }

  const code = url.searchParams.get("code") || "";
  const state = url.searchParams.get("state") || "";
  if (!code || code.length > 512 || !state || state.length > 256) {
    return jsonResponse({ ok: false, reason: "missing-code" }, 400, { "set-cookie": clearHeader });
  }

  const cookies = parseCookies(request.headers.get("cookie") || "");
  if (!cookies[TX_COOKIE]) {
    return jsonResponse({ ok: false, reason: "missing-transaction" }, 400, { "set-cookie": clearHeader });
  }

  const tx = decodeTransaction(cookies[TX_COOKIE], nowSec);
  const issuer = safeIssuer(tx?.issuer, allowed);
  if (!issuer || tx.origin !== url.origin || typeof tx.verifier !== "string" || !/^[\w-]{43}$/.test(tx.verifier)) {
    return jsonResponse({ ok: false, reason: "bad-transaction" }, 400, { "set-cookie": clearHeader });
  }
  // With one common callback, multiple trusted issuers must identify themselves (RFC 9207).
  const ids = url.searchParams.getAll("iss");
  if ((allowed.length > 1 || ids.length) && (ids.length !== 1 || ids[0] !== issuer)) {
    return jsonResponse({ ok: false, reason: "issuer-mismatch" }, 400, { "set-cookie": clearHeader });
  }
  if (url.searchParams.getAll("code").length !== 1 || url.searchParams.getAll("state").length !== 1) {
    return jsonResponse({ ok: false, reason: "ambiguous-callback" }, 400, { "set-cookie": clearHeader });
  }
  if (!timingSafeEqual(state, String(tx.state || ""))) {
    return jsonResponse({ ok: false, reason: "state-mismatch" }, 400, { "set-cookie": clearHeader });
  }

  /* Always re-discover token/JWKS endpoints from the verified issuer origin rather than trusting cookie URLs. */
  let meta;
  try { meta = await discoverIssuer(issuer, { fetcher }); } catch { /* fail closed */ }
  if (!meta?.tokenEndpoint) {
    return jsonResponse({ ok: false, reason: "bad-issuer-metadata" }, 502, { "set-cookie": clearHeader });
  }

  const siteOrigin = url.origin;
  const form = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    redirect_uri: `${siteOrigin}/auth/callback`,
    client_id: `${siteOrigin}/.well-known/town.json`,
    code_verifier: tx.verifier,
  });

  let tokenRes;
  try {
    tokenRes = await fetcher(meta.tokenEndpoint, {
      method: "POST",
      redirect: "manual",
      signal: AbortSignal.timeout(8000),
      headers: {
        "content-type": "application/x-www-form-urlencoded",
        accept: "application/json",
        "user-agent": "officenoun-town-auth/1",
      },
      body: form.toString(),
    });
  } catch {
    return jsonResponse({ ok: false, reason: "issuer-unreachable" }, 502, { "set-cookie": clearHeader });
  }
  if (!tokenRes.ok) {
    return jsonResponse({ ok: false, reason: "token-exchange-failed" }, 502, { "set-cookie": clearHeader });
  }

  let tokenBody;
  try {
    tokenBody = await readJson(tokenRes, 16 * 1024);
  } catch {
    return jsonResponse({ ok: false, reason: "bad-token-response" }, 502, { "set-cookie": clearHeader });
  }

  const jwt = tokenBody?.passport_token;
  if (typeof jwt !== "string" || jwt.length > 3800) {
    return jsonResponse({ ok: false, reason: "missing-passport-token" }, 502, { "set-cookie": clearHeader });
  }

  let passport;
  try {
    passport = await verifyWithJwksRefresh(jwt, meta.jwksUri, {
      expectedIssuer: issuer,
      expectedAudience: siteOrigin,
      expectedNonce: tx.nonce,
      fetcher,
      nowSec,
    });
  } catch (err) {
    return jsonResponse({ ok: false, reason: err?.message || "invalid-passport" }, 401, { "set-cookie": clearHeader });
  }

  const ttl = Math.min(MAX_SESSION_SECONDS, passport.exp - nowSec);
  const headers = new Headers({
    location: safeReturnTo(tx.returnTo, "/"),
    "cache-control": "private, no-store",
    "x-robots-tag": "noindex",
    "referrer-policy": "no-referrer",
  });
  headers.append("set-cookie", clearHeader);
  headers.append(
    "set-cookie",
    formatCookie(SESSION_COOKIE, jwt, { maxAge: ttl, path: "/", httpOnly: true, secure, sameSite: "Lax" }),
  );
  return new Response(null, { status: 302, headers });
}
