/* Preview-only mail handoff. Polling is read-only. A same-origin POST consumes
   the receipt through a transactional store. This never issues an account session. */
import { formatCookie, jsonResponse, parseCookies } from "../_lib/town-auth.js";
import {
  KNOCK_COOKIE, KNOCK_TTL_SECONDS, buildMailto, generateKnockCode, knockConfigured,
  sealKnockCookie, unsealKnockCookie,
} from "../_lib/town-knock.js";

const cookie = (value, maxAge) => formatCookie(KNOCK_COOKIE, value,
  { maxAge, path: "/", httpOnly: true, secure: true, sameSite: "Strict" });
const clear = { "set-cookie": cookie("", 0) };
const unavailable = () => jsonResponse({ ok: false, reason: "not-configured" }, 503);

async function check(request, env, now, consume) {
  const raw = parseCookies(request.headers.get("cookie"))[KNOCK_COOKIE];
  const tx = await unsealKnockCookie(raw, env.TOWN_COOKIE_SECRET);
  if (!tx) return jsonResponse({ ok: false, reason: "no-knock" }, 404);
  if (now >= tx.exp) return jsonResponse({ ok: false, reason: "expired" }, 410, clear);
  const store = env.TOWN_KNOCK_STORE;
  const result = consume ? await store.take(tx.code, now) : await store.status(tx.code, now);
  if (!result) return jsonResponse({ ok: false, reason: "expired" }, 410, clear);
  if (result.status === "pending") return jsonResponse({ ok: true, status: "pending" });
  if (result.status !== "unlocked") return unavailable();
  if (!consume) return jsonResponse({ ok: true, status: "ready" });
  if (typeof result.email !== "string") return unavailable();
  return jsonResponse({ ok: true, status: "received", email: result.email }, 200, clear);
}

export async function onRequestPost({ request, env }, { nowSec = Math.floor(Date.now() / 1000) } = {}) {
  const url = new URL(request.url);
  if (request.headers.get("origin") !== url.origin) return jsonResponse({ ok: false, reason: "cross-origin-refused" }, 403);
  if (url.protocol !== "https:" || !knockConfigured(env)) return unavailable();
  if (url.searchParams.get("action") === "claim") return check(request, env, nowSec, true);
  if (url.search) return jsonResponse({ ok: false, reason: "unknown-action" }, 400);

  const code = generateKnockCode(), exp = nowSec + KNOCK_TTL_SECONDS;
  if (await env.TOWN_KNOCK_STORE.begin(code, exp) !== true) return unavailable();
  const value = await sealKnockCookie({ code, exp }, env.TOWN_COOKIE_SECRET);
  return jsonResponse({
    ok: true, status: "pending", mailto: buildMailto(code, env.TOWN_DOOR_EMAIL), expiresIn: KNOCK_TTL_SECONDS,
  }, 200, { "set-cookie": cookie(value, KNOCK_TTL_SECONDS) });
}

export async function onRequestGet({ request, env }, { nowSec = Math.floor(Date.now() / 1000) } = {}) {
  if (new URL(request.url).protocol !== "https:" || !knockConfigured(env)) return unavailable();
  return check(request, env, nowSec, false);
}
