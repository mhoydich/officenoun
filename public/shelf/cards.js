import { circuits, loopKey, nextStop } from "./circuits.js";

// Play the same links that are printed. No second deck, remote lookup or saved state.
const $ = id => document.getElementById(id);
const cards = new Map(), links = {};
const found = new Set();
let walk = "A";
const say = text => { $("message").textContent = text; };

for (const print of document.querySelectorAll(".paper-card")) {
  const key = print.dataset.letter;
  const name = print.querySelector("h3").textContent;
  const labels = new Map([...print.querySelectorAll("li")].map(item =>
    [item.dataset.to, item.querySelector("span").textContent]));
  links[key] = [...labels.keys()];
  const tile = document.createElement("button");
  tile.type = "button";
  tile.dataset.key = key;
  const image = print.querySelector("img").cloneNode();
  const badge = document.createElement("b");
  image.alt = "";
  const step = document.createElement("span");
  badge.textContent = key;
  tile.append(image,badge,step);
  cards.set(key,{name,labels,tile,step});
  $("tiles").append(tile);
  tile.addEventListener("click",e => move(key,e.detail === 0));
}

const paths = circuits(links);
const count = new Set(paths.map(loopKey)).size;
const current = () => cards.get(walk.at(-1));
const nameOf = key => key + " · " + cards.get(key).name;
const available = () => links[walk.at(-1)].filter(key => !walk.includes(key));
const finished = () => walk.length === cards.size && current().labels.has("A");

function move(key,keyboard) {
  if (!available().includes(key)) return;
  walk += key;
  render(keyboard);
}
function restart(keyboard) {
  walk = "A";
  render(keyboard);
}

function render(keyboard) {
  const choices = available(), complete = finished();
  for (const [key,{tile,step}] of cards) {
    const index = walk.indexOf(key);
    const next = choices.includes(key);
    const isCurrent = key === walk.at(-1);
    tile.disabled = !next;
    tile.className = isCurrent ? "here" : index >= 0 ? "used" : next ? "next" : "";
    const tag = next ? current().labels.get(key) : index >= 0 ? "Stop " + (index+1) : "Unavailable";
    tile.setAttribute("aria-label",nameOf(key) + ". " + tag);
    step.textContent = index >= 0 ? index+1 : "";
  }
  $("undo").disabled = $("restart").disabled = walk.length === 1;
  $("hint").disabled = complete;
  $("position").textContent = walk.length + " / " + cards.size + " pictures";
  $("current").textContent = complete ? "Back to Socks!" : nameOf(walk.at(-1));
  $("moves").replaceChildren();
  say("");
  if (complete) {
    const id = loopKey(walk);
    const repeat = found.has(id);
    if (!repeat) {
      found.add(id);
      const row = document.createElement("li");
      row.textContent = [...walk,"A"].join(" ");
      $("solutions").querySelector("ol").append(row);
      $("solutions").hidden = false;
    }
    const winner = found.size === count;
    say(winner ? "All " + count + " loops found!" : repeat
      ? "You’ve made this loop before. Try a different turn." : "A new loop! Find another way home.");
    const note = document.createElement("p");
    note.textContent = current().name + " connects to Socks through “" + current().labels.get("A") + "”.";
    const again = document.createElement("button");
    again.type = "button";
    again.className = "solid";
    again.textContent = "Play again";
    again.onclick = event => restart(event.detail === 0);
    $("moves").append(note,again);
  } else if (!choices.length) {
    say(walk.length === cards.size ? "All 16 pictures, but no way back to Socks. Undo or take a hint." :
      "No unused match here. Undo a step or take a hint.");
  } else {
    for (const key of choices) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "move";
      b.dataset.key = key;
      const destination = document.createElement("b");
      destination.textContent = nameOf(key);
      b.append(current().labels.get(key), destination);
      b.onclick = event => move(key,event.detail === 0);
      $("moves").append(b);
    }
  }
  $("found").textContent = found.size + " / " + count + " loops";
  if (keyboard) ($("moves").querySelector("button") || $("undo")).focus();
}

$("undo").onclick = event => {
  if (walk.length > 1) {
    walk = walk.slice(0,-1);
    render(event.detail === 0);
  }
};
$("restart").onclick = event => restart(event.detail === 0);
$("hint").onclick = () => {
  const tip = nextStop(walk,paths,found);
  if (!tip?.next) return;
  const lead = tip.undo ? "Undo " + tip.undo + (tip.undo === 1 ? " move" : " moves") + ", then try " : "Try ";
  const goal = found.size && found.size < count ? " for a new loop." : ".";
  say(lead + nameOf(tip.next) + goal);
};
$("print").onclick = () => window.print();
$("print").hidden = false;
render(false);
document.querySelector(".round").hidden = false;
