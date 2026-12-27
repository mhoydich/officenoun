// the front page and the trading floor, once for every language in data/languages.json that has its words in data/words/.
// writes public/<code>/ and public/<code>/floor/, and the english trading floor at public/market/floor/. run it after changing any of them:
//   node scripts/languages.mjs
import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const SITE = "https://officenoun.xyz", CA = "8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UKu";
const esc = (v) => String(v).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const data = (v) => JSON.stringify(v).replaceAll("<", "\\u003c");
const at = (l, floor) => (l.code === "en" ? (floor ? "/market/floor/" : "/") : `/${l.code}/${floor ? "floor/" : ""}`);
const EN = { code: "en", name: "English", lang: "en" };

const alternates = (all, floor) => [EN, ...all].map((l) => `<link rel="alternate" hreflang="${esc(l.lang)}" href="${SITE}${at(l, floor)}">`).concat(`<link rel="alternate" hreflang="x-default" href="${SITE}${at(EN, floor)}">`).join("\n");
const languageList = (all, here, floor) => [EN, ...all].map((l) => (l.code === here.code ? `<li aria-current="page">${esc(l.name)}</li>` : `<li><a href="${at(l, floor)}" lang="${esc(l.lang)}" hreflang="${esc(l.lang)}">${esc(l.name)}</a></li>`)).join("");
// people in a place where coins may not be offered see everything but the coin
const away = (l) => (l.away ? `<script>try{if(${data(l.away.zones)}.includes(Intl.DateTimeFormat().resolvedOptions().timeZone))document.documentElement.classList.add("away")}catch{}</script>` : "");
const head = (l, all, floor, title, desc, card, extra = "") => `<!doctype html>
<html lang="${esc(l.lang)}"${l.rtl ? ' dir="rtl"' : ""}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)} · Office Noun</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE}${at(l, floor)}">
${alternates(all, floor)}
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITE}${at(l, floor)}">
<meta property="og:locale" content="${esc(l.lang)}">
<meta property="og:image" content="${SITE}${card}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/noun.svg">
${extra}${away(l)}
</head>`;

// a language can bring its own letters: "font" is what its script falls back to, "face" replaces ours when ours hasn't got the accents
const look = (l) => (l.face ? `<link rel="stylesheet" href="${l.face.css}">\n` : "") + (l.font || l.face ? `<style>:root{${l.face ? `--face:"${l.face.name}";` : ""}${l.font ? `--script:${l.font}` : ""}}</style>\n` : "");

