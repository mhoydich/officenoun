import { museumGames } from "../public/shelf/editions.js";
import { qr } from "../public/useful/qr.js";

// The permanent exhibit numbers give the cut-outs stable letters. A file's
// two copies always carry the same number, even on a monochrome printer.
const names = {
  socks:"Socks", milk:"The Milkmaid", cats:"The Cats", pond:"Water Lilies",
  lamp:"Wisteria", cactus:"Night bloom", pup:"Sleeping Puppy", cube:"Corner office",
  bronze:"Bronze cat", pens:"Two lamps", oval:"Oval Office", tiger:"Tiger pillow",
  mug:"Coffee break", plant:"Houseplant", after:"Lights out", neon:"Galaxy"
};
const esc = text => String(text).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
const label = i => String.fromCharCode(65+i);
const rules = [
  ["Round Trip","1 or more","Make a loop of all 16 prints, starting at Socks. Match a label at every join, even where the ends meet. Rearrange freely."],
  ["End of the Line","2 players","Lay all prints face up. Start a line with one at random. Take turns matching either end. No swaps. Last to play wins."],
  ["Fresh Ink","2 or more","Show six prints. Secretly pick two that share no label. Invent a label for both. Friends get one guess at the pair. Aim for three in a row."],
  ["Art Heist","2 or more","Study a 3 × 3 grid. Look away. A friend hides one and swaps two. Name the missing print and the pair for a point each. Two turns each. High score wins."]
];

function code(url) {
  const grid = qr(url);
  let d = "";
  grid.forEach((row,y) => row.forEach((on,x) => { if (on) d += "M"+x+" "+y+"h1v1h-1Z"; }));
  return `<svg class="qr" aria-hidden="true" viewBox="-4 -4 ${grid.length+8} ${grid.length+8}" shape-rendering="crispEdges"><path d="${d}"/></svg>`;
}

