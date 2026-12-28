/* GET /auth/session   -> statelessly verifies the first-party town_passport cookie via issuer JWKS.
   POST /auth/session  -> { action: "fedcm", issuer, token } sets the cookie after Ed25519 verify;
                          { action: "logout" } clears the cookie. Checks same-origin CSRF. CC0. */
import {
  MAX_SESSION_SECONDS,
  SESSION_COOKIE,
  allowedFromEnv,
  b64uDecode,
  discoverIssuer,
  fetchJwks,
  formatCookie,
  jsonResponse,
  parseCookies,
  safeIssuer,
  verifyPassportJwt,
} from "../_lib/town-auth.js";

const dec = new TextDecoder();

function peekIssuer(jwt) {
  try {
    const parts = String(jwt || "").split(".");
    if (parts.length !== 3) return "";
    const payload = JSON.parse(dec.decode(b64uDecode(parts[1])));
    return typeof payload?.iss === "string" ? payload.iss : "";
  } catch {
    return "";
  }
}

async function verifyFromIssuer(jwt, rawIssuer, { requestOrigin, env, fetcher, nowSec }) {
  const issuer = safeIssuer(rawIssuer, allowedFromEnv(env));
  if (!issuer) throw new Error("unsupported-issuer");
  const meta = await discoverIssuer(issuer, { fetcher });
  const jwks = await fetchJwks(meta.jwksUri, { fetcher, now: nowSec * 1000 });
  return verifyPassportJwt(jwt, jwks, {
    expectedIssuer: issuer,
    expectedAudience: requestOrigin,
    nowSec,
  });
}

export async function onRequestGet({ request, env }, { fetcher = fetch, nowSec = Math.floor(Date.now() / 1000) } = {}) {
  const url = new URL(request.url);
  const cookies = parseCookies(request.headers.get("cookie") || "");
  const jwt = cookies[SESSION_COOKIE];
  if (!jwt) return jsonResponse({ ok: false, reason: "unauthorized" }, 401);

  try {
    const passport = await verifyFromIssuer(jwt, peekIssuer(jwt), {
      requestOrigin: url.origin,
      env,
      fetcher,
      nowSec,
    });
    return jsonResponse({ ok: true, passport }, 200);
  } catch (err) {
    const clear = formatCookie(SESSION_COOKIE, "", {
      maxAge: 0,
      path: "/",
      httpOnly: true,
      secure: url.protocol === "https:",
      sameSite: "Lax",
    });
    return jsonResponse({ ok: false, reason: err?.message || "unauthorized" }, 401, { "set-cookie": clear });
  }
}

export async function onRequestPost({ request, env }, { fetcher = fetch, nowSec = Math.floor(Date.now() / 1000) } = {}) {
  const url = new URL(request.url);
  const origin = request.headers.get("origin");
  if (!origin || origin !== url.origin) {
    return jsonResponse({ ok: false, reason: "cross-origin-refused" }, 403);
  }

  let body;
  try {
    const raw = await request.text();
    if (raw.length > 8192) throw new Error("too-large");
    body = JSON.parse(raw);
  } catch {
    return jsonResponse({ ok: false, reason: "bad-json" }, 400);
  }

  const secure = url.protocol === "https:";
  if (body?.action === "logout") {
    const clear = formatCookie(SESSION_COOKIE, "", { maxAge: 0, path: "/", httpOnly: true, secure, sameSite: "Lax" });
    return jsonResponse({ ok: true, signedOut: true }, 200, { "set-cookie": clear });
  }

  if (body?.action === "fedcm") {
    const token = typeof body.token === "string" ? body.token : "";
    if (!token || token.length > 4096) return jsonResponse({ ok: false, reason: "bad-token" }, 400);
    try {
      const passport = await verifyFromIssuer(token, body.issuer || peekIssuer(token), {
        requestOrigin: url.origin,
        env,
        fetcher,
        nowSec,
      });
      const ttl = Math.max(60, Math.min(MAX_SESSION_SECONDS, (passport.exp ?? nowSec + 3600) - nowSec));
      const set = formatCookie(SESSION_COOKIE, token, { maxAge: ttl, path: "/", httpOnly: true, secure, sameSite: "Lax" });
      return jsonResponse({ ok: true, passport }, 200, { "set-cookie": set });
    } catch (err) {
      return jsonResponse({ ok: false, reason: err?.message || "invalid-passport" }, 401);
    }
  }

  return jsonResponse({ ok: false, reason: "unknown-action" }, 400);
}
