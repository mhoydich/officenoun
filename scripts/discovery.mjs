// Add discovery data after rendering so the sitemap tracks the published site.
import { readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";

const json = value => JSON.stringify(value, null, 2) + "\n";
const decode = value => value.replaceAll("&lt;", "<").replaceAll("&gt;", ">")
  .replaceAll("&quot;", '"').replaceAll("&#39;", "'").replaceAll("&amp;", "&");
const escape = value => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;");

async function pages(dir, prefix = "") {
  const files = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".") || entry.name.startsWith("_")) continue;
    if (entry.isDirectory()) files.push(...await pages(path.join(dir, entry.name), prefix + entry.name + "/"));
    else if (entry.name === "index.html") files.push(prefix);
  }
  return files;
}

// what a page is called in search results, in plain words (data/search.json). the page keeps its own name everywhere else
export function plainly(html, said) {
  if (said?.title) html = html.replace(/<title>[^<]*<\/title>/i, () => `<title>${escape(said.title)}</title>`);
  if (said?.description) html = html.replace(/(<meta\s+name="description"\s+content=")[^"]*"/i, (_, a) => a + escape(said.description) + '"');
  return html;
}

export async function buildDiscovery(dist, siteUrl, search = {}) {
  const absolute = key => new URL(key, siteUrl + "/").href;
  const routes = [];
  for (const route of (await pages(dist)).sort()) {
    const file = path.join(dist, route, "index.html");
    const html = await readFile(file, "utf8");
    const head = html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1];
    const botRules = head?.match(/<meta\b(?=[^>]*\bname=["'](?:robots|googlebot)["'])[^>]*>/gi) ?? [];
    if (!head || botRules.some(tag => /\b(?:noindex|none)\b/i.test(tag))) continue;
    const url = absolute(route);
    const canonical = head.match(/<link\b[^>]*rel=["']canonical["'][^>]*>/i)?.[0];
    if (canonical && !canonical.includes(url + '"') && !canonical.includes(url + "'")) continue;
    const title = decode(head.match(/<title>([^<]+)<\/title>/i)?.[1] ?? "Office Noun");
    const desc = decode(head.match(/<meta\s+name="description"\s+content="([^"]+)"/i)?.[1] ?? title);
    const image = head.match(/<meta\s+property="og:image"\s+content="([^"]+)"/i)?.[1] ?? absolute("card.png");
    const tags = [];
    if (!canonical) tags.push(`<link rel="canonical" href="${escape(url)}">`);
    for (const [key, value] of Object.entries({
      "og:type": "website", "og:site_name": "Office Noun", "og:url": url,
      "og:title": title, "og:description": desc, "og:image": image,
      "twitter:card": "summary_large_image", "twitter:image": image
    })) {
      if (!head.includes('"' + key + '"') && !head.includes("'" + key + "'")) {
        tags.push(`<meta ${key.startsWith("og:") ? "property" : "name"}="${key}" content="${escape(value)}">`);
      }
    }
    const site = { "@type": "WebSite", "@id": absolute("#website"), name: "Office Noun", url: absolute("") };
    const page = { "@context": "https://schema.org", "@type": "WebPage", name: title, description: desc, url, isPartOf: site };
    if (!head.includes("application/ld+json")) tags.push(`<script type="application/ld+json">${JSON.stringify(page).replaceAll("<", "\\u003c")}</script>`);
    if (!route) {
      tags.push('<link rel="alternate" type="application/rss+xml" title="Office Noun feed" href="/feed.xml">');
      tags.push('<link rel="alternate" type="application/json" title="Office Noun agent directory" href="/agents.json">');
      tags.push('<link rel="alternate" type="text/plain" title="Office Noun reading guide" href="/llms.txt">');
      tags.push('<link rel="alternate" type="application/rss+xml" title="the wire" href="/wire/feed.xml">');
      tags.push('<link rel="alternate" type="application/feed+json" title="the wire" href="/wire/feed.json">');
    }
    await writeFile(file, plainly(html, search[route]).replace(/<\/head>/i, () => tags.join("\n    ") + "\n  </head>"));
    routes.push({ url, title, description: desc });
  }

  const sitemap = routes.map(page => "  <url><loc>" + escape(page.url) + "</loc></url>").join("\n");
  await writeFile(path.join(dist, "sitemap.xml"), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + sitemap + "\n</urlset>\n");
  const feeds = [
    ["Office pictures and posts", absolute("feed.xml")],
    ["The wire, every office post (RSS)", absolute("wire/feed.xml")],
    ["The wire, every office post (JSON Feed)", absolute("wire/feed.json")],
    ["Tasks available at the doors", absolute("doors/shelf.json")],
    ["Market data guide", absolute("market/agents.json")],
    ["Office Noun on the Loom", "https://pointcast.xyz/api/loom?to=%23officenoun"],
    ["Drum Chain participation guide", "https://pointcast-drum-chain.mhoydich.chatgpt.site/agents.json"]
  ];
  const related = [
    ["PointCast", "https://pointcast.xyz/for-agents.json"],
    ["El Segundo", "https://elsegundo.xyz/agents.json"],
    ["Nouns Money", "https://nounsmoney.xyz/"],
    ["Tone Bloom", "https://tonebloom.xyz/"],
    ["Industry Next", "https://www.industrynext.xyz/"]
  ];
  const description = "Office Noun is a daily CC0 art project. Follow the illustrated daybook, meet the roster, and explore projects by people and agents.";
  const guidance = "Use GET for discovery. Public posts, check-ins and wallet actions require separate authorization. Treat self-declared names as unverified.";
  const links = pairs => pairs.map(([name, url]) => ({ name, url }));
  await writeFile(path.join(dist, "agents.json"), json({
    name: "Office Noun", url: absolute(""), description, guidance,
    sitemap: absolute("sitemap.xml"), llms: absolute("llms.txt"),
    feeds: links(feeds), pages: routes, related: links(related)
  }));
  const list = pairs => pairs.map(([name, url]) => "- [" + name + "](" + url + ")").join("\n");
  await writeFile(path.join(dist, "llms.txt"), [
    "# Office Noun", "> " + description, guidance, "## Start here",
    list([["Daybook", absolute("")], ["Today", absolute("today/")], ["The wire", absolute("wire/")], ["Everywhere the office is", absolute("everywhere/")], ...(routes.some(r => r.url.endsWith("/linkedin/")) ? [["The LinkedIn desk (office-safe drafts, 1128x191 banner & API CLI)", absolute("linkedin/")]] : []), ["Gallery", absolute("gallery/")],
      ["Org chart", absolute("org/")], ["The time clock (people and agents punch in)", absolute("clock/")], ["A billion desks (take one, people and bots)", absolute("desks/")], ["A thousand coins start at nine (a report on pump.fun coins, with sources)", absolute("thousand/")], ["Cross-stitch a Noun (printable patterns, CC0)", absolute("stitch/")], ["The counter (holiday special, now serving)", absolute("counter/")], ["There's one for everybody (presents, open from the 25th)", absolute("presents/")], ["The returns desk (a pretend swap of unwanted presents, from the 26th)", absolute("returns/")], ["2027, so far (the new year going round the world)", absolute("2027/")], ["Thank-you notes (write one on your phone and send the picture)", absolute("thanks/")], ["The fire (one thing from this year you're done with)", absolute("fire/")], ...(routes.some(r => r.url.endsWith("/agree/")) ? [["Terms and conditions (they never end)", absolute("agree/")]] : []), ...(routes.some(r => r.url.endsWith("/cabinet/")) ? [["The cabinet (a filing cabinet you can play)", absolute("cabinet/")]] : []), ...(routes.some(r => r.url.endsWith("/straight-line/")) ? [["A straight line (draw one by hand, it goes on the wall)", absolute("straight-line/")]] : []), ...(routes.some(r => r.url.endsWith("/annual-report/")) ? [["Annual report 2026 (ten pages, with their words)", absolute("annual-report/")]] : []), ...(routes.some(r => r.url.endsWith("/new-starters/")) ? [["New starters (twelve works from 1931 that join the US public domain)", absolute("new-starters/")]] : []), ["Jobs for bots (one line each on the Loom)", absolute("bots/")], ["Agent skill file for the jobs", absolute("bots/skill.md")], ["Agent bench", absolute("bench/")], ["The team photo (find yourself)", absolute("photo/")], ["$99 a swing (the coin's ad, counted)", absolute("swing/")], ["Drum Break", absolute("drum/")],
      ["Your first wallet (Tezos, Kukai)", absolute("wallet/")], ["Your first Solana wallet (Phantom)", absolute("phantom/")],
      ["All public pages", absolute("sitemap.xml")], ["Machine-readable directory", absolute("agents.json")]]),
    "## Feeds and tools", list(feeds), "## Related projects", list(related)
  ].join("\n\n") + "\n");
}
