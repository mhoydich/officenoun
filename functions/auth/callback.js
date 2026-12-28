/* GET /auth/callback?code=...&state=...
   Completes the PKCE exchange with the Home Town, verifies the Ed25519 Passport JWT via JWKS,
   and sets a first-party HttpOnly cookie on this domain. Zero database. CC0. */
import {
  MAX_SESSION_SECONDS,
  SESSION_COOKIE,
  TX_COOKIE,
  allowedFromEnv,
  b64uDecode,
  discoverIssuer,
  formatCookie,
  jsonResponse,
  parseCookies,
  safeIssuer,
  safeReturnTo,
  timingSafeEqual,
  verifyWithJwksRefresh,
} from "../_lib/town-auth.js";

const dec = new TextDecoder();

function clearTx(secure) {
  return formatCookie(TX_COOKIE, "", { maxAge: 0, path: "/auth", httpOnly: true, secure, sameSite: "Lax" });
}

export async function onRequestGet({ request, env }, { fetcher = fetch, nowSec = Math.floor(Date.now() / 1000) } = {}) {
  const url = new URL(request.url);
  const secure = url.protocol === "https:";
  const clearHeader = clearTx(secure);

  const errorParam = url.searchParams.get("error");
  if (errorParam) {
    return jsonResponse({ ok: false, reason: "denied", detail: errorParam.slice(0, 64) }, 400, { "set-cookie": clearHeader });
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

  let tx;
  try {
    tx = JSON.parse(dec.decode(b64uDecode(cookies[TX_COOKIE])));
  } catch {
    return jsonResponse({ ok: false, reason: "bad-transaction" }, 400, { "set-cookie": clearHeader });
  }

  const issuer = safeIssuer(tx?.issuer, allowedFromEnv(env));
  if (!issuer || !tx?.verifier || typeof tx.nonce !== "string" || !tx.nonce) {
    return jsonResponse({ ok: false, reason: "bad-transaction" }, 400, { "set-cookie": clearHeader });
  }
  if (typeof tx.exp !== "number" || nowSec > tx.exp) {
    return jsonResponse({ ok: false, reason: "transaction-expired" }, 400, { "set-cookie": clearHeader });
  }
  if (!timingSafeEqual(state, String(tx.state || ""))) {
    return jsonResponse({ ok: false, reason: "state-mismatch" }, 400, { "set-cookie": clearHeader });
  }

  /* Always re-discover token/JWKS endpoints from the verified issuer origin rather than trusting cookie URLs. */
  const meta = await discoverIssuer(issuer, { fetcher });
  const tokenUrl = new URL(meta.tokenEndpoint);
  const jwksUrl = new URL(meta.jwksUri);
  if (tokenUrl.origin !== issuer || jwksUrl.origin !== issuer) {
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
    tokenRes = await fetcher(tokenUrl.href, {
      method: "POST",
      redirect: "error",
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
    tokenBody = await tokenRes.json();
  } catch {
    return jsonResponse({ ok: false, reason: "bad-token-response" }, 502, { "set-cookie": clearHeader });
  }

  const jwt = tokenBody?.passport_token || tokenBody?.id_token || tokenBody?.access_token;
  if (typeof jwt !== "string" || jwt.length > 4096) {
    return jsonResponse({ ok: false, reason: "missing-passport-token" }, 502, { "set-cookie": clearHeader });
  }

  let passport;
  try {
    passport = await verifyWithJwksRefresh(jwt, jwksUrl.href, {
      expectedIssuer: issuer,
      expectedAudience: siteOrigin,
      expectedNonce: tx.nonce,
      fetcher,
      nowSec,
    });
  } catch (err) {
    return jsonResponse({ ok: false, reason: err?.message || "invalid-passport" }, 401, { "set-cookie": clearHeader });
  }

  const ttl = Math.max(60, Math.min(MAX_SESSION_SECONDS, (passport.exp ?? nowSec + 3600) - nowSec));
  const headers = new Headers({
    location: safeReturnTo(tx.returnTo, "/"),
    "cache-control": "private, no-store",
    "x-robots-tag": "noindex",
  });
  headers.append("set-cookie", clearHeader);
  headers.append(
    "set-cookie",
    formatCookie(SESSION_COOKIE, jwt, { maxAge: ttl, path: "/", httpOnly: true, secure, sameSite: "Lax" }),
  );
  return new Response(null, { status: 302, headers });
}
