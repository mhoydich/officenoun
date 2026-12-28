import { arena, channelKey, external, mount, showShelf } from "../kit/arena-shelf.js";
import { clockSlot, directions, enter, hop, lines, localFiles, maxHops, otherFolders, perPage, roomCard, route, same } from "./model.js";
import { $, action, choice, copy, createPins, displayCard, node, showSources, status } from "./desk.js";
import { gameAddress } from "./editions.js";
import { createMuseum } from "./games.js";
import { chime, saveSlip, sound } from "./slip.js";

async function localFile(name) {
  // The portable edition carries these same two files inside the document.
  const inline = $("file-" + name);
  if (inline) return JSON.parse(inline.textContent);
  const response = await fetch(new URL(name,import.meta.url), { credentials: "omit" });
  if (!response.ok) throw new Error("The office index is missing. Try reloading this page.");
  return response.json();
}

async function start() {
  const [catalog, lists] = await Promise.all([localFile("catalog.json"), localFile("sources.json")]);
  const isMuseum = document.body.dataset.entrance === "games";
  const initialHash = isMuseum ? "#games" : "#play";
  if (isMuseum) for (const card of catalog.cards) card.image = new URL(card.image,import.meta.url).href;
  const local = id => catalog.cards.find(card => card.id === id);
  const challenges = new Map(catalog.assignments.map(mission => [
    mission, { ...directions(catalog, local(mission.start), mission.goal), found: new Set() }
  ]));
  let view = { mode: "play", key: "" };
  let task = 0, assignment = catalog.assignments[0], trail = [{ card: local(assignment.start) }];
  let room, board, timer, previous, indexed = false, paused = false, audible = false;
  const current = () => trail.at(-1);
  const won = () => current().card.id === assignment?.goal;
  const address = (mode, key) => "#" + mode + (key ? "/" + key : "");
  const speak = (card, count) => { if (audible && !document.hidden) chime(card, trail.length, count); };

  const museum = createMuseum(catalog, speak);
  const pin = createPins(items => museum.pairButton($("pin-pairs"),items));
  const originalTitle = isMuseum ? "Misfiled · Office Noun" : document.title;

  function result() {
    const { distance, ways, found } = challenges.get(assignment);
    const moves = trail.length - 1;
    if (moves > distance) return "Found it in " + count() + ". Can you do it in " + distance + "?";
    return count() + ". " + (ways === 1 ? "You found the shortest route." :
      "You’ve found " + found.size + " of " + ways + " shortest routes.");
  }

  function layOut(mode, key = "", focus = false) {
    clearTimeout(timer);
    if (view.mode === "games") museum.stop();
    if ($("pairs-dialog").open) $("pairs-dialog").close();
    view = { mode, key };
    const games = mode === "games", game = games && gameAddress(key).game;
    document.title = games ? (game?.title || "Museum games") + " · Office Noun" : originalTitle;
    document.body.classList.toggle("museum",games);
    $("arcade-door").hidden = mode !== "play";
    $("all-games").hidden = !game;
    const reading = mode === "read", playing = mode === "play";
    $("desk").hidden = !(playing || reading);
    $("turns").hidden = $("trail").hidden = !playing;
    $("clock").hidden = $("rooms").hidden = !reading;
    $("museum-tables").hidden = !games;
    for (const section of ["board", "sources", "kit"]) $(section).hidden = section !== mode;
    $("read-folder").hidden = !playing || !current().folder;
    if (playing && current().folder) $("to-room").href = address("read", current().folder.key);
    $("hint").hidden = !playing || !assignment || won();
    $("switch").hidden = !playing;
    $("switch").textContent = current().folder ? "Play the Office trails" : "Change challenge";
    $("channel").hidden = !["board", "play", "read"].includes(mode);
    $("title").textContent = { games: game?.title || "Museum games", play: "Misfiled", read: "Reading room", board: "Pinboard", sources: "Sources", kit: "Shelf kit" }[mode];
    $("prompt").textContent = {
      games: game?.rules || "Sixteen pictures, sixteen games. Pick a print or play today’s three.",
      play: won() ? result()
        : assignment?.prompt || "One object, different folders. Pick a label to see what’s beside it.",
      read: "One picture or passage, changing on the minute.",
      board: key ? "A public channel on Are.na. Contributions happen there." : "A place for the things you find on your way.",
      sources: "Where the pictures came from and what we’ve been reading.",
      kit: "Borrow the shelf for your own site."
    }[mode];
    for (const link of document.querySelectorAll("[data-mode]")) {
      if (link.dataset.mode === mode) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
      if (link.dataset.mode === "play") link.href = address("play", trail[0].folder?.key);
      if (link.dataset.mode === "read") link.href = address("read", room?.folder?.key);
    }
    const hash = address(mode, key);
    if (location.hash !== hash && (location.hash || hash !== initialHash)) history.replaceState(null, "", hash);
    status();
    if (focus) {
      $("title").parentElement.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
  }

  function count() {
    return (trail.length - 1) + (trail.length === 2 ? " hop" : " hops");
  }
  function paint(card, folder, number, size) {
    displayCard(card, folder, number, size);
    pin(card);
    if (card.rights) $("position").textContent = "No. " + String(catalog.cards.indexOf(card) + 1).padStart(2, "0") + " / " + catalog.cards.length;
  }
  function replaceTrail(next, mission = null, focus = true) {
    ++task;
    if (trail.length > 1) previous = { trail, assignment };
    assignment = mission;
    trail = next;
    $("restore").hidden = !previous;
    if (previous) $("restore").textContent = "Return to “" + previous.trail.at(-1).card.title + "”";
    play(focus);
  }
  function reset(mission) {
    replaceTrail([{ card: local(mission.start) }], mission);
  }
  function play(focus = false, moving = false) {
    const { folder, page, card } = current();
    const challenge = challenges.get(assignment);
    if (won()) museum.mark("misfiled");
    if (won() && trail.length - 1 === challenge.distance) {
      challenge.found.add(trail.map(step => step.card.id).join("/"));
    }
    layOut("play", trail[0].folder?.key, focus);
    paint(card, folder, page && (page.number - 1) * perPage + page.slots.findIndex(item => item && same(item, card)) + 1, page?.total);
    $("undo").disabled = trail.length === 1;
    $("reset").disabled = trail.length === 1 && !folder;
    $("hop-count").textContent = count();
    $("crumbs").replaceChildren();
    if (trail.length > 3) $("crumbs").append("… ");
    trail.slice(-3).forEach(({ card }, i) => {
      if (i) $("crumbs").append(node("span", "→"));
      const chars = Array.from(card.title);
      $("crumbs").append(chars.length > 26 ? chars.slice(0, 23).join("") + "…" : card.title);
    });
    $("choices").replaceChildren();
    $("more").hidden = $("skip").hidden = true;
    $("question").textContent = "Where else is this filed?";
    if (won() || trail.length > maxHops) {
      $("question").textContent = won() ? "Destination reached" : "Your trail slip is full";
      $("choices").append(choice("Collect your trail slip", openSlip));
      if (won() && challenge.found.size < challenge.ways) {
        const label = challenge.found.size ? "Find another route" : "Try for " + challenge.distance + " hops";
        $("choices").append(choice(label, () => reset(assignment)));
      }
      $("choices").append(choice("Pick another trail", () => $("jobs").showModal()));
    } else if (folder) {
      $("skip").hidden = page.items.length === 1 && !page.more && page.number === 1;
      folders(1, moving);
    } else {
      const back = trail.at(-2)?.card.id;
      const options = localFiles(catalog, card).sort((a, b) => Number(a.card.id === back) - Number(b.card.id === back));
      for (const option of options) {
        const returns = option.card.id === back;
        $("choices").append(choice(option.title, () => {
          if (returns) return undo();
          trail = hop(trail, option.title, { card: option.card });
          stepped();
        }, returns ? "Back one step" : "", returns));
      }
    }
  }

  function stepped() {
    ++task;
    play(false, true);
    if (!current().folder) speak(current().card, localFiles(catalog, current().card).length);
    $("card-name").focus({ preventScroll: true });
    if ($("picture").getBoundingClientRect().top < 0) $("desk").scrollIntoView({ block: "start" });
  }
  function undo() {
    if (trail.length > 1) { trail.pop(); stepped(); }
  }

  async function folders(number = 1, moving = false) {
    const token = ++task, { folder, card } = current();
    $("choices").replaceChildren(node("p", "Looking for other folders…", "fine"));
    $("more").hidden = true;
    try {
      const page = await otherFolders(arena, folder, card, number);
      if (token !== task) return;
      if (moving) speak(card, page.total);
      if (!page.items.length) {
        $("choices").replaceChildren(node("p", "No other folders on this page. Try another card.", "fine"));
      }
      function draw(offset) {
        if (page.items.length) $("choices").replaceChildren(...page.items.slice(offset, offset + 3).map(next =>
          choice(next.title, () => changeCard(next), next.by)));
        $("more").hidden = offset + 3 >= page.items.length && !offset && !page.more && number === 1;
        const again = offset + 3 >= page.items.length && !page.more;
        $("more").textContent = again ? "First folders" : "More folders";
        $("more").onclick = () => {
          if (offset + 3 < page.items.length) draw(offset + 3);
          else if (again && number === 1) draw(0);
          else folders(again ? 1 : number + 1);
        };
      }
      draw(0);
    } catch (error) {
      if (token === task) $("choices").replaceChildren(node("p", error.message), action("Retry", () => folders(number)));
    }
  }

  async function changeCard(next) {
    const token = ++task;
    const { card, folder, page } = current();
    status(next ? "Opening the next folder…" : "Finding another card…");
    try {
      if (next) {
        const arrived = await enter(arena, next, card);
        if (token !== task) return;
        trail = hop(trail, next.title, arrived);
      } else {
        const after = page.items.slice(page.items.indexOf(card) + 1).find(item => !same(item, card));
        const state = after ? { folder, page, card: after } : await enter(arena, folder, card, page.more ? page.number + 1 : 1);
        if (token !== task) return;
        // Browsing in a folder isn't a hop. Keep the file name on this line of the slip.
        trail = [...trail.slice(0, -1), { ...state, via: current().via }];
      }
      stepped();
    } catch (error) {
      if (token === task) { status(error.message, true); folders(); }
    }
  }

  function localMinute(time) {
    const slot = clockSlot(time, catalog.cards.length);
    return { card: catalog.cards[slot.index], slot };
  }
  function clock() {
    clearTimeout(timer);
    if (view.mode !== "read" || document.hidden) return;
    const time = Date.now();
    const seconds = 60 - Math.floor(time / 1000) % 60;
    $("left").textContent = paused ? "Paused" : seconds + "s";
    $("hold").textContent = paused ? "Rejoin clock" : "Pause";
    if (paused) return;
    $("progress").value = 60 - seconds;
    if (room.minute !== Math.floor(time / 60000)) {
      openView("read", view.key, false, true);
      return;
    }
    timer = setTimeout(clock, 1010 - time % 1000);
  }

  function read(focus) {
    layOut("read", room.folder?.key, focus);
    const { folder, card, slot } = room;
    paint(card, folder, slot.index + 1, folder?.size);
    $("home-room").hidden = !folder;
    $("room-note").textContent = folder ? "From " + folder.title + " · " + folder.by : "From the Office collection";
    clock();
  }

  function renderBoard(focus) {
    layOut("board", board?.folder.key, focus);
    $("board-head").hidden = !board && !lists.board.channel;
    $("local-board").hidden = !!board;
    $("remote-board").hidden = $("board-link").hidden = !board;
    $("office-board").hidden = !lists.board.channel;
    if (!board) {
      $("community").replaceChildren();
      museum.pairButton($("channel-pairs"),[]);
      return;
    }
    const { folder, page } = board;
    $("read-board").href = address("read", folder.key);
    $("play-board").href = address("play", folder.key);
    const invitation = folder.open ? "Add a block on Are.na ↗" : "View on Are.na ↗";
    $("contribute").replaceChildren(folder.open ? "Pin your own work or a credited link. " : "Only collaborators can add to this channel. ", external(invitation, folder.href));
    museum.pairButton($("channel-pairs"),page.items,folder);
    showShelf($("community"), folder, page.items);
    $("earlier").disabled = page.number === 1;
    $("later").disabled = !page.more;
  }

  // Commit a new view only after it has usable data. Late responses cannot
  // replace the current card, clock, or board after a newer action.
  async function openView(mode, key = "", focus = true, fresh = false, pageNumber = 1) {
    const token = ++task;
    clearTimeout(timer);
    if (mode === "games") {
      if (key === "misfiled") return reset(catalog.assignments[0]);
      const fromGame = view.mode === "games" && !!view.key;
      layOut(mode,key,focus);
      return museum.open(key,fromGame);
    }
    if (key && mode !== "sources") status("Opening " + key + " on Are.na…");
    try {
      if (mode === "play" && (fresh || key !== (trail[0].folder?.key || ""))) {
        if (!key) return reset(catalog.assignments[0]);
        const folder = await arena.channel(key);
        if (token !== task) return;
        const state = await enter(arena, folder);
        if (token !== task) return;
        return replaceTrail([state], null, focus);
      }
      if (mode === "play") play(focus);
      else if (mode === "read") {
        const folder = key ? await arena.channel(key) : null;
        if (token !== task) return;
        const at = Date.now();
        const next = folder ? await roomCard(arena, folder, at) : localMinute(at);
        if (token !== task) return;
        room = { ...next, minute: Math.floor(at / 60000) };
        paused = false;
        read(focus);
        if (!focus) speak(room.card);
      } else if (mode === "board") {
        const folder = key ? await arena.channel(key) : null;
        if (token !== task) return;
        const page = folder ? await arena.contents(folder.key, pageNumber) : null;
        if (token !== task) return;
        board = folder ? { folder, page } : null;
        renderBoard(focus);
      } else {
        if (mode === "sources" && !indexed) {
          showSources(catalog, lists, card => replaceTrail([{ card }]));
          indexed = true;
        }
        if (mode === "sources") {
          $("picture-index").hidden = !!key;
          $("reading-lists").hidden = key !== "lists";
          $("collection-guide").hidden = key !== "guide";
          for (const link of document.querySelectorAll("[data-source]")) {
            if (link.dataset.source === key) link.setAttribute("aria-current", "page");
            else link.removeAttribute("aria-current");
          }
        }
        layOut(mode, key, focus);
      }
    } catch (error) {
      if (token !== task) return;
      history.replaceState(null, "", address(view.mode, view.key));
      if (view.mode === "read") {
        if (!focus) paused = true;
        clock();
      } else if (view.mode === "play" && current().folder) folders();
      status(error.message, true);
      if (key) $("notice").append(action("Retry", () => openView(mode, key, true, true, pageNumber)));
    }
  }

  function onAddress(initial = false) {
    if (location.hash === "#workspace") return;
    try {
      const { mode, key } = route(location.hash || initialHash);
      openView(mode, key, !initial);
    } catch (error) {
      history.replaceState(null, "", address(view.mode, view.key));
      status(error.message, true);
    }
  }

  function openSlip() {
    const rows = lines(trail);
    const label = (won() ? "Destination reached" : "A walk through the files") + " · " + count();
    $("receipt-status").textContent = "";
    $("summary").textContent = label;
    $("stops").replaceChildren(...rows.map(row => {
      const li = node("li");
      li.append(node("span", row.file), external(row.title + " ↗", row.url), node("div", row.credit, "fine"));
      return li;
    }));
    const report = text => { $("receipt-status").textContent = text; };
    $("save").onclick = async () => {
      try { await saveSlip(rows, label); }
      catch { report("Couldn’t make the image. Copy the trail with sources instead."); }
    };
    $("copy-slip").onclick = () => copy(["Misfiled · Office Noun", label, ...rows.map(row =>
      [row.step + " / " + row.file, row.title, row.credit, row.url].filter(Boolean).join("\n"))].join("\n\n"), report);
    $("receipt").showModal();
  }

  function share() {
    const hash = address(view.mode, view.key);
    // A filesystem URL contains an owner's path and is no use to a second reader.
    if (location.protocol === "file:") return copy("Open the same Misfiled file with " + hash + " at the end of its address.");
    return copy(new URL("/shelf/" + hash, location.origin).href);
  }

  function load(key) {
    $("picker").close();
    openView(view.mode, key, true, true);
  }
  $("channel").onclick = () => {
    $("replace").hidden = view.mode !== "play" || trail.length < 2;
    $("channel-error").textContent = "";
    $("slug").value = view.key;
    $("local").textContent = view.mode === "board" ? "Open my board" : "Back to the Office collection";
    $("picker").showModal();
    $("slug").select();
  };
  $("load").onsubmit = event => {
    event.preventDefault();
    try { load(channelKey($("slug").value)); }
    catch (error) { $("channel-error").textContent = error.message; $("slug").focus(); }
  };
  $("example").onclick = () => load("arena-influences");
  $("local").onclick = () => load("");
  $("slip").onclick = openSlip;
  $("skip").onclick = () => changeCard();
  $("undo").onclick = undo;
  $("reset").onclick = () => {
    if (!current().folder) {
      if (assignment) return reset(assignment);
      return replaceTrail([trail[0]]);
    }
    openView("play", trail[0].folder.key, false, true);
  };
  $("hint").onclick = () => status("Look in “" + directions(catalog, current().card, assignment.goal).first + "”.");
  $("switch").onclick = () => $("jobs").showModal();
  $("restore").onclick = () => {
    $("jobs").close();
    const saved = previous;
    previous = undefined;
    replaceTrail(saved.trail, saved.assignment);
  };
  for (const mission of catalog.assignments) {
    $("missions").append(choice(mission.prompt, () => { $("jobs").close(); reset(mission); }));
  }
  $("hold").onclick = () => { ++task; paused = !paused; clock(); };
  $("share").onclick = $("board-link").onclick = share;
  $("home-room").onclick = () => openView("read");
  $("follow").onclick = () => {
    const { folder, card, page } = room;
    replaceTrail([{ folder, card, page }]);
  };
  $("your-board").onclick = () => openView("board");
  $("office-board").onclick = () => openView("board", String(lists.board.channel));
  $("earlier").onclick = () => openView("board", view.key, true, false, board.page.number - 1);
  $("later").onclick = () => openView("board", view.key, true, false, board.page.number + 1);
  $("copy-kit").onclick = () => copy($("snippet").textContent);
  $("demo").onclick = async () => {
    $("demo").disabled = true;
    try { await mount($("demo-shelf")); }
    finally { $("demo").disabled = false; }
  };
  if (window.AudioContext) {
    $("audio").hidden = false;
    $("audio").onclick = async () => {
      $("audio").disabled = true;
      try {
        await sound(!audible);
        audible = !audible;
        $("audio").setAttribute("aria-pressed", String(audible));
        $("audio").querySelector("span").textContent = audible ? "Sound on" : "Sound off";
        speak(view.mode === "read" ? room.card : current().card);
      } catch { status("Sound isn’t available in this browser.", true); }
      finally { $("audio").disabled = false; }
    };
  }
  for (const button of document.querySelectorAll("[data-close]")) button.onclick = () => button.closest("dialog").close();
  $("lightbox").addEventListener("close", event => {
    if (!event.currentTarget.open) $("large").replaceChildren();
  });
  document.addEventListener("visibilitychange", clock);
  window.addEventListener("hashchange", () => onAddress());
  document.querySelector(".skip").onclick = event => {
    event.preventDefault();
    $("workspace").focus();
  };
  if (location.protocol === "file:") {
    $("share").textContent = "Copy room directions";
    $("board-link").textContent = "Copy board directions";
  }
  const incoming = location.hash;
  if (isMuseum) openView("games","",false);
  else play();
  if (incoming) {
    history.replaceState(null, "", incoming);
    onAddress(true);
  }
}

start().catch(error => status("The desk couldn’t open. " + error.message, true));
