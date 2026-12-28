import { external } from "../kit/arena-shelf.js";
import { $, action, copy, node, pad } from "./desk.js";
import { gameAddress, gameRandom, museumDay, museumGames, museumTour, pairLabels } from "./editions.js";
import { box, gameLink, plate, printedIcon } from "./museum-ui.js";
import { galleryTables } from "./gallery.js";
import { puzzleTables } from "./puzzles.js";
import { actionTables } from "./action.js";
import { souvenir } from "./souvenir.js";

export function createMuseum(catalog, speak) {
  const root = $("museum-tables");
  const art = id => catalog.cards.find(card => card.id === id);
  const tables = {...galleryTables,...puzzleTables,...actionTables};
  const stamps = new Set(), played = new Set();
  let current, filter = "All", last;
  const href = (game, seed) => "#games/" + game.id + (seed && game.id !== "misfiled" ? "/" + seed : "");

  function stop() {
    current?.abort();
    current = null;
    root.replaceChildren();
  }

  function mark(id, seed) {
    stamps.add(id);
    if (seed === museumDay()) played.add(id + "/" + seed);
  }

  function saveTicket() {
    const save = action("Save stamps ↓", async () => {
      save.disabled = true;
      try { await souvenir(art,new Set(stamps)); }
      catch { save.textContent = "Couldn’t save. Try again"; }
      finally { save.disabled = false; }
    },"outline");
    save.title = "Download your stamp sheet as a PNG";
    return save;
  }

  function cover(game) {
    const a = gameLink("",href(game),"print-game tone-" + game.number%4);
    a.dataset.id = game.id;
    const img = plate(art(game.art),"");
    img.loading = game.number <= 4 ? "eager" : "lazy";
    const picture = box("game-print",img,box("game-icon",printedIcon(game.number)));
    if (stamps.has(game.id)) picture.append(node("span","Played","rubber"));
    a.append(picture,box("game-title",node("h2",game.title),node("span","↗")),
      node("p",game.line),box("game-category",node("span",game.group + (game.duet ? " · 1–2 players" : "")),
        node("span",pad(game.number))));
    return a;
  }

  function library(returnFromGame) {
    const today = museumDay(), tour = museumTour(today);
    const tourCard = node("section","","admission");
    tourCard.setAttribute("aria-label","Today’s three games");
    const count = tour.filter(game => played.has(game.id + "/" + today)).length;
    const intro = box("ticket-head", node("div","Admission · " + new Date(today*86400000).toLocaleDateString("en",{
      month:"short",day:"numeric",timeZone:"UTC"
    }),"eyebrow"), node("h2","Today’s tour"),node("p",count === 3 ? "All three stamped." : count + " of 3 · No timer"));
    tourCard.append(intro);
    tour.forEach((game,i) => {
      const link = gameLink("",href(game,today),"ticket-stop");
      const done = played.has(game.id + "/" + today);
      link.append(plate(art(game.art),""),box("",node("small",done ? "✓ Stamped" : "Stop " + (i+1)),node("strong",game.title)));
      tourCard.append(link);
    });

    const nav = node("div","","game-filter");
    nav.setAttribute("role","group");
    nav.setAttribute("aria-label","Find a game");
    const grid = box("print-rack");
    function filterRack() {
      const group = museumGames.filter(g => filter === "All" || g.group === filter || (filter === "For two" && g.duet));
      for (const b of nav.children) b.setAttribute("aria-pressed",String(b.dataset.filter === filter));
      grid.replaceChildren(...group.map(cover));
    }
    for (const label of ["All","Look","Solve","Memory","Action","For two"]) {
      const b = action(label + (label === "All" ? " 16" : ""),() => { filter = label; filterRack(); },"filter-tab");
      b.dataset.filter = label;
      nav.append(b);
    }
    filterRack();
    const tally = node("span",stamps.size + " / 16 stamped","stamp-total");
    const portable = location.protocol === "file:";
    const cards = gameLink(portable ? "Paper deck online ↗" : "4 paper games ↗",
      (portable ? "https://officenoun.xyz" : "") + "/shelf/games/cards/","deck-link");
    const picks = box("rack-tools",nav,box("rack-extras",cards,tally));
    const bottom = box("collect-note",node("p","Your stamps stay here until you reload or close this tab. The tour changes at midnight UTC."));
    if (stamps.size) bottom.append(saveTicket());
    root.append(tourCard,picks,grid,bottom);
    if (returnFromGame && last) {
      const card = [...grid.children].find(a => a.dataset.id === last);
      if (card && card.getBoundingClientRect().bottom > innerHeight) {
        card.focus({preventScroll:true});
        card.scrollIntoView({block:"center"});
      }
    }
  }

  function open(key,returnFromGame = false) {
    stop();
    const {game,seed} = gameAddress(key);
    if (!game) return library(returnFromGame);
    last = game.id;
    const today = museumDay();
    const lifecycle = current = new AbortController();
    const {signal} = lifecycle;
    const rng = gameRandom(game.id,seed);
    const score = node("strong","","score");
    const meter = box("meter",node("span",pad(game.number) + " / " + game.group,"eyebrow"),score);
    const body = box("game-body");
    body.dataset.game = game.id;
    const bar = box("lever-bar");
    const note = node("p","","callout");
    note.setAttribute("role","status");
    const board = box("game-board",meter,body,note,bar);
    const award = box("award");
    award.hidden = true;
    const stand = box("exhibit");
    const controls = box("ticket-controls");
    const card = box("game-card",controls,stand);
    if (game.id === "double-take") {
      const more = node("p","","make-deck");
      more.append("Make a set from ",gameLink("your pins","#board")," or ",
        gameLink("Are.na titles","#board/arena-influences"),". The second link loads a public channel.");
      card.append(more);
    }
    const report = node("p","","fine");
    report.setAttribute("role","status");
    const share = action("Copy deal link",() => {
      const path = "/shelf/" + href(game,seed);
      const host = location.protocol === "file:" ? "https://officenoun.xyz" : location.origin;
      copy(new URL(path,host).href,message => { report.textContent = message; });
    },"text");
    const restart = action("Restart",() => {
      open(key);
      $("title").parentElement.focus({preventScroll:true});
      window.scrollTo(0,0);
    },"text");
    const another = gameLink("New deal ↗",href(game,seed === 999999999 ? 1 : seed+1),"text");
    controls.append(node("div",(seed === today ? "Today · " : "") + "Deal " + seed,"eyebrow"),
      box("control-row",restart,another,share),report);
    root.append(box("station",box("play-side",board,award),card));
    function exhibit(id) {
      const item = art(id);
      stand.replaceChildren(plate(item),node("h2",item.title),node("p",item.note),
        box("label-credit",external(item.by + " ↗",item.href),node("span",item.date + " · " + item.rights)));
    }
    exhibit(game.art);
    const on = (target,type,fn) => target.addEventListener(type,fn,{signal});
    const keys = handle => on(document,"keydown",event => {
      if (event.defaultPrevented || event.metaKey || event.altKey || event.ctrlKey ||
        event.target.closest("input,select,textarea,dialog,[contenteditable]")) return;
      if (handle(event.key,event) === true) event.preventDefault();
    });
    function finish(title, message, id = game.art) {
      if (signal.aborted) return;
      lifecycle.abort();
      mark(game.id,seed);
      speak(art(id),3);
      exhibit(id);
      bar.hidden = true;
      body.inert = true;
      note.textContent = "";
      award.hidden = false;
      const h = node("h2",title);
      h.tabIndex = -1;
      const tour = museumTour(today);
      const nextStop = seed === today && tour.includes(game) && tour.find(g => !played.has(g.id + "/" + today));
      const more = museumGames.slice(game.number).concat(museumGames.slice(0,game.number-1));
      const next = nextStop || more.find(g => !stamps.has(g.id)) || more[0];
      const tourDone = seed === today && tour.includes(game) && !nextStop;
      const what = nextStop ? "Next stop" : "Play";
      const proceed = gameLink(what + " · " + next.title + " →",href(next,today),"solid");
      const again = action("Play again",() => restart.click(),"text");
      const marks = node("div",tourDone ? "Tour complete" : "Stamped · " + stamps.size + " of 16","eyebrow");
      award.append(marks,h,node("p",message),box("award-tools",proceed,again,saveTicket()));
      h.focus({preventScroll:true});
      if (award.getBoundingClientRect().bottom > innerHeight || award.getBoundingClientRect().top < 0) {
        award.scrollIntoView({block:"nearest"});
      }
    }
    tables[game.id]({
      art, ids:catalog.cards.map(c => c.id), rng, body, bar, keys, on, signal, exhibit, finish,
      score:message => { score.textContent = message; },
      say:message => { note.textContent = message; },
      ping:(id = game.art) => speak(art(id),1)
    });
  }
  function pairButton(button,items,folder) {
    const labels = pairLabels(items);
    button.hidden = labels.length < 3;
    button.onclick = null;
    if (button.hidden) return;
    button.onclick = () => {
      const dialog = $("pairs-dialog");
      const amount = Math.min(labels.length,6);
      const source = folder ? "From " + folder.title : "From your pins";
      $("pairs-about").textContent = source + ". Match " + amount + " pairs of short labels.";
      const rack = $("pairs-table");
      function deal() {
        const score = node("strong","","score");
        const body = box("game-body"), bar = box("lever-bar");
        const message = node("p","","callout");
        message.setAttribute("role","status");
        rack.replaceChildren(box("game-board",box("meter",node("span","Double Take","eyebrow"),score),body,message,bar));
        tables["double-take"]({
          labels:true, art:i => labels[i], ids:labels.map((_,i) => i),
          rng:Math.random, body, bar,
          score:words => { score.textContent = words; },
          say:words => { message.textContent = words; },
          ping:() => speak(art("cats"),2),
          finish:(title,words) => {
            mark("double-take");
            body.inert = true;
            message.textContent = title + ". " + words;
            const again = action("Deal again",() => { deal(); rack.querySelector("button").focus(); },"solid");
            bar.replaceChildren(again,action("Back to board",() => dialog.close(),"text"));
            again.focus({preventScroll:true});
          }
        });
      }
      deal();
      dialog.onclose = () => {
        // The close event is queued. A new deal may already be on the table.
        if (dialog.open) return;
        rack.replaceChildren();
        $("pairs-about").textContent = "";
        dialog.onclose = null;
      };
      dialog.showModal();
    };
  }

  return {open,stop,mark,pairButton};
}
