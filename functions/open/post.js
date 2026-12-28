/* https://officenoun.pages.dev/open/post?on=x&who=mhoydich&id=2137282211661377613&badge=did:key:z6Mk...
   Did that public post or profile contain the link for this badge? A match is a directory entry only.
   Results are cacheable for a short time. The checker never signs anyone in. CC0 */
import { githubName, keyOf, pass } from "../../public/open/copied/badge.js";
import { checkBio } from "../../public/open/github-check.js";
import { readJson, readLimited } from "../_lib/read-limited.js";

const HEAD = { "access-control-allow-origin": "*", "content-type": "application/json; charset=utf-8", "x-robots-tag": "noindex" };
const say = (body, keep) => new Response(JSON.stringify(body) + "\n", { status: 200, headers: { ...HEAD, "cache-control": `public, max-age=${keep}` } });
const no = (why, more = {}) => say({ ok: false, why, ...more }, 20);
/* Workers supports manual redirect handling. Only t.co reads the Location field.
   All proof lookups require a successful response from the original host. */
const get = (url, more = {}) => fetch(url, { signal: AbortSignal.timeout(7000), headers: { "user-agent": "officenoun-open/1 (+https://officenoun.xyz/open/)", accept: "application/json" }, ...more, redirect: "manual" });

/* it only counts inside a link to our own page. posts are full of other short codes, x's own links have one each, and somebody
   could make badges until one of them matched a stranger's */
const has = (s, letters) => new RegExp(`(^|[^\\w.-])(https://)?(www\\.)?officenoun\\.xyz/open/?\\?([^\\s"'<>#]*&)?me=${letters}(?![0-9A-Za-z])`).test(s);

/* where one of x's short links goes. it's only ever asked, never opened */
async function where(u) {
  const a = await get(u, { method: "HEAD" }).catch(() => null), to = a?.headers.get("location");
  if (to) return to;
  /* some askers get a small page that says it instead */
  const b = await get(u).catch(() => null);
  return b?.headers.get("location") ?? /URL=(https:\/\/[^"]+)"/i.exec((b ? await readLimited(b, 32768).catch(() => "") : "") ?? "")?.[1]?.replace(/&amp;/g, "&") ?? "";
}

async function x({ who, id, badge }) {
  const r = await get(`https://publish.x.com/oembed?omit_script=1&dnt=1&url=${encodeURIComponent(`https://x.com/${who}/status/${id}`)}`);
  if (r.status === 404 || r.status === 403) return no("gone");
  if (!r.ok) return no("busy");
  const j = await readJson(r, 128 * 1024), by = /^https:\/\/(?:x|twitter)\.com\/(\w{1,15})$/.exec(j.author_url ?? "")?.[1], html = String(j.html ?? "");
  if (!by) return no("busy");
  const letters = await pass(badge, "x", by);
  /* x shortens every link, so we ask each one */
  const links = [];
  for (const u of [...new Set(html.match(/https:\/\/t\.co\/\w+/g) ?? [])].slice(0, 4)) {
    const to = await where(u);
    if (to.startsWith("https://") && has(to, letters)) return say({ ok: true, on: "x", who: by, id }, 3600);
    links.push(/^https?:\/\/([^/?#]+)/.exec(to)?.[1] ?? "?");
  }
  return no("no badge", { who: by, links });
}

async function bluesky({ who, id, badge }) {
  const r = await get(`https://public.api.bsky.app/xrpc/app.bsky.feed.getPostThread?depth=0&parentHeight=0&uri=${encodeURIComponent(`at://${who}/app.bsky.feed.post/${id}`)}`);
  if (r.status === 400 || r.status === 404) return no("gone");
  if (!r.ok) return no("busy");
  const p = (await readJson(r, 256 * 1024)).thread?.post, by = p?.author?.handle;
  if (!by) return no("gone");
  return has(JSON.stringify(p.record ?? {}), await pass(badge, "bluesky", by)) ? say({ ok: true, on: "bluesky", who: by, id }, 3600) : no("no badge", { who: by });
}

/* Public profiles and gists are directory links only. A matching string alone
   does not establish who owns a gist, and a redirect can change the author. */
async function github({ who, id, badge }) {
  if (!id || id === "bio") {
    const result = await checkBio(who, badge, url => get(url));
    return say(result, result.ok ? 60 : 20);
  }
  const r = await get("https://api.github.com/gists/" + id);
  if (r.status === 404 || r.status === 410) return no("gone");
  if (!r.ok) return no("busy");
  const data = await readJson(r, 128 * 1024), owner = data?.owner;
  if (owner?.type !== "User" || typeof owner.login !== "string" || owner.login.toLowerCase() !== who)
    return no("no badge");
  const letters = await pass(badge, "github", who);
  const proof = "https://officenoun.xyz/open/?me=" + letters;
  const matches = value => typeof value === "string" && value.split(/\s+/).includes(proof);
  const verified = data.public === true && data.id === id &&
    Object.values(data.files ?? {}).some(file => !file?.truncated && matches(file?.content));
  return verified ? say({ ok: true, on: "github", who, id }, 60) : no("no badge", { who });
}

/* personal site: checks https://<domain>/.well-known/officenoun.txt. blocks IP literals and local domains. */
async function site({ who, badge }) {
  const host = who.toLowerCase();
  if (!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/.test(host)) return no("not a post");
  if (host.endsWith(".local") || host.endsWith(".internal") || /^\d{1,3}(\.\d{1,3}){3}$/.test(host)) return no("not a post");
  const url = new URL(`https://${host}/.well-known/officenoun.txt`);
  if (url.hostname !== host || host.endsWith(".localhost") || !/[a-z]/.test(host.split(".").at(-1))) return no("not a post");
  const r = await get(url.href);
  if (r.status === 404 || r.status === 410) return no("gone");
  if (!r.ok) return no("busy");
  const text = await readLimited(r, 4096);
  return has(text, await pass(badge, "site", host)) ? say({ ok: true, on: "site", who: host, id: "well-known" }, 3600) : no("no badge", { who: host });
}

export async function onRequestGet({ request, env }) {
  const q = new URL(request.url).searchParams, on = q.get("on"), who = q.get("who") ?? "", id = q.get("id") ?? "", badge = q.get("badge") ?? "";
  if (!keyOf(badge)) return no("no badge");
  try {
    if (on === "x" && /^\w{1,15}$/.test(who) && /^\d{5,25}$/.test(id)) return await x({ who, id, badge });
    if (on === "bluesky" && /^[\w.:-]{3,80}$/.test(who) && /^\w{8,20}$/.test(id)) return await bluesky({ who, id, badge });
    if (on === "github" && who && githubName(who) === who.toLowerCase() && (!id || id === "bio" || /^[a-f0-9]{20,40}$/i.test(id)))
      return await github({ who: who.toLowerCase(), id, badge });
    if (on === "site" && who.length >= 4 && who.length <= 120) {
      const peers = String(env?.TOWN_PROOF_SITES || "").toLowerCase().split(",").map(s => s.trim());
      if (!peers.includes(who.toLowerCase())) return no("not a post");
      return await site({ who, badge });
    }
  } catch { return no("busy"); }
  return no("not a post");
}
