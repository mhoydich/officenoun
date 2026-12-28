/* POST /auth/knock -> starts a Reverse Magic Link (mailto: Knock) session & returns the mailto URL.
   GET  /auth/knock -> checks whether the visitor's DKIM-verified email unlocked the door, then consumes it once. CC0. */
import { formatCookie, jsonResponse, parseCookies } from "../_lib/town-auth.js";
import {
  KNOCK_COOKIE,
  KNOCK_TTL_SECONDS,
  buildMailto,
  generateKnockCode,
  sealKnockCookie,
  unsealKnockCookie,
} from "../_lib/town-knock.js";

export async function onRequestPost({ request, env }, { nowSec = Math.floor(Date.now() / 1000) } = {}) {
  const url = new URL(request.url);
  const origin = request.headers.get("origin");
  if (!origin || origin !== url.origin) {
    return jsonResponse({ ok: false, reason: "cross-origin-refused" }, 403);
  }

  const code = generateKnockCode();
  const exp = nowSec + KNOCK_TTL_SECONDS;
  const doorAddress = (env && typeof env.TOWN_DOOR_EMAIL === "string" && env.TOWN_DOOR_EMAIL.includes("@"))
    ? env.TOWN_DOOR_EMAIL.trim()
    : "door@officenoun.xyz";
  const secret = (env && typeof env.TOWN_COOKIE_SECRET === "string") ? env.TOWN_COOKIE_SECRET : "";
  const kv = env && env.TOWN_KNOCK_KV ? env.TOWN_KNOCK_KV : null;

  if (kv) {
    await kv.put(`knock:${code}`, JSON.stringify({ status: "pending", exp }), { expirationTtl: KNOCK_TTL_SECONDS });
  }

  const cookieVal = await sealKnockCookie({ code, exp }, secret);
  const cookie = formatCookie(KNOCK_COOKIE, cookieVal, {
    maxAge: KNOCK_TTL_SECONDS,
    path: "/auth",
    httpOnly: true,
    secure: url.protocol === "https:",
    sameSite: "Lax",
  });

  return jsonResponse(
    {
      ok: true,
      status: "pending",
      code,
      mailto: buildMailto(code, doorAddress),
      expiresIn: KNOCK_TTL_SECONDS,
      ready: Boolean(kv),
    },
    200,
    { "set-cookie": cookie },
  );
}

export async function onRequestGet({ request, env }, { nowSec = Math.floor(Date.now() / 1000) } = {}) {
  const url = new URL(request.url);
  const secure = url.protocol === "https:";
  const clear = formatCookie(KNOCK_COOKIE, "", { maxAge: 0, path: "/auth", httpOnly: true, secure, sameSite: "Lax" });
  const cookies = parseCookies(request.headers.get("cookie") || "");
  const secret = (env && typeof env.TOWN_COOKIE_SECRET === "string") ? env.TOWN_COOKIE_SECRET : "";
  const session = await unsealKnockCookie(cookies[KNOCK_COOKIE], secret);

  if (!session || typeof session.code !== "string" || typeof session.exp !== "number") {
    return jsonResponse({ ok: false, reason: "no-knock" }, 404);
  }
  if (nowSec > session.exp) {
    return jsonResponse({ ok: false, reason: "expired" }, 410, { "set-cookie": clear });
  }

  const kv = env && env.TOWN_KNOCK_KV ? env.TOWN_KNOCK_KV : null;
  if (!kv) {
    return jsonResponse({ ok: true, status: "pending", code: session.code, ready: false }, 200);
  }

  const key = `knock:${session.code}`;
  const raw = await kv.get(key);
  if (!raw) return jsonResponse({ ok: false, reason: "expired" }, 410, { "set-cookie": clear });

  let record;
  try {
    record = JSON.parse(raw);
  } catch {
    return jsonResponse({ ok: false, reason: "bad-record" }, 500, { "set-cookie": clear });
  }

  if (record.status !== "unlocked") {
    return jsonResponse({ ok: true, status: "pending", code: session.code, ready: true }, 200);
  }

  /* Single-use: consume immediately so the knock code can never be replayed. */
  await kv.delete(key);
  return jsonResponse(
    {
      ok: true,
      status: "unlocked",
      email: record.email,
      domain: record.domain || null,
      level: "L2",
    },
    200,
    { "set-cookie": clear },
  );
}