export function floorPage(l, words, all) {
  const w = words.floor, t = (k) => esc(w[k]), en = l.code === "en";
  const looks = [["8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UKu", "Office Noun"], ["9BB6NFEcjBCtnNLFko2FqVQBq8HHM13kCyYcdQbgpump", "Fartcoin"], ["ED5nyyWEzpPPiWimP8vYm7sD7TD3LAt3Q3gRTWHzPJBY", "Moo Deng"]];
  return `${head(l, all, true, w.title, w.lead, "/market/floor/card.jpg", `<meta name="theme-color" content="#10241f">\n<link rel="preconnect" href="https://lite-api.jup.ag" crossorigin>\n<link rel="stylesheet" href="/market/floor/floor.css">\n${look(l)}<script type="application/json" id="words">${data({ lang: l.lang, ...w })}</script>\n`)}
<body>
<header class="bar"><a href="${at(l)}">office noun</a><nav>${en ? '<a href="../">Our market</a><a href="/links/">All the other links</a>' : `<a href="${at(l)}">${t("home")}</a>`}</nav></header>
<main>
  <section class="top">
    <div>
      <h1>${t("title")}</h1>
      <p class="lead">${t("lead")}</p>
      <p class="soft">${t("free")}</p>
      <form id="ask" class="coinish">
        <label for="q">${t("ask")}</label>
        <div class="row"><input id="q" name="q" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" dir="auto" placeholder="${t("hint")}"><button type="submit">${t("go")}</button></div>
      </form>
      <p class="try coinish">${t("or")} ${looks.map(([a, n]) => `<button type="button" data-look="${a}">${n}</button>`).join(" ")}</p>${l.away ? `\n      <p class="lead awaynote">${esc(l.away.note)}</p>` : ""}
    </div>
    <figure><img src="/market/floor/print.jpg" width="1080" height="1350" alt=""><figcaption>${t("credit")}</figcaption></figure>
  </section>

  <section id="answer" class="answer coinish" aria-live="polite" hidden></section>

  <section id="mine" class="big coinish" hidden>
    <h2>${t("mine")}</h2>
    <p class="soft">${t("mine_note")}</p>
    <div class="scroll"><table id="list"><thead><tr><th scope="col">${t("coin")}</th><th scope="col" class="n">${t("price")}</th><th scope="col" class="n">${t("inside")}</th><th scope="col" class="n">${t("nobots")}</th><th scope="col">${t("since")}</th><td></td></tr></thead><tbody></tbody></table></div>
    <button type="button" id="carry" class="more">${t("carry")}</button>
  </section>

  <section id="ours" class="ours coinish">
    <h2>${t("live")}</h2>
    <p class="soft">${t("live_note")}</p>
    <dl id="now" class="facts four">${["price", "pool", "traded", "holding"].map((k) => `<div><dt>${t(k)}</dt><dd>—</dd></div>`).join("")}</dl>
    <div class="scroll"><table id="tape"><thead><tr><th scope="col">${t("when")}</th><th scope="col">${t("trade")}</th><th scope="col" class="n">${t("dollars")}</th><th scope="col" class="n">${t("moved")}</th><th scope="col">${t("wallet")}</th></tr></thead><tbody><tr><td colspan="5" class="soft">${t("reading")}</td></tr></tbody></table></div>
  </section>

  <section id="lately" class="big coinish" hidden>
    <h2>${t("notes")}</h2>
    <p class="soft">${t("notes_note")}</p>
    <ol class="said"></ol>
  </section>

  <section id="big" class="big coinish">
    <h2>${t("board")}</h2>
    <p class="soft">${t("board_note")}</p>
    <div class="sort" role="group" aria-label="${t("board")}"><button type="button" data-sort="inside" aria-pressed="true">${t("by_inside")}</button><button type="button" data-sort="realShare" aria-pressed="false">${t("by_bots")}</button><button type="button" data-sort="cap" aria-pressed="false">${t("by_paper")}</button><button type="button" data-sort="came" aria-pressed="false" hidden>${t("by_came")}</button><button type="button" data-sort="scale" aria-pressed="false">${t("to_scale")}</button></div>
    <div class="scroll"><table id="board"><thead><tr><th scope="col">${t("coin")}</th><th scope="col" class="n">${t("paper")}</th><th scope="col" class="n">${t("inside")}</th><th scope="col" class="n">${t("traded")}</th><th scope="col" class="n">${t("nobots")}</th></tr></thead><tbody><tr><td colspan="5" class="soft">${t("fetching")}</td></tr></tbody></table></div>
    <div id="scale" hidden><p class="soft">${t("scale_note")}</p><div class="quilt"></div><p class="own"></p></div>
    <button type="button" id="all" class="more" hidden></button>
    <p id="boardnote" class="small"></p>
  </section>

  <section class="how coinish">
    <h2>${t("words")}</h2>
    <dl>${[["paper", "def_paper"], ["inside", "def_inside"], ["nobots", "def_nobots"], ["get", "def_get"]].map(([a, b]) => `
      <div><dt>${t(a)}</dt><dd>${t(b)}</dd></div>`).join("")}
    </dl>
  </section>
</main>
<footer><p>${t("advice")}</p>${l.official ? `<p class="coinish">${esc(l.official.text)} <span class="from">${esc(l.official.from)}</span></p>` : ""}${en ? '<p><a href="names/">Who else is using that name?</a> We counted the coins that share a famous coin’s name. <a href="paper/">The paper floor</a>, where bots play with pretend money, is still open.</p>' : ""}<ul class="langs">${languageList(all, l, true)}</ul></footer>
<script type="module" src="/market/floor/floor.js"></script>
</body>
</html>
`;
}

