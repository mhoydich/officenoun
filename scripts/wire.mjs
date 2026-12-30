// /wire/: the office's own timeline. The words come from data/wire.json, and scripts/carbon.mjs writes down where the copies went.
// A post whose time hasn't come is in the page but hidden, and stays out of the feed until the next build after its time.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export const CHAIN = "https://pointcast-devnet.mhoydich.workers.dev";
export const GENESIS = "a720735b473383057ee11e885b2d32e1565470612364f13c0265c1a1c66f4280";
export const CHAIN_NET = "pointcast-devnet-2";
// our post, in PointCast's Block Yard.
export const yard = (tx) => `https://pointcast.xyz/chain/yard/?api=${CHAIN}&genesis=${GENESIS}&verifier=/chain/yard/verifier&tx=${tx}`;
export const SHORTWAVE_PAGE = "https://pointcast.xyz/shortwave";
const DESC = "everything the office says, since december 23, 2026. you don't need an account.";

const esc = (v) => String(v).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const https = (v) => typeof v === "string" && /^https:\/\/[^\s"<>]+$/.test(v);
// Reject unsafe navigation/media before producing any output. Never echo URL contents.
export function validateWire(list) {
  for (const [index, entry] of list.entries()) {
    if (entry.distribution !== undefined && entry.distribution !== "wire-and-x") {
      throw new Error(`wire entry ${index}: invalid distribution`);
    }
    for (const field of ['link', 'picture', 'film']) {
      if (field !== 'picture' && entry[field] == null) continue;
      let valid = false;
      try {
        const value = entry[field], url = new URL(value);
        valid = typeof value === 'string' && /^https:\/\//.test(value) && !/[\s\\]/.test(value) && url.protocol === 'https:' && !!url.hostname && !url.username && !url.password;
      } catch {}
      if (!valid) throw new Error(`wire entry ${index}: invalid ${field}`);
    }
  }
}
export const due = (e, now) => Date.parse(e.at) <= now;
export const newest = (list) => [...list].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
export const when = (at) => new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "America/Los_Angeles" })
  .format(new Date(at)).toLowerCase().replace(" at ", ", ").replaceAll("\u202f", " ") + " pacific";

export function stamps(copies = {}) {
  const out = [];
  if (copies.shortwave) out.push(["shortwave", SHORTWAVE_PAGE]);
  const { block, tx } = copies.chain ?? {};
  if (/^[0-9a-f]{64}$/.test(tx ?? "")) out.push([Number.isInteger(block) ? `block ${block.toLocaleString("en-US")}` : "on the chain", yard(tx)]);
  for (const name of ["x", "loom"]) {
    const url = copies[name]?.url ?? copies[name];
    if (url) out.push([name, https(url) ? url : null]);
  }
  return out;
}

