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
  pkceChallenge,
  randomToken,
  safeIssuer,
  safeReturnTo,
} from "../_lib/town-auth.js";

const enc = new TextEncoder();

export async function onRequestGet({ request, env }, { fetcher = fetch } = {}) {
  const url = new URL(request.url);
  const allowed = allowedFromEnv(env);
  const rawIssuer = url.searchParams.get("issuer") || "https://pointcast.xyz";
  const issuer = safeIssuer(rawIssuer, allowed);
  if (!issuer) return jsonResponse({ ok: false, reason: "unsupported-issuer" }, 400);

  const returnTo = safeReturnTo(url.searchParams.get("returnTo"), "/");
  const meta = await discoverIssuer(issuer, { fetcher });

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
        issuer: meta.issuer,
        returnTo,
        exp: Math.floor(Date.now() / 1000) + TX_TTL_SECONDS,
      }),
    ),
  );

  const authorize = new URL(meta.authorizationEndpoint);
  authorize.searchParams.set("response_type", "code");
  authorize.searchParams.set("client_id", clientId);
  authorize.searchParams.set("redirect_uri", redirectUri);
  authorize.searchParams.set("code_challenge", challenge);
  authorize.searchParams.set("code_challenge_method", "S256");
  authorize.searchParams.set("state", state);
  authorize.searchParams.set("nonce", nonce);
  authorize.searchParams.set("scope", "passport");

  const secure = url.protocol === "https:";
  return new Response(null, {
    status: 302,
    headers: {
      location: authorize.href,
      "cache-control": "private, no-store",
      "x-robots-tag": "noindex",
      "set-cookie": formatCookie(TX_COOKIE, txPayload, {
        maxAge: TX_TTL_SECONDS,
        path: "/auth",
        httpOnly: true,
        secure,
        sameSite: "Lax",
      }),
    },
  });
}
