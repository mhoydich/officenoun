// /receipts/: one receipt for everybody who had the holiday special, each at its own address so it can be passed on.
// The words come from data/receipts.json. The pictures live with the channel, at live.officenoun.pages.dev/live/receipts/.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const PICS = "https://live.officenoun.pages.dev/live";
const esc = (v) => String(v).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const many = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
const pad = (n) => String(n).padStart(3, "0");

export function waited(s) {
  if (s === null || s === undefined) return "";
  const parts = [[Math.floor(s / 3600), "hour"], [Math.floor((s % 3600) / 60), "minute"], [Math.floor(s % 60), "second"]];
  while (parts.length > 1 && !parts[0][0]) parts.shift();
  return parts.slice(0, 2).filter(([n], i) => n || !i).map(([n, w]) => many(n, w)).join(" ");
}
export const when = (at) => new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", hour: "numeric", minute: "2-digit", second: "2-digit", timeZone: "America/Los_Angeles" }).format(new Date(at * 1000)).toLowerCase().replace(" at ", ", ").replaceAll("\u202f", " ");
export const tall = (n) => `${PICS}/cards/receipt-${pad(n)}.png`;
export const wide = (n) => `${PICS}/receipts/${n}.png`;
export const small = (n) => `${PICS}/receipts/${n}.webp`;
export const film = (n) => `${PICS}/fame/${n}.mp4`;
/* everybody gets fifteen seconds on the channel. data/fifteen.json says when the shows start and which fifteen are whose.
   upto: a show that was made before some people came in, and the first slot it hasn't got. films: the newest order with a recording. */
export const onAt = (fame, n) => (fame && Number.isInteger(fame.slots[n]) ? fame.shows.filter((s) => fame.slots[n] < (fame.upto?.[s] ?? Infinity)).map((s) => new Date(Date.parse(s) + fame.slots[n] * 15000).toISOString()) : []);
const clock = (iso) => new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", second: "2-digit", timeZone: "America/Los_Angeles" }).format(new Date(iso)).toLowerCase().replaceAll("\u202f", " ");
const day = (iso) => new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", timeZone: "America/Los_Angeles" }).format(new Date(iso)).toLowerCase();
const fameBlock = (r, fame) => { const at = onAt(fame, r.n), shot = r.n <= (fame?.films ?? Infinity); return at.length ? `<section class="fame${shot ? "" : " soon"}"><div>
      <h2>your fifteen seconds</h2>
      <p>everybody gets them. yours are on <a href="/live/">the channel</a>, <span id="when" data-at="${at.join(" ")}">${day(at[0])}, at ${at.map(clock).join(" and ")} pacific</span>.</p>
${shot ? `      <div class="btns"><a class="b" id="film" href="${film(r.n)}" data-name="order-${r.n}.mp4" target="_blank" rel="noopener">save the film</a></div>
      <p id="saved" role="status"></p>` : `      <p>the recording turns up here afterwards.</p>`}</div>${shot ? `
    <video controls playsinline preload="none" width="1280" height="720" poster="${PICS}/fame/${r.n}.jpg" src="${film(r.n)}" aria-label="Fifteen seconds. A curtain opens, the name goes up in lights and somebody in square glasses walks on."></video>` : ""}</section>
  ` : ""; };

const head = ({ title, desc, card, image, alt, url }) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="robots" content="noindex">
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(url)}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Office Noun"><meta property="og:url" content="${esc(url)}">
<meta property="og:title" content="${esc(card)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${esc(image)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(alt)}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${esc(image)}">
<link rel="stylesheet" href="/printer/printer.css"><link rel="stylesheet" href="/receipts/receipts.css">
</head>`;
const foot = `<footer>cc0. official Nouns art. not affiliated with Nouns DAO.</footer>`;
const print = `<section class="small"><h2>the small print</h2>
    <p>there's nothing to claim and nothing to sign. it's in the wallet already. nobody from the office will message you first about it.</p>
    <p>office noun, team moon and team moo are coins we made. they promise nothing. the two cents are for your thoughts.</p>
    <p>there's a name on each of these because somebody asked in public. if you'd like yours taken down, say so on <a href="https://pointcast.xyz/loom?to=%23officenoun">our message board</a> and it comes down.</p>
  </section>`;

export function receiptPage(r, siteUrl, last, fame, inPhoto) {
  const url = `${siteUrl}/receipts/${r.n}/`, w = waited(r.wait), took = w ? `i waited ${w}, and it came to $0.00.` : "it came to $0.00.";
  const post = `https://x.com/intent/post?text=${encodeURIComponent(`order ${r.n} at @officenoun. ${took}`)}&url=${encodeURIComponent(url)}`;
  return `${head({ title: `order ${r.n} · Office Noun`, card: `order ${r.n}, for ${r.name}. total: $0.00.`, desc: w ? `it took ${w}. that one's on us.` : "that one's on us.", image: wide(r.n), alt: `A paper receipt. Order ${r.n}, ${r.name}. Total: $0.00.`, url })}