export function paperDeck(catalog,site) {
  const games = new URL("/shelf/games/",site).href, url = games+"cards/";
  const order = museumGames.map(game => game.art);
  const prints = order.map((id,i) => {
    const item = catalog.cards.find(c => c.id === id);
    const links = catalog.files.map(({title,pair},j) => {
      if (!pair.includes(id)) return "";
      const neighbor = label(order.indexOf(pair.find(key => key !== id)));
      return `<li data-to="${neighbor}"><b>${String(j+1).padStart(2,"0")}</b><span>${esc(title)}</span></li>`;
    }).join("");
    const src = new URL(item.image,new URL("/shelf/",site)).pathname;
    return `<article class="paper-card" data-letter="${label(i)}">
      <div class="card-name"><b>${label(i)}</b><h3>${esc(names[id])}</h3></div>
      <img src="${esc(src)}" width="320" height="200" alt="${esc(item.alt)}">
      <a class="maker" href="${esc(item.href)}" rel="noreferrer" title="${esc(item.title+" · "+item.credit+" · "+item.rights)}">${esc(item.by)}</a>
      <ul>${links}</ul>
    </article>`;
  });
  function sheet(n) {
    const dest = n === 0 ? url : games;
    const instruction = rules.slice(2*n,2*n+2).map(([name,players,text]) =>
      `<section class="rule"><span>${players}</span><h3>${name}</h3><p>${text}</p></section>`).join("");
    return `<section class="sheet">
      <header><h2>Office Noun · Museum cards</h2><span>Sheet ${n+1} / 2 · Cut along the lines</span></header>
      <div class="paper-grid">${prints.slice(n*8,n*8+8).join("\n")}
        <article class="directions">
          ${instruction}
          <a class="scan" href="${esc(dest)}">${code(dest)}<span>${n === 0 ? "Play Round Trip" : "16 more games"}<small>${esc(new URL(dest).host)}<br>${esc(new URL(dest).pathname)}</small></span></a>
        </article>
      </div>
      <footer><span>Match the same number or phrase on two cards.</span><a href="${esc(new URL("/shelf/#sources",site).href)}">Credits · officenoun.xyz/shelf/#sources</a></footer>
    </section>`;
  }
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="referrer" content="no-referrer">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'">
  <title>Museum cards · Four paper games at Office Noun</title>
  <meta name="description" content="Bring 16 pictures together in a loop. Play Round Trip here or print a deck for four games at the table. Two sheets, single sided.">
  <link rel="canonical" href="${esc(url)}">
  <meta property="og:title" content="Museum cards · Office Noun">
  <meta property="og:image" content="${esc(new URL("/shelf/museum.jpg",site).href)}">
  <link rel="icon" href="/noun.svg">
  <link rel="stylesheet" href="/shelf/shelf.css">
  <link rel="stylesheet" href="/shelf/cards.css">
  <script type="module" src="/shelf/cards.js"></script>
</head>
<body>
  <a class="skip screen" href="#table">Skip to the printable deck</a>
  <header class="mast screen"><div class="width">
    <a class="brand" href="/"><img src="/noun.svg" alt="" width="34" height="34">Office Noun</a>
    <a class="plain" href="/shelf/games/">← Museum games</a>
  </div></header>
  <main class="width">
    <div class="heading screen">
      <div><h1>Museum cards<i>.</i></h1>
      <p>One deck, four games. <a href="#table">See the cards and rules ↓</a></p></div>
      <a class="solid download" href="/shelf/museum-cards.pdf" download="Office-Noun-Museum-Cards.pdf">Get PDF ↓</a>
    </div>
    <section class="round screen" aria-labelledby="game-name" hidden>
      <div class="round-title"><div class="eyebrow">Game 01 · Solo or together</div>
        <h2 id="game-name">Round Trip</h2>
        <p>Follow matching labels through all 16 pictures. Your last card must connect back to Socks.</p>
      </div>
      <div id="tiles" role="group" aria-label="Choose a highlighted picture"></div>
      <div class="drawer">
        <div id="progress"><span id="position"></span><span id="found"></span></div>
        <h3 id="current" aria-live="polite" aria-atomic="true"></h3>
        <div id="moves" role="group" aria-label="Matching labels"></div>
        <p id="message" role="status"></p>
        <div class="buttons"><button type="button" id="undo" class="outline">Undo</button>
          <button type="button" id="hint" class="text">Hint</button>
          <button type="button" id="restart" class="text">Start over</button></div>
      </div>
      <details id="solutions" hidden><summary>My loops this visit</summary>
        <p>A loop counts once in either direction. Save the letters before reloading.</p><ol></ol>
      </details>
    </section>
    <section class="screen guide" id="table">
      <div><div class="eyebrow">Two sheets · 16 prints · 2 rule cards</div>
      <h2>At the table</h2>
      <p>Print in portrait on one side of Letter or A4 paper. Turn off browser headers and footers. Cut along the dotted lines. Each picture matches three others, even in black and white.</p>
      <div class="paper-actions"><button id="print" class="solid" hidden>Print two sheets</button>
        <a class="text" href="/shelf/museum-cards.pdf" download="Office-Noun-Museum-Cards.pdf">Download Letter PDF ↓</a></div></div>
      <p class="sample">Try <b>A</b> beside <b>B</b>. Socks and Vermeer’s milkmaid both sit in file 03, <em>By the window</em>.</p>
    </section>
    <div class="screen game-list">${rules.map(([name,players,text]) =>
      `<article><div class="eyebrow">${players}</div><h3>${name}</h3><p>${text}</p></article>`).join("")}</div>
    ${sheet(0)}
    ${sheet(1)}
    <div class="screen end"><a href="/shelf/#sources">All picture credits ↗</a><a href="/shelf/games/">Play the 16 museum games →</a></div>
  </main>
</body>
</html>\n`;
}
