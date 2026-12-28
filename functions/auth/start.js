/* GET /auth/start?issuer=https://pointcast.xyz&returnTo=/open/
   Starts an OAuth 2.0 + PKCE sign-in with any allowed Home Town using this site's /.well-known/town.json as client_id. CC0. */
import {
  TX_COOKIE,
  TX_TTL_SECONDS,
  allowedFromEnv,
  b64uEncode,
  discoverIssuer,
  formatCookie,
  jsonResponse,
  isClient,
  unavailable,
  pkceChallenge,
  randomToken,
  safeIssuer,
  safeReturnTo,
} from "../_lib/town-auth.js";

const enc = new TextEncoder();

export async function onRequestGet({ request, env }, { fetcher = fetch } = {}) {
  const url = new URL(request.url);
  const allowed = allowedFromEnv(env);
  if (!isClient(url, env) || !allowed.length) return unavailable();
  const rawIssuer = url.searchParams.get("issuer") || (allowed.length === 1 ? allowed[0] : "");
  const issuer = safeIssuer(rawIssuer, allowed);
  if (!issuer) return jsonResponse({ ok: false, reason: "unsupported-issuer" }, 400);

  const returnTo = safeReturnTo(url.searchParams.get("returnTo"), "/");
  let meta;
  try { meta = await discoverIssuer(issuer, { fetcher }); } catch { /* fail closed */ }
  if (!meta?.authorizationEndpoint || !meta.tokenEndpoint)
    return jsonResponse({ ok: false, reason: "issuer-unavailable" }, 502);

  const state = randomToken(24);
  const nonce = randomToken(16);
  const verifier = randomToken(32);
  const challenge = await pkceChallenge(verifier);
  const siteOrigin = url.origin;
  const redirectUri = `${siteOrigin}/auth/callback`;
  const clientId = `${siteOrigin}/.well-known/town.json`;

  /* Only store the issuer origin (never endpoint URLs) in the transaction cookie; callback re-discovers endpoints. */
  const txPayload = b64uEncode(
    enc.encode(
      JSON.stringify({
        state,
        nonce,
        verifier,
        origin: siteOrigin,
        issuer: meta.issuer,
        returnTo,
        exp: Math.floor(Date.now() / 1000) + TX_TTL_SECONDS,
      }),
    ),
  );

  if (txPayload.length > 3800) return jsonResponse({ ok: false, reason: "return-url-too-long" }, 400);
  const authorize = new URL(meta.authorizationEndpoint);
  authorize.searchParams.set("response_type", "code");
  authorize.searchParams.set("client_id", clientId);
  authorize.searchParams.set("redirect_uri", redirectUri);
  authorize.searchParams.set("code_challenge", challenge);
  authorize.searchParams.set("code_challenge_method", "S256");
  authorize.searchParams.set("state", state);
  authorize.searchParams.set("nonce", nonce);
  authorize.searchParams.set("scope", "passport");

  return new Response(null, {
    status: 302,
    headers: {
      location: authorize.href,
      "cache-control": "private, no-store",
      "x-robots-tag": "noindex",
      "referrer-policy": "no-referrer",
      "set-cookie": formatCookie(TX_COOKIE, txPayload, {
        maxAge: TX_TTL_SECONDS,
        path: "/",
        httpOnly: true,
        secure: true,
        sameSite: "Lax",
      }),
    },
  });
}
