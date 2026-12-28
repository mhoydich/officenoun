import { node, action } from "./desk.js";
import { mix } from "./editions.js";
import { printTiles, oneSwap, connectedPaint, paintTip, paintRegion, paintDeal, mailRoom, mailRoute, slideMail, slideNames, squares, lampDeal, lampLit, poweredTiles, turnWire } from "./boards.js";
import { box, keyButton, plate, repaint, units } from "./museum-ui.js";

function cutRoom({art,rng,body,bar,say,score,ping,finish,exhibit}) {
  const id = mix(["milk","pond","lamp","cactus","tiger","oval","socks","neon","plant","mug"],rng)[0];
  const card = art(id), tiles = printTiles(rng);
  const frame = box("puzzle-frame");
  const preview = plate(card);
  const board = box("swap-board");
  const moves = [];
  let held = null, hints = 0;
  const undo = action("Undo",() => {
    const [a,b] = moves.pop();
    swap(a,b);
    say("Last swap reversed.");
  },"outline");
  const peek = action("Peek",() => {
    preview.hidden = !preview.hidden;
    board.hidden = !preview.hidden;
    peek.setAttribute("aria-pressed",String(!preview.hidden));
    peek.textContent = preview.hidden ? "Peek" : "Back to tiles";
    hint.disabled = !preview.hidden;
  },"outline");
  const hint = action("Hint",() => {
    const [a,b] = oneSwap(tiles);
    hints++;
    held = a;
    draw();
    say("The piece for " + (a+1) + " is in slot " + (b+1) + ". Tap " + (b+1) + " to swap.");
  },"text");
  function swap(a,b) {
    [tiles[a],tiles[b]] = [tiles[b],tiles[a]];
    held = null;
    draw();
  }
  function select(i) {
    if (held === null || held === i) {
      held = held === i ? null : i;
      say(held === null ? "Selection cleared." : "Slot " + (held+1) + " selected. Pick a second piece.");
      return draw();
    }
    moves.push([held,i]);
    swap(held,i);
    ping(id);
    if (!oneSwap(tiles)) finish("Back in one piece",units(moves.length,"swap") + " · " + units(hints,"hint") + ". “" + card.title + "” is ready to hang.",id);
    else say("Pieces swapped.");
  }
  function draw() {
    score(tiles.filter((v,i) => v === i).length + " / 9 in place · " + units(moves.length,"swap"));
    undo.disabled = !moves.length;
    repaint(board,tiles.map((tile,i) => {
      const img = plate(card,"");
      img.style.left = -(tile%3)*100 + "%";
      img.style.top = -Math.floor(tile/3)*100 + "%";
      const b = keyButton("Slot " + (i+1) + (tile === i ? ", correct" : ", out of place"),
        () => select(i),"swap-tile" + (tile === i ? " fitted" : ""),img,node("span",String(i+1)));
      b.setAttribute("aria-pressed",String(held === i));
      return b;
    }));
  }
  exhibit(id);
  preview.hidden = true;
  frame.append(board,preview);
  body.append(frame);
  bar.append(peek,undo,hint);
  draw();
}

function wetPaint({art,rng,body,bar,say,score,ping,finish,exhibit}) {
  const id = mix(["cactus","pond","milk","tiger","lamp"],rng)[0];
  const {board,par} = paintDeal(rng);
  const history = [board];
  const under = plate(art(id));
  const grid = box("flood-board");
  const palette = box("ink-pots");
  const inks = ["Teal","Gold","Rose","Indigo"];
  const symbols = ["●","▲","■","✦"];
  const undo = action("Undo",() => {
    history.pop();
    draw();
  },"outline");
  const buttons = inks.map((ink,i) => keyButton(ink,() => pick(i),"ink-pot ink-" + i,
    node("span",symbols[i]),node("small",ink)));
  const tip = action("Hint",() => {
    const k = paintTip(history.at(-1));
    say(inks[k] + " adds the largest patch on this turn.");
  },"text");
  function pick(i) {
    const latest = history.at(-1), next = paintRegion(latest,i);
    const count = connectedPaint(next).size;
    if (count === connectedPaint(latest).size) {
      say("That ink doesn’t touch your patch. Choose one beside it.");
      return;
    }
    history.push(next);
    draw();
    if (count === 36) {
      const n = history.length-1;
      for (const s of grid.children) s.textContent = "";
      finish(n <= par ? "An economical wash" : "The picture emerges",n + " washes · desk target " + par + ". “" + art(id).title + "” is fully uncovered.",id);
    } else {
      ping(id);
      if (document.activeElement === document.body) buttons.find(b => !b.disabled)?.focus({preventScroll:true});
    }
  }
  function draw() {
    const current = history.at(-1), patch = connectedPaint(current);
    score(units(history.length-1,"wash","washes") + " · target " + par);
    undo.disabled = history.length === 1;
    grid.replaceChildren(...current.map((ink,i) => {
      const square = node("span",patch.has(i) ? "" : symbols[ink],"ink-" + ink + (patch.has(i) ? " washed" : ""));
      square.setAttribute("aria-label",patch.has(i) ? "Revealed" : inks[ink]);
      return square;
    }));
    buttons.forEach((b,i) => {
      const growth = connectedPaint(paintRegion(current,i)).size-patch.size;
      b.disabled = !growth;
      b.setAttribute("aria-label",inks[i] + ", " + growth + " squares available");
    });
    say(patch.size + " of 36 revealed. Choose a color touching the picture.");
  }
  exhibit(id);
  palette.append(...buttons);
  body.append(box("wash-frame",under,grid),palette);
  bar.append(undo,tip);
  draw();
}

