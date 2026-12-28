import { node, action } from "./desk.js";
import { mix, hangShow, typeDeal, vaultClue, vaultOptions, deskMove, takePrints } from "./editions.js";
import { memoryPath, squares } from "./boards.js";
import { box, plate, keyButton, repaint, units } from "./museum-ui.js";

function doubleTake({art,ids,rng,body,bar,say,score,ping,finish,labels = false}) {
  const pairs = mix(ids,rng).slice(0,6);
  const deck = mix([...pairs,...pairs],rng);
  const filed = new Set(), points = [0,0];
  const grid = box(labels ? "pair-grid word-pairs" : "pair-grid");
  let open = [], turns = 0, duo = false, player = 0;
  const invite = action("Two players",() => {
    duo = !duo;
    invite.textContent = duo ? "Play solo" : "Two players";
    say(duo ? "Player 1 starts. Match to keep the turn. Pass after a miss." : "Choose two cards.");
    paint();
  },"outline");
  body.append(grid);
  bar.append(invite);

  function reveal(i) {
    if (filed.has(deck[i]) || (open.length === 1 && open[0] === i)) return;
    invite.hidden = true;
    if (open.length === 2) open = [];
    open.push(i);
    if (open.length === 2) {
      turns++;
      if (deck[open[0]] === deck[i]) {
        filed.add(deck[i]);
        points[player]++;
        open = [];
        ping(deck[i]);
        say("A pair of “" + art(deck[i]).title + "”. Go again.");
      } else {
        if (duo) player = 1-player;
        say((duo ? "Pass to player " + (player+1) + ". " : "Different cards. ") + "Your next pick turns these back over.");
      }
    } else say(art(deck[i]).title + ". Find its twin.");
    paint();
    if (filed.size === pairs.length) {
      const winner = points[0] === points[1] ? "A draw" : "Player " + (points[0] > points[1] ? 1 : 2) + " wins";
      finish(duo ? winner : "A perfect filing system", (duo ? points.join(" to ") + ". " : "") +
        pairs.length + " pairs in " + turns + " turns. " + (turns === pairs.length ? "A perfect round." : "Best possible · " + pairs.length + " turns."), deck[i]);
    }
  }
  function paint() {
    score(duo ? "P" + (player+1) + " · " + points.join("–") : filed.size + "/" + pairs.length + " pairs · " + turns + (turns === 1 ? " turn" : " turns"));
    repaint(grid,deck.map((id,i) => {
      const matched = filed.has(id), shown = open.includes(i) || matched;
      const b = keyButton("Card " + (i+1) + (shown ? ", " + art(id).title + (matched ? ", paired" : "") : ", face down"),
        () => reveal(i),"pair-tile" + (shown ? " face-up" : "") + (matched ? " paired" : ""),
        shown ? (labels ? node("bdi",art(id).title) : plate(art(id),"")) : node("span",String(i+1)));
      b.disabled = matched;
      return b;
    }));
  }
  paint();
}

