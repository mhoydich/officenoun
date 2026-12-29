// A horse keeps its place in the book. Stall numbers are different at every race.
import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { rules } from "./form-book.mjs";

const root = "/track/horse/";
const serial = number => String(number).padStart(3, "0");
const esc = text => String(text).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const link = number => root + number + "/";

// Only permanent identity goes into the linked entries. A result, a new neighbor
// or an edit to a joke should never change the earlier pages' fingerprints.
export function register(horses) {
  let previous = null;
  return Array.from(horses, ({ name, body, dark, from, rider, hue }, id) => {
    const entry = { number: id + 1, name, hue, body, dark, rider: rider ?? id, from: from ?? null, previous };
    previous = createHash("sha256").update(JSON.stringify(entry)).digest("hex");
    return { ...entry, hash: previous };
  });
}

function frame({ site, title, description, content, data = "", picture, privatePage = false, neighbors = "", styles = "" }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#0b1736">
<title>${esc(title)} · Office Noun</title>
<meta name="description" content="${esc(description)}">
<meta property="og:image" content="${esc(new URL(picture || "/track/bring/card.jpg", site).href)}">
<meta property="og:image:alt" content="${esc(picture ? title + ", with its Noun rider at the track." : "Horses and their Noun riders at the track.")}">
${privatePage ? '<meta name="robots" content="noindex">' : '<link rel="alternate" type="application/json" href="/track/horse/chain.json" title="The horse register">'}
${neighbors}
<link rel="icon" href="/favicon.ico">
<link rel="stylesheet" href="/track/horse/horse.css">${styles}
</head>
<body ${data}>
<header><a class="brand" href="/track/"><svg viewBox="0 0 22 20" aria-hidden="true"><path d="M1 1H8V4H7V11H9V13H13V11H15V4H14V1H21V4H20V13H18V16H15V18H7V16H4V13H2V4H1Z"/><path fill="#0b1533" d="M4 5H6V7H4ZM4 9H6V11H4ZM7 13H9V15H7ZM16 5H18V7H16ZM16 9H18V11H16ZM13 13H15V15H13Z"/></svg>the track</a>
<nav aria-label="Stable"><a href="/track/horse/">All horses</a><a href="/track/bring/">Make one</a></nav></header>
<main>${content}</main>
<footer><a href="/">office noun</a><span>El Segundo, CA</span><a href="/track/book/">Form book</a></footer>
</body></html>`;
}

function catalog(site, horses, artwork) {
  const tile = (horse, id) => `<li><a href="${link(id + 1)}">
    <div class="portrait">${artwork(id) ? `<img src="${artwork(id)}" width="1000" height="800" loading="lazy" alt="">` : `<canvas width="64" height="60" data-id="${id}" aria-hidden="true"></canvas>`}<span>№ ${serial(id + 1)}</span></div>
    <b dir="auto">${esc(horse.name)}</b></a></li>`;
  return frame({ site, title: "All the horses", description: "A page for every horse at the track. Pick a horse, give it a carrot and run a practice lap.",
    data: 'class="index"', content: `<section class="intro"><h1>All the horses</h1>
    <p>Pick one to feed, brush or race. The newest arrival is first.</p></section>
    <ol class="catalog" reversed>${Array.from(horses, tile).reverse().join("\n")}</ol>
    <p class="end"><a href="/track/bring/">Bring a horse of your own →</a></p>
    ${horses.some((_, id) => !artwork(id)) ? scripts(["horses", "guests", "race", "calls", "track", "horse/catalog"]) : ""}` });
}

const scripts = list => list.map(name => `<script src="/track/${name}.js" defer></script>`).join("\n");
const icons = {
  flag: '<path fill="currentColor" d="M2 2H4V22H2ZM4 3H21V15H4Z"/><path fill="#fff8de" d="M5 3H9V7H5ZM13 3H17V7H13ZM9 7H13V11H9ZM17 7H21V11H17ZM5 11H9V15H5ZM13 11H17V15H13Z"/>',
  feed: '<path fill="#ff782e" d="M2 19H4V15H6V11H8V8H12V6H16V9H18V13H16V16H13V18H9V20H5V22H2Z"/><path fill="#ffd15b" d="M6 12H8V15H6ZM10 8H12V11H10ZM12 14H14V16H12Z"/><path fill="#80db83" d="M14 6V1H17V5H19V3H22V6H20V8H23V11H18V9H16V6Z"/>',
  brush: '<path fill="#d56c42" d="M2 9H4V7H8V4H16V7H20V9H22V14H2Z"/><path fill="#ffa95d" d="M4 9H20V11H4ZM10 5H14V7H10Z"/><path fill="#ffe3a2" d="M3 14H21V20H19V18H17V21H14V18H12V21H9V18H7V20H3Z"/><path fill="#fffbe8" d="M1 4H3V2H4V4H6V5H4V7H3V5H1ZM19 2H20V1H21V2H22V3H21V4H20V3H19Z"/>',
  train: '<path fill="#ffbe35" d="M9 1H15V4H13V6H18V4H21V7H19V9H21V18H19V20H17V22H7V20H5V18H3V9H5V7H8V6H11V4H9Z"/><path fill="#fff3d0" d="M8 9H16V11H18V17H16V19H8V17H6V11H8Z"/><path fill="#172346" d="M11 10H13V14H16V16H11Z"/>'
};
const icon = name => `<svg aria-hidden="true" viewBox="0 0 24 24">${icons[name]}</svg>`;

function placard(entry, h, book, n) {
  const record = book.horses[n - 1];
  const date = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "America/Los_Angeles" }).format(new Date(book.cutoff));
  const count = (n, word) => n + " " + word + (n === 1 ? "" : "s");
  const stats = record?.name === h.name && record.races ?
    `${count(record.races,"start")} · ${count(record.wins,"win")} · ${record.places} in the top three` : "No starts recorded";
  return `<section class="paper">
  <div class="stub"><span>${h.guest ? "Guest" : "Regular"} · № ${serial(n)}</span><span>${esc(h.hue)}</span></div>
  <h2>${esc(h.line)}</h2>
  <a id="ticket" class="ticket" hidden></a>
  <p id="parade" hidden></p>
  <p>${stats} <span>through ${date}.</span> <a href="/track/book/${h.guest ? "guests/" : ""}#horse-${n - 1}">Record ↗</a></p>
  <details><summary>Register · ${entry.hash.slice(0,12)}</summary>
    <p>Each entry includes the previous horse’s fingerprint. Training and race results stay separate.</p>
    <p>${entry.previous ? `<a href="${link(n - 1)}">Previous · ${entry.previous.slice(0,12)}</a>` : "First entry"} · <a href="/track/horse/chain.json">Full register</a></p>
  </details>
</section>`;
}

function horsePage(site, horses, entries, book, id, artwork, descriptions) {
  const h = horses[id], n = id + 1, count = horses.length;
  const own = !h;
  const prev = own || n === 1 ? count : n - 1, next = own || n === count ? 1 : n + 1;
  const name = h?.name || "Your horse", by = h?.from ? "brought by " + h.from : h ? h.hue : "practice paddock";
  const photo = !own && artwork(id);
  const caption = !own && descriptions[id] ? name + ". " + descriptions[id] : name + " with its Noun rider";
  return frame({ site, title: own ? name : `${name} · Horse № ${serial(n)}`,
    description: h ? `${h.line} Visit ${name} and run a practice race at the Office Noun track.` : "Feed your horse and run a practice race at the track.",
    data: `data-id="${own ? "yours" : id}"`, privatePage: own, picture: photo,
    neighbors: `<link rel="prev" href="${link(prev)}"><link rel="next" href="${link(next)}">`,
    content: `<nav class="step" aria-label="Browse the horses">
  <a id="prev" href="${link(prev)}" aria-keyshortcuts="ArrowLeft" aria-label="Previous horse, ${esc(horses[prev-1].name)}"><span>←</span> Previous</a>
  <a class="counter" href="/track/horse/">${own ? "Practice" : `№ ${serial(n)} <em>of ${serial(count)}</em>`}</a>
  <a id="next" href="${link(next)}" aria-keyshortcuts="ArrowRight" aria-label="Next horse, ${esc(horses[next-1].name)}">Next <span>→</span></a>
</nav>
<div class="paddock">
  <div class="poster">
    <div class="awning"></div>
    <div class="stage">
      ${photo ? `<img id="still" src="${photo}" width="1000" height="800" alt="${esc(caption)}">` : ""}
      <canvas id="scene" width="1000" height="800" hidden role="img" aria-label="${esc(caption)}"></canvas>
      <button id="pet" class="pet" hidden aria-label="Pat the horse"></button>
      <div id="hud" hidden><span id="phase"></span><b id="rank"></b><progress id="distance" value="0" max="405" aria-label="Race distance"></progress></div>
    </div>
    <div class="plate"><h1 id="name" dir="auto">${esc(name)}</h1><p id="by" dir="auto">${esc(by)}</p></div>
  </div>
  <div class="desk">
    <section id="play" hidden aria-label="Practice paddock">
      <div class="label"><b>Practice paddock</b><button id="sound" aria-pressed="false">Sound off</button></div>
      <div id="home">
        <button class="primary" id="start">${icon("flag")}Race now</button>
        <div class="care">
          <button id="feed">${icon("feed")}Feed</button>
          <button id="brush">${icon("brush")}Brush</button>
          <button id="train">${icon("train")}Train</button>
        </div>
      </div>
      <div id="active" hidden>
        <button class="primary" id="action">Wait for green</button>
        <div class="pair"><button id="pause">Pause</button><button id="leave">Back to stall</button></div>
      </div>
      <div id="result" hidden>
        <button id="again" class="primary">${icon("flag")}Race again</button>
        <div class="pair"><button id="replay">Replay finish</button><button id="back">Back to stall</button></div>
      </div>
      <p id="call" role="status" aria-live="polite"></p>
      <ol id="order" hidden aria-label="Practice finish"></ol>
      <div class="log" id="log" hidden>
        <p id="care-log"></p><p id="best"></p>
      </div>
      <div class="share"><button id="copy">Copy horse link</button><button id="save">Save picture ↓</button></div>
      <a class="more" id="extras" href="${own ? root + "yours/" : link(n)}extras/">Pictures, cards, emojis and printables →</a>
      <input id="address" aria-label="Horse link" readonly hidden>
      <p id="response" role="status" hidden></p>
    </section>
    <p id="loading">Opening the gate…</p>
    <noscript><style>#loading{display:none}</style><p>Turn on JavaScript to play. You can still visit the other horses and read their records.</p></noscript>
    ${own ? '<section class="paper"><h2>Here for practice</h2><p>Only horses on the published card have a ticket. <a id="edit" href="/track/bring/">Back to the horse maker →</a></p></section>' : placard(entries[id], h, book, n)}
    <p class="fine" id="storage">Practice stays in this browser. No betting or prizes.</p>
  </div>
</div>
${scripts(["horses", "guests", "race", "calls", "track", "tickets", ...(own ? ["bring/choices"] : []), "horse/practice", "horse/scenes", "horse/page"])}`
  });
}

// Things to take home. Every one of them is drawn in the visitor's browser from the same horse.
const sheets = [["color", "Color it in"], ["sign", "Stall sign"], ["stickers", "Sticker sheet"], ["stand", "Desk stand"]];
function extrasPage(site, horses, id, artwork) {
  const h = horses[id], own = !h, n = id + 1, name = h?.name || "Your horse", home = own ? root + "yours/" : link(n);
  return frame({ site, title: own ? "Extras for your horse" : `${name} · Extras`, picture: own ? "" : artwork(id), privatePage: own,
    description: `Fresh pictures, twelve cards, Slack emojis and things to print${own ? "" : ", all of " + name}. Free, with no sign-up.`,
    data: `data-id="${own ? "yours" : id}"`, styles: '<link rel="stylesheet" href="/track/extras/extras.css">', content: `<div class="top">
  <h1 id="name" dir="auto">${esc(name)}</h1>
  <p>Pictures, cards, emojis and things to print. <a id="stall" href="${home}">Back to the stall</a></p>
</div>
<p id="loading">Getting the pens out…</p>
<noscript><style>#loading{display:none}</style><p>These are drawn in your browser, so they need JavaScript. <a href="${home}">Visit the horse</a> instead.</p></noscript>
<div id="all" hidden>
<section class="shot" aria-label="Pictures">
  <canvas id="picture" width="1000" height="1000" role="img"></canvas>
  <div>
    <p id="caption"></p>
    <button class="primary" id="again">New picture</button>
    <div class="pair"><button id="save-picture">Save picture</button><button id="save-card">Save as a card</button></div>
    <p id="said" role="status"></p>
  </div>
</section>
<section>
  <h2>Cards <span id="tally"></span></h2>
  <p>Each new picture is one of twelve cards. The gold one turns up about once in 24. They’re only pictures, and there’s nothing to buy.</p>
  <ol id="album"></ol>
</section>
<section>
  <h2>Slack emojis</h2>
  <p>Pick one to save it, or take all eight. Two of them move.</p>
  <ul id="emojis"></ul>
  <button class="outline" id="zip">Save all eight</button>
  <ol class="steps"><li>In Slack, open the emoji picker and choose Add Emoji.</li><li>Upload the picture. The name’s already on the file.</li><li>If you don’t see Add Emoji, your workspace saves that for admins.</li></ol>
</section>
<section>
  <h2>Things to print</h2>
  <p>One page each. Letter or A4.</p>
  <ul id="prints">${sheets.map(([key, label]) => `<li data-print="${key}"><canvas width="510" height="660" role="img" aria-label="${label}"></canvas><b>${label}</b><div class="pair"><button aria-label="Print: ${label}">Print</button><button aria-label="Save: ${label}">Save</button></div></li>`).join("")}</ul>
</section>
<p class="fine" id="kept">Your cards stay in this browser.</p>
</div>
<div id="paper"></div>
${scripts(["horses", "guests", "race", "calls", "track", ...(own ? ["bring/choices"] : []), "extras/files", "extras/extras"])}` });
}

export async function buildHorsePages(dist, site) {
  const { HORSES: horses } = await rules();
  const book = JSON.parse(await readFile(new URL("../public/track/book/totals.json", import.meta.url), "utf8"));
  const dir = path.join(dist, "track/horse");
  await mkdir(dir, { recursive: true });
  const images = new Set(await readdir(path.join(dir, "portraits")).catch(() => []));
  const artwork = id => images.has(`${id + 1}.png`) ? `${root}portraits/${id + 1}.png` : "";
  const track = await readFile(new URL("../public/track/index.html", import.meta.url),"utf8");
  const descriptions = Object.fromEntries(Array.from(track.matchAll(/data-horse="(\d+)"[^>]*aria-label="([^"]+)"/g), m => [m[1],m[2]]));
  const entries = register(horses);
  await writeFile(path.join(dir, "chain.json"), JSON.stringify(entries, null, 2) + "\n");
  await writeFile(path.join(dir, "index.html"), catalog(site, horses, artwork));
  for (let i = 0; i <= horses.length; i++) {
    const folder = path.join(dir, i === horses.length ? "yours" : String(i + 1));
    await mkdir(folder, { recursive: true });
    await writeFile(path.join(folder, "index.html"), horsePage(site, horses, entries, book, i, artwork, descriptions));
    await mkdir(path.join(folder, "extras"), { recursive: true });
    await writeFile(path.join(folder, "extras", "index.html"), extrasPage(site, horses, i, artwork));
  }
}