function post(e, now) {
  const media = e.film
    ? `<video controls muted playsinline preload="none" poster="${esc(e.picture)}" src="${esc(e.film)}" aria-label="${esc(e.alt)}"></video>`
    : `<img src="${esc(e.picture)}" alt="${esc(e.alt)}" loading="lazy" decoding="async">`;
  const marks = stamps(e.copies).map(([label, url]) => `<li>${url ? `<a href="${esc(url)}" rel="noopener">${esc(label)}</a>` : `<span>${esc(label)}</span>`}</li>`).join("");
  return `    <article id="${esc(e.id)}" data-at="${esc(e.at)}" aria-labelledby="h-${esc(e.id)}"${due(e, now) ? "" : " hidden"}>
      <h2 id="h-${esc(e.id)}"><a href="#${esc(e.id)}"><time datetime="${esc(e.at)}">${when(e.at)}</time></a></h2>
      ${media}
      <p class="words">${esc(e.text)}</p>${e.link ? `\n      <p class="go"><a href="${esc(e.link)}">${esc(e.link.replace(/^https:\/\//, "").replace(/\/$/, ""))}</a></p>` : ""}${marks ? `\n      <ul class="stamps" aria-label="where the copies are">${marks}</ul>` : ""}
    </article>`;
}

export function wirePage(list, siteUrl, now = Date.now()) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>the wire · Office Noun</title>
<meta name="description" content="${esc(DESC)}">
<link rel="canonical" href="${esc(siteUrl)}/wire/">
<meta name="theme-color" content="#ffb81f">
<link rel="alternate" type="application/rss+xml" title="the wire" href="/wire/feed.xml">
<link rel="alternate" type="application/feed+json" title="the wire" href="/wire/feed.json">
<link rel="stylesheet" href="/wire/wire.css">
<script src="/wire/wire.js" defer></script>
</head>
<body>
<header><a href="/">office noun</a><a href="/wire/paid/">paid wire</a><a href="/wire/media-kit/">media kit</a><a href="/wire/case-study/">case study</a><a href="/everywhere/">everywhere</a><a href="/wire/feed.xml">rss</a><a href="/wire/feed.json">json</a></header>
<main>
  <div class="top">
    <h1>the wire.</h1>
    <p class="big">${DESC}</p>
    <p class="note">coin posts stay on the wire and X. other posts can go to <a href="${SHORTWAVE_PAGE}">shortwave</a> and the <a href="https://pointcast.xyz/chain/bots">pointcast chain</a>, which is a test network. it has no value and it can be reset.</p>
  </div>
${newest(list).map((e) => post(e, now)).join("\n")}
</main>
<footer>cc0. official Nouns art. not affiliated with Nouns DAO.</footer>
</body>
</html>
`;
}

const firstLine = (text) => [...text.split("\n")[0].trim()].slice(0, 120).join("");
const imageType = (url) => (/\.jpe?g($|\?)/i.test(url) ? "image/jpeg" : /\.gif($|\?)/i.test(url) ? "image/gif" : "image/png");
const icon = (siteUrl) => `${siteUrl}/everywhere/avatar.png`;

// RSS 2.0. The picture is in the words, in an enclosure and in Media RSS, because readers each look in a different place.
// The pictures live on another host and aren't measured here, so the enclosure length is 0.
const WIRE = { title: "the wire · Office Noun", about: DESC, home: "/wire/", at: "/wire/feed.xml" };
export function wireRss(list, siteUrl, now = Date.now(), feed = WIRE) {
  const items = newest(list).filter((e) => due(e, now)).map((e) => {
    const url = `${siteUrl}/wire/#${e.id}`;
    const body = [`<p><img src="${esc(e.picture)}" alt="${esc(e.alt)}"></p>`, ...e.text.split(/\n{2,}/).map((p) => `<p>${esc(p).replaceAll("\n", "<br>")}</p>`),
      e.film ? `<p><a href="${esc(e.film)}">watch the film</a></p>` : "", e.link ? `<p><a href="${esc(e.link)}">${esc(e.link)}</a></p>` : ""].join("");
    return `    <item>
      <title>${esc(firstLine(e.text))}</title>
      <link>${esc(url)}</link>
      <guid isPermaLink="true">${esc(url)}</guid>
      <pubDate>${new Date(e.at).toUTCString()}</pubDate>
      <description>${esc(body)}</description>
      <enclosure url="${esc(e.picture)}" length="0" type="${imageType(e.picture)}"/>
      <media:content url="${esc(e.picture)}" medium="image" type="${imageType(e.picture)}"><media:description type="plain">${esc(e.alt)}</media:description></media:content>${e.film ? `\n      <media:content url="${esc(e.film)}" medium="video" type="video/mp4"/>` : ""}
    </item>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>${esc(feed.title)}</title>
    <link>${esc(siteUrl + feed.home)}</link>
    <description>${esc(feed.about)}</description>
    <language>en</language>
    <atom:link href="${esc(siteUrl + feed.at)}" rel="self" type="application/rss+xml"/>
    <image><url>${esc(icon(siteUrl))}</url><title>${esc(feed.title)}</title><link>${esc(siteUrl + feed.home)}</link></image>
${items.join("\n")}
  </channel>
</rss>
`;
}

export function wireFeed(list, siteUrl, now = Date.now()) {
  return {
    version: "https://jsonfeed.org/version/1.1",
    title: "the wire · Office Noun",
    home_page_url: `${siteUrl}/wire/`,
    feed_url: `${siteUrl}/wire/feed.json`,
    description: DESC,
    language: "en",
    icon: icon(siteUrl),
    items: newest(list).filter((e) => due(e, now)).map((e) => ({
      id: `${siteUrl}/wire/#${e.id}`,
      url: `${siteUrl}/wire/#${e.id}`,
      ...(e.link ? { external_url: e.link } : {}),
      title: firstLine(e.text),
      content_text: e.text,
      image: e.picture,
      date_published: e.at,
      ...(e.film ? { attachments: [{ url: e.film, mime_type: "video/mp4" }] } : {})
    }))
  };
}

export async function buildWire(root, dist, siteUrl, now = Date.now()) {
  const list = JSON.parse(await readFile(path.join(root, "data/wire.json"), "utf8"));
  validateWire(list);
  const dir = path.join(dist, "wire");
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, "index.html"), wirePage(list, siteUrl, now));
  await writeFile(path.join(dir, "feed.json"), JSON.stringify(wireFeed(list, siteUrl, now), null, 2) + "\n");
  await writeFile(path.join(dir, "feed.xml"), wireRss(list, siteUrl, now));
  // The site's first feed address. It has the same posts, without the ones that stay on the wire and X.
  await writeFile(path.join(dist, "feed.xml"), wireRss(list.filter((e) => e.distribution !== "wire-and-x"), siteUrl, now,
    { title: "Office Noun", about: "another day at the office. posts and pictures from the wire, newest first.", home: "/", at: "/feed.xml" }));
  return list.length;
}