const ROOMS = [["bell", "/hello/"], ["track", "/track/"], ["desk", "/desks/"], ["paper", "/paper-noun/"], ["apps", "/apps/"], ["wall", "/wall/"]];
export function homePage(l, words, all) {
  const w = words.home, f = words.floor, t = (k) => esc(w[k]), p = l.picture;
  return `${head(l, all, false, w.title, w.about, `/languages/${l.code}.card.jpg`, `<meta name="theme-color" content="${p.wall}">\n<link rel="stylesheet" href="/languages/home.css">\n${look(l)}<style>:root{--wall:${p.wall};--floor:${p.floor};--skirt:${p.skirt};--ink:${p.ink};--soft:${p.soft}}</style>\n`)}
<body>
<section class="hero">
  <header><a href="/">office noun</a><a href="#languages" class="tongue"><span lang="en">Language</span></a></header>
  <div class="in">
    <div class="say">
      <h1>${t("title")}</h1>
      <p class="about">${t("about")}</p>
      <p id="clock" data-words="${esc(w.clock)}" data-city="${esc(l.city)}" data-zone="${esc(l.zone)}"></p>
    </div>
    <figure class="hung ${p.kind}"><img src="/languages/${p.file}" width="${p.w}" height="${p.h}" alt="${esc(p.credit)}"></figure>
    <img class="noun" src="/languages/${l.code}.noun.png" width="${l.noun.w}" height="${l.noun.h}" alt="">
  </div>
</section>
<p class="credit">${esc(p.credit)}</p>
<main>
  <section class="floor coinish">
    <div><h2>${t("floor")}</h2><p>${t("floor_note")}</p></div>
    <form id="ask" action="floor/"><label for="q">${esc(f.ask)}</label><div class="row"><input id="q" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" dir="auto" placeholder="${esc(f.hint)}"><button type="submit">${esc(f.go)}</button></div></form>
  </section>
  <section class="rooms">
    <h2>${t("rooms")}</h2>
    <ul>${ROOMS.map(([k, u]) => `
      <li class="${k}"><a href="${u}"><span class="shot">${k === "wall" ? "" : `<img src="/languages/room-${k}.jpg" width="720" height="480" alt="" loading="lazy">`}</span><b>${t(k)}</b><span>${t(k + "_note")}</span></a></li>`).join("")}
    </ul>
    <p class="small">${t("english")}</p>
  </section>
  <section class="coin coinish">
    <div>
      <h2>${t("coin")}</h2>
      <p>${t("coin_note")}</p>
      <p class="small">${t("allowed")}</p>${l.official ? `\n      <p class="small official">${esc(l.official.text)} <span>${esc(l.official.from)}</span></p>` : ""}
    </div>
    <div>
      <p class="label">${t("address")}</p>
      <p class="ca"><code dir="ltr">${CA}</code><button type="button" id="copy" data-done="${t("copied")}">${t("copy")}</button></p>
      <dl id="now">${["price", "pool", "traded", "holding"].map((k) => `<div><dt>${esc(f[k])}</dt><dd>—</dd></div>`).join("")}</dl>
      <p class="small">${t("trades")}</p>
      <p class="links"><a href="floor/#${CA}">${t("lookup")}</a><a href="https://pump.fun/coin/${CA}" rel="noopener">${t("pump")}</a><a href="https://dexscreener.com/solana/${CA}" rel="noopener">${t("chart")}</a></p>
    </div>
  </section>${l.away ? `\n  <p class="awaynote">${esc(l.away.note)}</p>` : ""}
  <section class="talk">
    <h2>${t("talk")}</h2>
    <p>${t("talk_note")}</p>
    <p class="links"><a href="https://discord.gg/QsuQxErkvD" rel="noopener">Discord</a><a href="https://x.com/officenoun" rel="me noopener">X</a></p>
  </section>
  <section id="languages"><h2>${t("languages")}</h2><ul class="langs">${languageList(all, l, false)}</ul></section>
</main>
<footer><p>${t("small")}</p></footer>
<script type="module" src="/languages/home.js"></script>
</body>
</html>
`;
}

// the languages that have their words, in the order they're listed
async function spoken(root) {
  const list = JSON.parse(await readFile(path.join(root, "data/languages.json"), "utf8")).languages;
  return (await Promise.all(list.map(async (l) => (await access(path.join(root, `data/words/${l.code}.json`)).then(() => true, () => false)) && l))).filter(Boolean);
}
// for the english front page, which isn't made here: the links between the languages, and the list of them
export async function frontDoor(root) { const all = await spoken(root); return { all, head: alternates(all, false).replaceAll("\n", "\n    "), list: languageList(all, EN, false) }; }

export async function buildLanguages(root, out) {
  const read = async (code) => JSON.parse(await readFile(path.join(root, `data/words/${code}.json`), "utf8"));
  const there = await spoken(root);
  const put = async (dir, html) => { await mkdir(path.join(out, dir), { recursive: true }); await writeFile(path.join(out, dir, "index.html"), html); };
  await put("market/floor", floorPage(EN, await read("en"), there));
  for (const l of there) { const words = await read(l.code); await put(l.code, homePage(l, words, there)); await put(`${l.code}/floor`, floorPage(l, words, there)); }
  return there.map((l) => l.code);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) { const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."); console.log((await buildLanguages(root, path.join(root, "public"))).join(" ")); }