function keyhole({art,ids,rng,body,bar,say,score,ping,finish,exhibit}) {
  const rounds = mix(ids,rng).slice(0,4).map(id => ({
    id, x:25+Math.floor(rng()*51), y:25+Math.floor(rng()*51),
    options:mix([id,...mix(ids.filter(k => k !== id),rng).slice(0,3)],rng)
  }));
  let turn = 0, total = 0;
  function draw(focus = false) {
    const {id,x,y,options} = rounds[turn];
    const fragment = plate(art(id),"Detail " + (turn+1) + " of four");
    const view = box("key-view",fragment);
    const rack = box("contact-sheet");
    let step = 0, points = 3;
    fragment.style.transformOrigin = x + "% " + y + "%";
    const widen = action("Zoom out · −1",() => {
      step++;
      points = Math.max(1,points-1);
      frame();
      if (step === 2) rack.querySelector("button:not(:disabled)")?.focus({preventScroll:true});
    },"outline");
    const clue = action("Read a clue",() => say(art(id).alt),"text");
    function frame() {
      score((turn+1) + " / 4 · " + total + " pts");
      fragment.style.transform = "scale(" + [5,2.6,1][step] + ")";
      widen.disabled = step === 2;
      widen.textContent = points === 1 ? "Zoom out" : "Zoom out · −1";
      say("This detail is worth " + points + (points === 1 ? " point." : " points."));
    }
    for (const option of options) {
      const card = art(option);
      const b = keyButton(card.title,() => {
        if (id !== option) {
          b.disabled = true;
          points = Math.max(1,points-1);
          frame();
          say("Look again. " + points + (points === 1 ? " point" : " points") + " left on this print.");
          rack.querySelector("button:not(:disabled)")?.focus({preventScroll:true});
          return;
        }
        total += points;
        ping(id);
        exhibit(id);
        fragment.style.transform = "scale(1)";
        for (const choice of rack.children) choice.disabled = true;
        b.classList.add("correct");
        score((turn+1) + " / 4 · " + total + " pts");
        say("“" + card.title + "” · " + card.by);
        if (++turn === rounds.length) return finish("A sharp eye",total + " of 12 points across four details.",id);
        const next = action("Next detail →",() => draw(true),"solid");
        bar.replaceChildren(next);
        next.focus({preventScroll:true});
      },"photo-choice",plate(card,""),node("span",card.title));
      rack.append(b);
    }
    body.replaceChildren(view,rack);
    bar.replaceChildren(widen,clue);
    frame();
    if (focus) rack.firstChild.focus({preventScroll:true});
  }
  draw();
}

function timeMachine({art,rng,body,bar,say,score,ping,finish,exhibit}) {
  const {order,wall} = hangShow(rng);
  const gallery = box("time-wall");
  const timeline = box("date-line");
  const exposed = new Set();
  let place = 0, errors = 0, hints = 0;
  function render() {
    score(place + " / 5 hung · " + errors + (errors === 1 ? " miss" : " misses"));
    timeline.replaceChildren(...order.map((id,i) => {
      const item = box("era-stop",node("div",String(i+1)));
      if (i < place) item.append(plate(art(id),art(id).title),node("span",art(id).date));
      return item;
    }));
    repaint(gallery,wall.map(id => {
      const card = art(id);
      const done = order.indexOf(id) < place;
      const button = action("",() => {
        exposed.add(id);
        if (order[place] === id) {
          place++;
          ping(id);
          exhibit(id);
          say(card.date + ". “" + card.title + "” is on the wall. Pick the next oldest.");
        } else {
          errors++;
          say("That one is from " + card.date + ". There’s an earlier piece here.");
        }
        render();
        if (place === 5) finish("An exhibition in order",!errors && !hints ? "First try, from " + art(order[0]).date + " to " + card.date + "." :
          errors + " out of order · " + units(hints,"hint") + ". Dates come from the original records.",id);
      },"photo-choice" + (done ? " hung" : ""));
      button.append(plate(card,""),node("span",card.title),node("small",exposed.has(id) ? card.date : card.type));
      button.disabled = done;
      return button;
    }));
  }
  body.append(timeline,gallery);
  bar.append(action("Hint",() => {
    hints++;
    say(art(order[place]).alt);
  },"text"));
  render();
}

