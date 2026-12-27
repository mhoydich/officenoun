/* https://officenoun.pages.dev/open/post?on=x&who=mhoydich&id=2137282211661377613&badge=did:key:z6Mk...
   did that account post the link that was made for it and this badge? x and bluesky both let anybody look a post up, so there's
   no key and no sign-in, and nothing's kept. take the post down and the answer turns into no. CC0 */
import { keyOf, pass } from "../../public/open/copied/badge.js";

const HEAD = { "access-control-allow-origin": "*", "content-type": "application/json; charset=utf-8", "x-robots-tag": "noindex" };
const say = (body, keep) => new Response(JSON.stringify(body) + "\n", { status: 200, headers: { ...HEAD, "cache-control": `public, max-age=${keep}` } });
const no = (why, more = {}) => say({ ok: false, why, ...more }, 20);
const get = (url, more = {}) => fetch(url, { signal: AbortSignal.timeout(7000), headers: { "user-agent": "officenoun-open/1 (+https://officenoun.xyz/open/)", accept: "application/json" }, ...more });

/* it only counts inside a link to our own page. posts are full of other short codes, x's own links have one each, and somebody
   could make badges until one of them matched a stranger's */
const has = (s, letters) => new RegExp(`(^|[^\\w.-])(https://)?(www\\.)?officenoun\\.xyz/open/?\\?([^\\s"'<>#]*&)?me=${letters}(?![0-9A-Za-z])`).test(s);

/* where one of x's short links goes. it's only ever asked, never opened */
async function where(u) {
  const a = await get(u, { method: "HEAD", redirect: "manual" }).catch(() => null), to = a?.headers.get("location");
  if (to) return to;
  /* some askers get a small page that says it instead */
  const b = await get(u, { redirect: "manual" }).catch(() => null);
  return b?.headers.get("location") ?? /URL=(https:\/\/[^"]+)"/i.exec((await b?.text().catch(() => "")) ?? "")?.[1]?.replace(/&amp;/g, "&") ?? "";
}

async function x({ who, id, badge }) {
  const r = await get(`https://publish.x.com/oembed?omit_script=1&dnt=1&url=${encodeURIComponent(`https://x.com/${who}/status/${id}`)}`);
  if (r.status === 404 || r.status === 403) return no("gone");
  if (!r.ok) return no("busy");
  const j = await r.json(), by = /^https:\/\/(?:x|twitter)\.com\/(\w{1,15})$/.exec(j.author_url ?? "")?.[1], html = String(j.html ?? "");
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
  const p = (await r.json()).thread?.post, by = p?.author?.handle;
  if (!by) return no("gone");
  return has(JSON.stringify(p.record ?? {}), await pass(badge, "bluesky", by)) ? say({ ok: true, on: "bluesky", who: by, id }, 3600) : no("no badge", { who: by });
}

export async function onRequestGet({ request }) {
  const q = new URL(request.url).searchParams, on = q.get("on"), who = q.get("who") ?? "", id = q.get("id") ?? "", badge = q.get("badge") ?? "";
  if (!keyOf(badge)) return no("no badge");
  try {
    if (on === "x" && /^\w{1,15}$/.test(who) && /^\d{5,25}$/.test(id)) return await x({ who, id, badge });
    if (on === "bluesky" && /^[\w.:-]{3,80}$/.test(who) && /^\w{8,20}$/.test(id)) return await bluesky({ who, id, badge });
  } catch { return no("busy"); }
  return no("not a post");
}
