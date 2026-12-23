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
<link rel="alternate" type="application/feed+json" title="the wire" href="/wire/feed.json">
<link rel="stylesheet" href="/wire/wire.css">
<script src="/wire/wire.js" defer></script>
</head>
<body>
<header><a href="/">office noun</a><a href="/wire/feed.json">feed</a></header>
<main>
  <div class="top">
    <h1>the wire.</h1>
    <p class="big">${DESC}</p>
    <p class="note">copies go to <a href="${SHORTWAVE_PAGE}">shortwave</a> and the <a href="https://pointcast.xyz/chain/bots">pointcast chain</a>, which is a test network. it has no value and it can be reset.</p>
  </div>
${newest(list).map((e) => post(e, now)).join("\n")}
</main>
<footer>cc0. official Nouns art. not affiliated with Nouns DAO.</footer>
</body>
</html>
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
    items: newest(list).filter((e) => due(e, now)).map((e) => ({
      id: `${siteUrl}/wire/#${e.id}`,
      url: `${siteUrl}/wire/#${e.id}`,
      ...(e.link ? { external_url: e.link } : {}),
      content_text: e.text,
      image: e.picture,
      date_published: e.at,
      ...(e.film ? { attachments: [{ url: e.film, mime_type: "video/mp4" }] } : {})
    }))
  };
}

export async function buildWire(root, dist, siteUrl, now = Date.now()) {
  const list = JSON.parse(await readFile(path.join(root, "data/wire.json"), "utf8"));
  const dir = path.join(dist, "wire");
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, "index.html"), wirePage(list, siteUrl, now));
  await writeFile(path.join(dir, "feed.json"), JSON.stringify(wireFeed(list, siteUrl, now), null, 2) + "\n");
  return list.length;
}
