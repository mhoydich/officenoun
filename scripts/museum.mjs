// The game entrance and the cat's desk share one application. Give the
// collection a static directory, its own link preview and readable records
// even on clients that don't execute the game modules.
import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { museumGames } from "../public/shelf/editions.js";
import { paperDeck } from "./museum-cards.mjs";

const escape = s => s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");

export function museumEntrance(shell,catalog,site) {
  const shelf = new URL("/shelf/",site);
  const url = new URL("games/",shelf).href;
  const title = "Museum games · 16 free games at Office Noun";
  const description = "Put a Vermeer back together, send letters across Monet’s pond or play a memory game with a friend. Sixteen free games and a daily three-stop tour.";
  const image = new URL("museum.jpg",shelf).href;
  const file = value => new URL(value,shelf).pathname;
  const games = museumGames.map(game => {
    const card = catalog.cards.find(c => c.id === game.art);
    return {...game, url:new URL("#games/" + game.id,shelf).href,
      picture:{title:card.title,maker:card.by,rights:card.rights,source:card.href,image:new URL(card.image,shelf).href}};
  });
  const metadata = {
    "@context":"https://schema.org", "@type":"CollectionPage", name:title, url, description, image,
    publisher:{"@type":"Organization",name:"Office Noun",url:site}, isAccessibleForFree:true,
    mainEntity:{
      "@type":"ItemList",numberOfItems:games.length,
      itemListElement:games.map(g => ({"@type":"ListItem",position:g.number,name:g.title,url:g.url}))
    }
  };
  const cards = games.map(g => {
    const record = catalog.cards.find(c => c.id === g.art);
    return `<article class="print-game">
      <div class="game-print"><img loading="lazy" src="${escape(file(record.image))}" alt="${escape(record.alt)}"></div>
      <div class="game-title"><h2><a href="#games/${g.id}">${escape(g.title)}</a></h2></div>
      <p>${escape(g.line)}</p>
      <a class="static-credit" href="${escape(record.href)}" rel="noreferrer">${escape(record.by)} ↗</a>
    </article>`;
  }).join("\n");
  // Rebase local files, never a fragment, absolute URL, or escaped example.
  const html = shell.replace(/<(?:link|script|a|img)\b[^>]*>/g,tag =>
    tag.replace(/\b(href|src)="(?![#/]|https?:)([^"]+)"/g,(_,attr,name) => attr + '="' + file(name) + '"'))
    .replace(/<title>[^<]+<\/title>/,"<title>" + title + "</title>")
    .replace(/(<meta name="description" content=")[^"]+/, "$1" + description)
    .replace(/(<meta property="og:title" content=")[^"]+/, "$1" + title)
    .replace(/(<meta property="og:image" content=")[^"]+/, "$1" + image)
    .replace(/(<link rel="canonical" href=")[^"]+/, "$1" + url)
    .replace("</head>",() => '  <link rel="alternate" type="application/json" title="Game directory" href="games.json">\n' +
      '  <script type="application/ld+json">' + JSON.stringify(metadata).replaceAll("<","\\u003c") + "</script>\n</head>")
    .replace("<body>",'<body class="museum" data-entrance="games">')
    .replace('data-mode="play" aria-current="page"','data-mode="play"')
    .replace('data-mode="games"','data-mode="games" aria-current="page"')
    .replace(/<span id="title">[^<]+/,'<span id="title">Museum games')
    .replace(/<span id="prompt">[^<]+/,'<span id="prompt">Sixteen pictures, sixteen games. Pick a print or play today’s three.')
    .replace('<div id="desk">','<div id="desk" hidden>')
    .replace(/<section id="museum-tables"[^>]*><\/section>/,() =>
      '<section id="museum-tables" aria-label="Museum games"><a class="deck-link" href="cards/">4 paper games ↗</a><div class="print-rack">' + cards + '</div></section>')
    .replace(/<noscript>[\s\S]*?<\/noscript>/, '<noscript><p>Turn on JavaScript to play. Each maker’s name opens the original record.</p></noscript>');
  if (!html.includes('data-entrance="games"') || !html.includes('class="print-rack"')) throw Error("Check the museum entrance against the shelf markup");
  return {html,games};
}

export async function buildMuseum(dist,site) {
  const shelf = path.join(dist,"shelf");
  const [source,records] = await Promise.all(["index.html","catalog.json"].map(file => readFile(path.join(shelf,file),"utf8")));
  const catalog = JSON.parse(records);
  const {html,games} = museumEntrance(source,catalog,site);
  const directory = path.join(shelf,"games");
  await mkdir(directory,{recursive:true});
  await writeFile(path.join(directory,"index.html"),html);
  await writeFile(path.join(directory,"games.json"),JSON.stringify({version:1,games},null,2)+"\n");
  await mkdir(path.join(directory,"cards"),{recursive:true});
  await writeFile(path.join(directory,"cards","index.html"),paperDeck(catalog,site));
}