function afterimage({art,ids,rng,body,bar,say,score,ping,finish}) {
  const rounds = [4,6,8].map(count => {
    const all = mix(ids,rng), original = all.slice(0,count);
    const missing = original[Math.floor(rng()*count)];
    return { original, missing, options:mix([missing,...all.slice(count,count+3)],rng) };
  });
  let turn = 0, misses = 0;
  function study() {
    const {original,missing,options} = rounds[turn];
    const rack = box("memory-wall");
    score((turn+1) + " / 3 · " + original.length + " prints");
    for (const id of original) rack.append(plate(art(id),art(id).title));
    const cover = action("I’m ready · cover one",() => {
      const lost = original.indexOf(missing);
      rack.children[lost].replaceWith(box("vacant","?"));
      const answers = box("contact-sheet");
      say("Which one used to be here?");
      for (const id of options) {
        const b = keyButton(art(id).title,() => {
          if (id !== missing) {
            misses++;
            b.disabled = true;
            say("That print wasn’t on the wall. Try another.");
            answers.querySelector("button:not(:disabled)")?.focus({preventScroll:true});
            return;
          }
          ping(id);
          rack.children[lost].replaceWith(plate(art(id),art(id).title));
          answers.remove();
          if (++turn === rounds.length) {
            finish("Nothing missing",misses ? "All three recovered, with " + misses + (misses === 1 ? " extra guess." : " extra guesses.") : "All three recovered on the first guess.",id);
          } else {
            say("“" + art(id).title + "” is back in the frame.");
            const next = action("Larger wall →",study,"solid");
            bar.replaceChildren(next);
            next.focus({preventScroll:true});
          }
        },"photo-choice",plate(art(id),""),node("span",art(id).title));
        answers.append(b);
      }
      body.append(answers);
      bar.replaceChildren();
      answers.firstChild.focus({preventScroll:true});
    },"solid");
    body.replaceChildren(rack);
    bar.replaceChildren(cover);
    say("Study all " + original.length + " prints. Take as long as you like.");
    if (turn) cover.focus({preventScroll:true});
  }
  study();
}

function carbonCopy({rng,body,bar,say,score,ping,finish}) {
  const paths = [4,6,8].map(n => memoryPath(n,rng));
  const grid = box("trace-grid");
  let turn = 0, step = 0, misses = 0, peeks = 0, visible = true;
  const start = action("Cover the trail",() => {
    if (!visible) peeks++;
    visible = !visible;
    drawn();
    if (!visible) grid.querySelector("button:not(:disabled)")?.focus({preventScroll:true});
  },"solid");
  function drawn() {
    const path = paths[turn];
    score((turn+1) + " / 3 · " + step + " of " + path.length);
    start.textContent = visible ? "Cover the trail" : "Peek at the trail";
    say(visible ? "Study the numbered squares. Begin at 1." : "Find square " + (step+1) + ".");
    repaint(grid,squares(4).map(i => {
      const rank = path.indexOf(i), done = rank >= 0 && rank < step;
      const glyph = done || (visible && rank >= 0) ? String(rank+1) : "";
      const b = keyButton("Row " + (1+Math.floor(i/4)) + ", column " + (i%4+1) + (glyph ? ", number " + glyph : ""),() => {
        if (rank !== step) {
          misses++;
          say("Try a different square for " + (step+1) + ".");
          b.classList.add("missed");
          return;
        }
        step++;
        ping();
        if (step === path.length) {
          drawn();
          if (turn === 2) return finish("Route memorized","18 stops · " + units(misses,"miss","misses") + " · " + units(peeks,"peek") + ".");
          turn++;
          step = 0;
          visible = true;
          drawn();
          start.focus({preventScroll:true});
        } else drawn();
      },"trace-square" + (done ? " traced" : glyph ? " exposed" : ""),glyph);
      b.disabled = visible || done;
      return b;
    }));
  }
  body.append(grid);
  bar.append(start);
  drawn();
}