<body>
<header><a href="/">office noun</a><a href="/receipts/">all the receipts</a></header>
<main>
  <div class="one">
    <img class="big" src="${tall(r.n)}" width="1080" height="1350" alt="Order ${r.n}, ${esc(r.name)}. One office noun, one team moon and two cents. Total: $0.00.${w ? ` You waited ${w}.` : ""}">
    <div class="say">
      <h1>order ${r.n}</h1>
      <p class="who">for ${esc(r.name)}</p>
      <p class="note">${esc(r.note)}</p>
      <dl>${w ? `<div><dt>you waited</dt><dd>${w}</dd></div>` : ""}<div><dt>it landed</dt><dd>${when(r.at)}</dd></div><div><dt>phone book</dt><dd>line ${r.line}</dd></div><div><dt>total</dt><dd>$0.00</dd></div></dl>
      <div class="btns"><button type="button" id="copy" data-url="${esc(url)}">copy the link</button><a class="b" href="${esc(post)}" target="_blank" rel="noopener">post it on x</a></div>
      <p id="said" role="status"></p>
      <p class="more"><a href="https://solscan.io/tx/${esc(r.tx)}" target="_blank" rel="noopener">see it on the chain</a> <a href="${tall(r.n)}" target="_blank" rel="noopener">just the picture</a>${inPhoto?.has(r.n) ? ` <a href="/photo/#${r.n}">you're in the team photo</a>` : ""}</p>
    </div>
  </div>
  ${fameBlock(r, fame)}<nav aria-label="other receipts">${r.n > 1 ? `<a href="/receipts/${r.n - 1}/" rel="prev">order ${r.n - 1}</a>` : "<span></span>"}${r.n < last ? `<a href="/receipts/${r.n + 1}/" rel="next">order ${r.n + 1}</a>` : "<span></span>"}</nav>
  ${print}
</main>
${foot}
<script src="/receipts/receipts.js"></script>
</body>
</html>
`;
}

export function wallPage(list, siteUrl, fame) {
  const timed = list.filter((r) => r.wait), quick = timed.reduce((a, b) => (b.wait < a.wait ? b : a)), slow = timed.reduce((a, b) => (b.wait > a.wait ? b : a)), n = list.length;
  return `${head({ title: "find your receipt · Office Noun", card: "find your receipt.", desc: `${n} holiday specials handed over. every one comes with a receipt, and no two are the same.`, image: `${siteUrl}/receipts/card.png`, alt: `${n} little paper receipts, each a different color, and big letters that say find your receipt.`, url: `${siteUrl}/receipts/` })}
<body>
<header><a href="/">office noun</a><a href="/special/">the holiday special</a></header>
<main>
  <div class="top"><h1>find your <span>receipt.</span></h1><p>${n} holiday specials handed over. every one comes with a receipt, and no two are the same.</p>${fame ? `<p class="tonight">they get fifteen seconds each, too. it starts on <a href="/live/">the channel</a> <span id="when" data-at="${fame.shows.join(" ")}">${day(fame.shows[0])}, at ${fame.shows.map(clock).join(" and ")} pacific</span>. find your receipt and it'll say when you're on.</p>` : ""}</div>
  <form id="f" role="search"><label for="q">your name, or your order number</label><input id="q" type="search" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"><p id="said" role="status">the quickest was <a href="/receipts/${quick.n}/">${esc(quick.name)}</a>, ${waited(quick.wait)}. the longest was <a href="/receipts/${slow.n}/">${esc(slow.name)}</a>, ${waited(slow.wait)}. sorry about that.</p></form>
  <ol id="wall">
${[...list].reverse().map((r) => `    <li data-n="${r.n}" data-k="${esc(r.name.toLowerCase())}"><a href="/receipts/${r.n}/"><img src="${small(r.n)}" width="360" height="450" loading="lazy" decoding="async" alt="order ${r.n}, ${esc(r.name)}"></a></li>`).join("\n")}
  </ol>
  ${print}
</main>
${foot}
<script src="/receipts/receipts.js"></script>
</body>
</html>
`;
}

export async function buildReceipts(root, dist, siteUrl) {
  const list = JSON.parse(await readFile(path.join(root, "data/receipts.json"), "utf8")).sort((a, b) => a.n - b.n);
  const fame = JSON.parse(await readFile(path.join(root, "data/fifteen.json"), "utf8").catch(() => "null"));
  const photo = JSON.parse(await readFile(path.join(root, "public/photo/photo.json"), "utf8").catch(() => "null"));
  const inPhoto = new Set(photo?.people.map((p) => p.n));
  const dir = path.join(dist, "receipts"), last = list.at(-1).n; await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, "index.html"), wallPage(list, siteUrl, fame));
  for (const r of list) { await mkdir(path.join(dir, String(r.n)), { recursive: true }); await writeFile(path.join(dir, String(r.n), "index.html"), receiptPage(r, siteUrl, last, fame, inPhoto)); }
  return list.length;
}