function nightMail({rng,body,bar,keys,say,score,ping,finish}) {
  const room = mailRoom(rng), par = mailRoute(room).length;
  const steps = [{at:room.start,loaded:false}];
  const grid = box("mail-grid"), pad = box("arrow-pad");
  const glyphs = ["↑","→","↓","←"];
  const undo = action("Undo",() => {
    if (steps.length > 1) steps.pop();
    draw();
  },"outline");
  const tip = action("Hint",() => {
    const path = mailRoute(room,steps.at(-1));
    say(path ? "Slide " + slideNames[path[0]].toLowerCase() + ". " + path.length + " to the slot." :
      "No route from here. Undo a slide to get back on track.");
  },"text");
  function move(dir) {
    const last = steps.at(-1), next = slideMail(room,last,dir);
    if (last.at === next.at) return say("A cabinet or wall is in the way.");
    steps.push(next);
    draw();
    if (next.loaded && next.at === room.slot) {
      finish(steps.length-1 === par ? "Express delivery" : "You’ve got mail",
        (steps.length-1) + " slides. The shortest delivery takes " + par + ".");
    } else if (!last.loaded && next.loaded) ping();
  }
  function draw() {
    const {at,loaded} = steps.at(-1);
    grid.setAttribute("role","img");
    grid.replaceChildren(...squares(6).map(i => {
      const wall = room.walls.includes(i), courier = at === i, exit = room.slot === i;
      const name = wall ? "cabinet" : courier ? "courier" : exit ? "postbox" : !loaded && room.letter === i ? "letter" : "floor";
      const cell = box("mail-cell " + name);
      cell.setAttribute("aria-label",name + ", row " + (Math.floor(i/6)+1) + ", column " + (1+i%6));
      if (courier && loaded) cell.classList.add("carrying");
      if (exit && courier) cell.classList.add("on-slot");
      return cell;
    }));
    const coords = i => (Math.floor(i/6)+1) + "," + (1+i%6);
    grid.setAttribute("aria-label","Six by six. Row, column. Courier " + coords(at) + ". " +
      (loaded ? "Carrying mail." : "Letter " + coords(room.letter) + ".") + " Slot " + coords(room.slot) +
      ". Cabinets " + room.walls.map(coords).join(" / "));
    score(units(steps.length-1,"slide") + " · best route " + par);
    undo.disabled = steps.length === 1;
    if (!mailRoute(room,steps.at(-1))) say("Dead end. Undo to try a different turn.");
    else say(loaded ? "Letter aboard. Aim for the striped slot." : "You’re the blue cart. Collect the envelope first.");
  }
  slideNames.forEach((name,dir) => pad.append(keyButton("Slide " + name.toLowerCase(),() => move(dir),"arrow-key",glyphs[dir])));
  keys((key,event) => {
    const dir = slideNames.findIndex(s => key === "Arrow" + s);
    if (dir < 0) return false;
    if (!event.repeat) move(dir);
    return true;
  });
  body.append(grid,pad);
  bar.append(undo,tip);
  draw();
}

function switchboard({rng,body,bar,say,score,ping,finish}) {
  const {solution,tiles} = lampDeal(rng);
  const grid = box("wire-grid"), frame = box("wire-frame",grid);
  const sockets = ["top","right","bottom","left"];
  let rotations = 0, hints = 0, highlight = -1;
  const hint = action("Hint",() => {
    highlight = tiles.findIndex((value,i) => value !== solution[i]);
    hints++;
    draw();
    say("Turn tile " + (highlight+1) + " until it connects " + ends(solution[highlight]) + ".");
  },"text");
  function ends(mask) { return sockets.filter((_,i) => mask & (1<<i)).join(" and "); }
  function rotate(i) {
    tiles[i] = turnWire(tiles[i]);
    rotations++;
    if (i === highlight && tiles[i] === solution[i]) highlight = -1;
    draw();
    if (lampLit(tiles)) finish("The lamp is on",units(rotations,"turn") + " · " + units(hints,"hint") + ". All sixteen wires are live.");
    else if (poweredTiles(tiles).has(i)) ping("pens");
  }
  function draw() {
    const live = poweredTiles(tiles);
    const lit = lampLit(tiles);
    frame.classList.toggle("lit",lit);
    score(live.size + " / 16 live · " + units(rotations,"turn"));
    say("Start at the left of tile 1. Exit on the right of tile 12.");
    repaint(grid,tiles.map((mask,i) => {
      const b = keyButton("Tile " + (i+1) + ", " + ends(mask) + (live.has(i) ? ", live" : ", off"),() => rotate(i),
        "wire" + (live.has(i) ? " live" : "") + (i === highlight ? " attention" : ""));
      sockets.forEach((side,d) => { if (mask & (1<<d)) b.append(node("i","","wire-" + side)); });
      b.append(node("small",String(i+1)));
      return b;
    }));
  }
  body.append(frame);
  bar.append(hint);
  draw();
}

export const puzzleTables = {"cut-room":cutRoom,"wet-paint":wetPaint,"night-mail":nightMail,switchboard};
