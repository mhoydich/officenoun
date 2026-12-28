/* Read only the public bio for this exact user. Both the desk and the optional
   server-side lookup use these checks. The public badge ID stays with the caller. */
import { githubName, keyOf, pass } from "./copied/badge.js";
import { readJson } from "../kit/read-limited.js";

const no = why => ({ ok: false, why });

export async function checkBio(who, badge, request = fetch) {
  if (!who || githubName(who) !== who || !keyOf(badge)) return no("not a post");
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 7000);
  try {
    const r = await request("https://api.github.com/users/" + who, {
      headers: { accept: "application/json" }, signal: stop.signal, redirect: "manual",
      credentials: "omit", referrerPolicy: "no-referrer", cache: "no-store",
    });
    if (r.status === 404 || r.status === 410) return no("gone");
    if (r.status === 429 || (r.status === 403 && (r.headers.get("x-ratelimit-remaining") === "0" || r.headers.has("retry-after"))))
      return no("limited");
    if (!r.ok) return no("busy");
    const data = await readJson(r, 32 * 1024);
    if (data?.type !== "User" || typeof data.login !== "string" || data.login.toLowerCase() !== who ||
        typeof data.bio !== "string") return no("no badge");
    const link = "https://officenoun.xyz/open/?me=" + await pass(badge, "github", who);
    return data.bio.split(/\s+/).includes(link) ? { ok: true, on: "github", who, id: "bio" } : no("no badge");
  } catch {
    return no("busy");
  } finally {
    clearTimeout(timer);
  }
}