function lostType({art,rng,body,bar,keys,say,score,ping,finish,exhibit}) {
  const jobs = typeDeal(rng);
  const clue = node("p","","type-clue");
  const slots = box("letter-row answer");
  const tray = box("letter-row loose");
  const picture = box("type-plate");
  let picked = [], turn = 0, hints = 0, misses = 0;
  const undo = action("Backspace",erase,"outline");
  const hint = action("Give a letter",() => {
    hints++;
    const {word,tiles} = jobs[turn];
    const off = picked.findIndex((j,i) => tiles[j] !== word[i]);
    if (off >= 0) picked = picked.slice(0,off);
    choose(tiles.findIndex((l,i) => l === word[picked.length] && !picked.includes(i)));
  },"text");
  function erase() {
    picked.pop();
    draw();
    say("");
  }
  function choose(index) {
    const {tiles,word,id} = jobs[turn];
    if (index < 0 || picked.includes(index) || picked.length === word.length) return;
    picked.push(index);
    if (picked.length < word.length) {
      say("");
      return draw();
    }
    const attempt = picked.map(i => tiles[i]).join("");
    if (attempt === word) {
      draw();
      ping(id);
      if (turn === jobs.length-1) return finish("Labels restored",jobs.map(j => j.word).join(" · ") + ". " + units(hints,"hint") + ", " + units(misses,"retry","retries") + ".",id);
      turn++;
      picked = [];
      say(attempt + " is right. Try the next label.");
      loadCase();
      tray.firstChild.focus({preventScroll:true});
    } else {
      misses++;
      const correct = Array.from(attempt).findIndex((ch,i) => ch !== word[i]);
      picked.length = correct;
      say(attempt + " doesn’t fit. " + (correct ? "We kept the right letters at the start." : "Try a new first letter."));
      draw();
    }
  }
  function draw() {
    score((turn+1) + " / 3 · " + units(hints,"hint"));
    const {tiles} = jobs[turn];
    undo.disabled = !picked.length;
    slots.replaceChildren(...tiles.map((_,i) => node("span",tiles[picked[i]] || "·")));
    repaint(tray,tiles.map((letter,i) => {
      const b = action(letter,() => choose(i),"letter-key");
      b.disabled = picked.includes(i);
      return b;
    }));
  }
  function loadCase() {
    const {id,clue:words} = jobs[turn];
    picture.replaceChildren(plate(art(id)));
    exhibit(id);
    clue.textContent = words;
    draw();
  }
  keys((key,event) => {
    if (event.repeat) return false;
    if (key === "Backspace") { erase(); return true; }
    if (/^[a-z]$/i.test(key)) {
      choose(jobs[turn].tiles.findIndex((l,i) => l === key.toUpperCase() && !picked.includes(i)));
      return true;
    }
  });
  body.append(picture,clue,slots,tray);
  bar.append(undo,hint);
  loadCase();
}

function vault({art,ids,rng,body,bar,keys,say,score,ping,finish}) {
  const set = mix(ids,rng).slice(0,6);
  const code = mix(set,rng).slice(0,3), history = [];
  const rack = box("vault-rack"), dial = box("vault-dial");
  const book = box("vault-book");
  book.setAttribute("aria-label","Previous guesses, newest first");
  book.tabIndex = 0;
  let guess = [], tips = 0;
  const badge = id => box("tile-id",plate(art(id),art(id).title),node("span",String(1+set.indexOf(id))));
  const check = action("Try the lock",attempt,"solid");
  const undo = action("Undo",erase,"outline");
  const help = action("Hint",() => {
    const left = vaultOptions(set,history);
    const suggestion = left[0].map(id => set.indexOf(id)+1);
    tips++;
    say(left.length + (left.length === 1 ? " combination fits. " : " combinations fit. ") + "Try " + suggestion.join(" · ") + ".");
  },"text");
  function choose(id) {
    if (guess.length === 3 || guess.includes(id)) return;
    guess.push(id);
    draw();
    if (guess.length === 3) check.focus({preventScroll:true});
  }
  function erase() {
    guess.pop();
    draw();
  }
  function attempt() {
    if (guess.length !== 3) return;
    if (history.some(row => row.guess.every((id,i) => id === guess[i]))) {
      say("This combination is in the log already. Change a print.");
      return;
    }
    const {exact,near} = vaultClue(code,guess);
    history.push({guess,exact,near});
    const label = exact + " exact · " + near + " misplaced";
    const row = box("vault-line",box("",...guess.map(id => badge(id))),node("span",label));
    book.prepend(row);
    book.scrollTop = 0;
    if (exact === 3) {
      score("Open · " + history.length + (history.length === 1 ? " try" : " tries"));
      return finish("The vault opens",history.length + (history.length === 1 ? " try" : " tries") + " · " + units(tips,"hint") + ". The prints are safe.",code[0]);
    }
    guess = [];
    ping();
    say(label + ". " + vaultOptions(set,history).length + " possible combinations left.");
    draw();
    rack.firstChild.focus({preventScroll:true});
  }
  function draw() {
    score("Try " + (history.length+1) + " · " + guess.length + " / 3");
    dial.replaceChildren(...[0,1,2].map(i => guess[i] ? badge(guess[i]) : box("empty-dial","?")));
    repaint(rack,set.map((id,i) => {
      const button = keyButton((i+1) + ". " + art(id).title,() => choose(id),"vault-key",badge(id));
      button.disabled = guess.includes(id) || guess.length === 3;
      return button;
    }));
    undo.disabled = !guess.length;
    check.disabled = guess.length !== 3;
  }
  keys((key,event) => {
    if (event.repeat) return false;
    if (/^[1-6]$/.test(key)) { choose(set[Number(key)-1]); return true; }
    if (key === "Backspace") { erase(); return true; }
  });
  body.append(dial,rack,book);
  bar.append(check,undo,help);
  say("Exact means the right print in the right spot. Misplaced means the right print in a different spot.");
  draw();
}

function lastCall({art,ids,rng,body,bar,say,score,ping,finish}) {
  const pictures = mix(ids,rng).slice(0,3);
  let rows = [3,4,5].map(n => n+Math.floor(rng()*3));
  let player = 0, duo = false, turns = 0;
  const label = () => duo ? "Player " + (1+player) : "Your move";
  const opponent = action("Two players",() => {
    duo = !duo;
    opponent.textContent = duo ? "Play the desk" : "Two players";
    say(duo ? "Share this screen. Player 1 starts." : "You go first. The desk will answer you.");
    draw();
  },"outline");
  const tip = action("Hint",() => {
    const move = deskMove(rows,() => 0);
    say("Try taking " + move.many + " from row " + (1+move.row) + ".");
  },"text");
  function take(row,n) {
    opponent.hidden = true;
    rows = takePrints(rows,row,n);
    turns++;
    const reply = duo || !rows.some(Boolean) ? null : deskMove(rows,rng);
    if (reply) {
      rows = takePrints(rows,reply.row,reply.many);
      turns++;
      say("The desk took " + reply.many + " from row " + (1+reply.row) + ". Your move.");
    }
    const left = rows.some(Boolean);
    ping(pictures[row]);
    if (duo && left) {
      player = 1 - player;
      say("Pass to " + label() + ".");
    }
    draw();
    if (!left) {
      score("No prints left");
      finish(duo ? label() + " wins" : reply ? "The desk wins" : "You win the last print",
        "The wall is clear after " + turns + " moves.",pictures[reply?.row ?? row]);
    }
  }
  function draw() {
    score(label() + " · " + rows.reduce((x,n) => x+n,0) + " left");
    repaint(body,rows.map((n,i) => {
      const strip = box("easel");
      for (let j=0; j<n; j++) strip.append(plate(art(pictures[i]),""));
      if (!n) strip.append(node("span","Empty"));
      const options = box("take-keys");
      for (let count=1; count<=3; count++) {
        const b = keyButton("Take " + count + " from row " + (1+i),() => take(i,count),"take-key","−" + count);
        b.disabled = count > n;
        options.append(b);
      }
      return box("print-row",box("row-lead",node("span","Row " + (i+1) + " · " + n + " left","eyebrow"),options),strip);
    }));
  }
  bar.append(opponent,tip);
  say("You go first. The desk will answer you.");
  draw();
}

export const galleryTables = {
  "double-take":doubleTake, keyhole, "time-machine":timeMachine, afterimage,
  "carbon-copy":carbonCopy, "lost-type":lostType, vault, "last-call":lastCall
};
