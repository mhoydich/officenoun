// The walk goes outward from the office, nearest place first. The other ways of looking are the same pictures, moved.
import { grid, jobs, town, wheel, onWheel } from "./layouts.js";
const $ = (id) => document.getElementById(id);
const street = $("street"), view = $("view"), stage = $("stage"), lots = [...street.children], office = lots[0], rows = new Map([...document.querySelectorAll("#list a")].map((a) => [a.hash.slice(1), a.parentElement]));
const WALK = 210, OPENSEA = "https://opensea.io/item/ethereum/0x55d89273143de3de00822c9271dbcbd9b44b44c6/";
const still = matchMedia("(prefers-reduced-motion: reduce)").matches, place = (lot) => lot.dataset.at.split(",").map(Number);
const chips = new Map([...$("ways").children].map((b) => [b.dataset.way, b]));

let way = "walk", at = 0, last = 0, wait = 2200, walking = !still, here = null, stepping = false, trip = null, lunch = null, order = "";
const room = () => Math.max(1, street.scrollWidth - street.clientWidth), done = () => way === "walk" && at >= room() - 1;
const middleOf = (lot) => Math.max(0, Math.min(room(), lot.offsetLeft - street.offsetLeft - (street.clientWidth - lot.offsetWidth) / 2));
const label = () => { $("go").textContent = walking ? "Stand still" : done() ? "Back to the office" : "Walk"; $("go").hidden = way !== "walk" && way !== "wheel"; };

function lookUp() {
  const middle = street.scrollLeft + street.clientWidth / 2;
  stand(lots.find((l) => l.offsetLeft - street.offsetLeft + l.offsetWidth > middle) ?? lots.at(-1));
}
function stand(lot) {
  if (lot === here) return;
  if (here && here === lunch) lunch = null; // lunch is over once you've left
  rows.get(here?.id)?.classList.remove("here");
  here = lot;
  rows.get(lot.id)?.classList.add("here");
  sign(lot);
  const [x, y] = place(lot), [ox, oy] = place(office);
  $("way").setAttribute("d", lot === office ? "" : `M${ox} ${-oy}H${x}V${-y}`);
  $("dot").toggleAttribute("hidden", lot === office);
  $("dot").setAttribute("cx", x);
  $("dot").setAttribute("cy", -y);
}
function sign(lot) {
  const { name, blocks, say, see } = lot.dataset;
  write(lot === office ? "You’re here" : `${blocks} blocks from the office`, name, lot === lunch ? order : say);
  $("see").hidden = false;
  $("see").href = OPENSEA + see;
}
// the sign says what you're looking at, or which one you're pointing at
function words() {
  const { far, name, say } = chips.get(way).dataset;
  if (!name) return sign(here);
  write(far, name, say);
  $("see").hidden = true;
}
function write(far, name, say) { $("far").textContent = far; $("name").textContent = name; $("say").textContent = say; }
function step(on) { if (on !== stepping) { stepping = on; $("walk").classList.toggle("go", on); } }

function walk(now) {
  const gone = Math.min(80, now - last);
  last = now;
  let moving = false;
  if (way === "wheel") moving = roll(now, gone);
  else if (way === "walk" && !arriving) {
    if (trip) {
      const t = Math.min(1, (now - trip.start) / trip.takes), ease = t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
      at = trip.from + (middleOf(trip.lot) - trip.from) * ease;
      street.scrollLeft = at;
      moving = true;
      if (t === 1) { trip = null; label(); }
    } else {
      const swiped = Math.abs(street.scrollLeft - at) > 3;
      if (swiped) { at = street.scrollLeft; wait = Math.max(wait, now + 1200); label(); } // somebody's swiping, so let it run out
      const on = walking && now > wait && !document.hidden;
      if (on) {
        at = Math.min(room(), at + room() * gone / 1000 / WALK);
        street.scrollLeft = at;
        if (done()) { walking = false; label(); }
      }
      moving = on || swiped;
    }
    lookUp();
  }
  step(moving);
  requestAnimationFrame(walk);
}
// goes there at a run, looks at it for a while, then carries on
function visit(lot, stay = 9000) {
  const now = performance.now();
  if (way !== "walk") { see("walk", lot); wait = now + stay; return; }
  const from = street.scrollLeft, far = Math.abs(middleOf(lot) - from) / street.clientWidth;
  trip = still ? null : { lot, from, start: now, takes: Math.min(2600, 700 + far * 120) };
  if (still) { street.scrollLeft = at = middleOf(lot); lookUp(); }
  wait = now + (trip?.takes ?? 0) + stay;
  label();
}
for (const kind of ["pointerdown", "touchmove", "wheel", "keydown"]) street.addEventListener(kind, () => { trip = null; at = street.scrollLeft; wait = performance.now() + 2500; }, { passive: true });
// a mouse can pull the street along
street.addEventListener("pointerdown", (e) => {
  if (e.pointerType !== "mouse" || e.button) return;
  const from = e.clientX + street.scrollLeft, pull = (m) => { street.scrollLeft = from - m.clientX; };
  addEventListener("pointermove", pull);
  addEventListener("pointerup", () => removeEventListener("pointermove", pull), { once: true });
});

// ---- the other ways of looking ----
// One small picture each, with no sky behind it. They fly from wherever they were to wherever they're going.
const tiles = lots.map((lot) => {
  const a = document.createElement("a"), img = new Image(420, 420), n = +lot.dataset.blocks;
  a.className = "tile"; a.href = "#" + lot.id; a.draggable = false; img.alt = ""; img.draggable = false;
  a.setAttribute("aria-label", n ? `${lot.dataset.name}, ${n} blocks` : lot.dataset.name);
  a.append(img);
  return a;
});
const svg = (name, attributes = {}) => { const e = document.createElementNS("http://www.w3.org/2000/svg", name); for (const [k, v] of Object.entries(attributes)) e.setAttribute(k, v); return e; };
const ground = svg("svg", { class: "ground", "aria-hidden": "true" }), rim = svg("svg", { class: "rim", viewBox: "-100 -100 200 200", "aria-hidden": "true" }), runner = new Image(320, 320);
runner.className = "runner"; runner.alt = "The Noun with a taxi for a head, walking inside a wheel with all the buildings on the outside.";
const names = [...new Set(lots.map((l) => l.dataset.job))].map((name) => [name, lots.flatMap((l, i) => l.dataset.job === name ? [i] : [])]).sort((a, b) => b[1].length - a[1].length || JOBS().indexOf(a[0]) - JOBS().indexOf(b[0]));
function JOBS() { return ["Lunch", "Shopping", "School", "After work", "In a hurry", "Not sure", "Work"]; }
const tags = names.map(([name]) => { const p = document.createElement("p"); p.className = "tag"; p.textContent = name; return p; });
stage.append(ground, rim, runner, ...tags, ...tiles);
let loaded = false;
function load() { if (loaded) return; loaded = true; runner.src = "taxi.svg"; tiles.forEach((a, i) => { a.firstChild.src = `cut/${lots[i].dataset.see}.webp`; }); }

const by = (key) => [...lots.keys()].sort((a, b) => lots[a].dataset[key] - lots[b].dataset[key]);
const line = { all: [...lots.keys()], height: by("tall"), color: by("shade"), job: names.flatMap((n) => n[1]), map: [...lots.keys()], wheel: [...lots.keys()] };
let spots = [], hub = null, turn = 0, spin = 0, held = false, arriving = false, takes = 0;

// where they all go, and how tall the sky has to be
function plan() {
  const W = view.clientWidth, H = Math.max(340, Math.min(W < 700 ? innerHeight * .82 : innerHeight * .66, 720));
  let p;
  if (way === "job") {
    p = jobs(names.map((n) => n[1].length), W, H);
    p.labels.forEach((l, i) => { tags[i].style.transform = `translate(${l.x}px,${l.y}px) translateY(-100%)`; });
  } else if (way === "map") {
    p = town(lots.map(place), lots.map((l) => +l.dataset.tall), W, H);
    const u = p.unit, at = p.spots.map((s) => [s.x, s.y + .382 * s.w]);
    ground.setAttribute("viewBox", `0 0 ${W} ${p.height}`);
    ground.replaceChildren(
      Object.assign(svg("defs"), { innerHTML: `<pattern id="turf" width="${u}" height="${u}" patternUnits="userSpaceOnUse"><rect x="${u * .1}" y="${u * .1}" width="${u * .8}" height="${u * .8}"/></pattern>` }),
      svg("rect", { class: "land", x: p.left, y: 10, width: p.side, height: p.height - 20 }), svg("rect", { fill: "url(#turf)", x: p.left, y: 10, width: p.side, height: p.height - 20 }),
      ...p.pins.map((a, i) => svg("path", { class: "string", d: `M${a.x} ${a.y}L${at[i][0]} ${at[i][1]}` })), ...p.pins.map((a, i) => svg("rect", { class: i ? "pin" : "pin home", x: a.x - 3, y: a.y - 3, width: 6, height: 6 })));
  } else if (way === "wheel") {
    hub = wheel(lots.length, W, H);
    p = { height: hub.height, spots: lots.map((_, i) => onWheel(hub, i, turn)) };
    const inside = (hub.R - hub.rim) * 2, big = inside * .5;
    Object.assign(rim.style, { width: hub.R * 2 + "px", height: hub.R * 2 + "px", left: hub.x - hub.R + "px", top: hub.y - hub.R + "px" });
    Object.assign(runner.style, { width: big + "px", height: big + "px", left: hub.x - big / 2 + "px", top: hub.y + inside / 2 - big - big * .012 + "px" });
    const t = hub.rim / hub.R * 100;
    rim.replaceChildren(svg("circle", { class: "inside", r: 100 - t }), svg("circle", { class: "tarmac", r: 100 - t / 2, "stroke-width": t }), svg("circle", { class: "dashes", r: 100 - t * .2, "stroke-width": t * .22, pathLength: 144, "stroke-dasharray": "3.4 2.6" }));
  } else {
    const g = grid(lots.length, W, H);
    p = { height: g.height, spots: [] };
    line[way].forEach((lot, i) => { p.spots[lot] = g.spots[i]; });
    return p;
  }
  if (way === "job") { const s = p.spots; p.spots = []; line.job.forEach((lot, i) => { p.spots[lot] = s[i]; }); }
  return p;
}

const half = (r) => r - 2 * Math.PI * Math.round(r / (2 * Math.PI));
const css = (s, w = s.w) => `translate(${s.x - w / 2}px,${s.y - w / 2}px) rotate(${half(s.r)}rad) scale(${s.w / w})`;
// where a tile has got to right now, even halfway through a move
function now(a) { const m = new DOMMatrix(getComputedStyle(a).transform), w = a.offsetWidth; return { x: m.e + w / 2, y: m.f + w / 2, w: w * Math.hypot(m.a, m.b), r: Math.atan2(m.b, m.a) }; }
function box(lot) { const a = lot.getBoundingClientRect(), b = view.getBoundingClientRect(); return { x: a.left - b.left + a.width / 2, y: a.top - b.top + a.height / 2, w: a.width, r: 0 }; }
function send(a, to, from, delay) {
  for (const old of a.getAnimations()) old.cancel();
  a.style.width = a.style.height = to.w + "px";
  a.style.transform = css(to);
  if (!from) return;
  from = { ...from, r: to.r + half(from.r - to.r) };
  a.animate([{ transform: `translate(${from.x - to.w / 2}px,${from.y - to.w / 2}px) rotate(${from.r}rad) scale(${from.w / to.w})` }, { transform: `translate(${to.x - to.w / 2}px,${to.y - to.w / 2}px) rotate(${to.r}rad) scale(1)` }], { duration: 820, delay, easing: "cubic-bezier(.45,.05,.2,1)", fill: "backwards" });
}

function see(next, lot = here, fast = still) {
  if (next === way && !arriving) return;
  load();
  const id = ++takes, was = way === "walk" && !arriving ? lots.map(box) : tiles.map(now), from = view.offsetHeight;
  way = next; trip = null; arriving = false;
  if (way === "wheel") { turn = lots.indexOf(lot) * 2 * Math.PI / lots.length; spin = 0; }
  view.dataset.way = $("walk").dataset.way = way;
  for (const [name, chip] of chips) chip.setAttribute("aria-pressed", name === way);
  stage.hidden = false;
  let tall;
  if (way === "walk") {
    // the street's laid out behind the scenes, and everybody runs to their place on it
    street.hidden = false; street.style.visibility = "hidden"; arriving = true;
    tall = street.offsetHeight;
    street.scrollLeft = at = middleOf(lot);
    here = here === lot ? null : here;
    stand(lot);
    const rise = view.getBoundingClientRect().top - street.getBoundingClientRect().top;
    lots.forEach((l, i) => { const s = box(l); s.y += rise; send(tiles[i], s, fast ? null : was[i], 0); });
    const picture = lot.querySelector("img"); picture.loading = "eager";
    const ready = Promise.race([picture.decode().catch(() => {}), new Promise((r) => setTimeout(r, 2500))]);
    Promise.all([ready, new Promise((r) => setTimeout(r, fast ? 0 : 860))]).then(() => {
      if (id !== takes) return;
      arriving = false; street.style.visibility = ""; stage.hidden = true; view.style.height = "";
      street.scrollLeft = at = middleOf(lot); wait = Math.max(wait, performance.now() + 1500);
    });
  } else {
    const p = plan();
    tall = p.height; spots = p.spots; street.hidden = true; street.style.visibility = "";
    stage.append(...line[way].map((i) => tiles[i])); // so tabbing goes round the same way as your eyes
    line[way].forEach((i, n) => { tiles[i].style.zIndex = way === "map" ? Math.round(spots[i].y) : 1; send(tiles[i], spots[i], fast ? null : was[i], n * 9); });
    if (way === "wheel") rim.style.transform = `rotate(${turn}rad)`;
    wait = performance.now() + 1700;
    words();
  }
  view.style.height = from + "px";
  void view.offsetHeight;
  view.style.height = tall + "px";
  label();
}

for (const [name, chip] of chips) chip.addEventListener("click", () => {
  history.replaceState(null, "", name === "walk" ? location.pathname + location.search : "#" + name);
  see(name);
  if ($("ways").getBoundingClientRect().top + parseFloat(view.style.height || 0) + 90 > innerHeight) $("ways").scrollIntoView({ block: "start", behavior: still ? "auto" : "smooth" });
});
$("ways").hidden = false;

// it walks, and the town goes round. you can give it a push
function roll(now, gone) {
  const pace = walking && now > wait && !document.hidden ? 2 * Math.PI / WALK : 0, n = lots.length;
  if (!held) { spin += (pace - spin) * Math.min(1, gone / 900); turn += spin * gone / 1000; }
  tiles.forEach((a, i) => { spots[i] = onWheel(hub, i, turn); a.style.transform = css(spots[i]); });
  rim.style.transform = `rotate(${turn}rad)`;
  stand(lots[(Math.round(turn / hub.step) % n + n) % n]);
  return held || Math.abs(spin) > .004;
}
let pushed = false;
stage.addEventListener("pointerdown", (e) => {
  pushed = false;
  if (way !== "wheel" || e.button) return;
  const b = stage.getBoundingClientRect(), angle = (m) => Math.atan2(m.clientY - b.top - hub.y, m.clientX - b.left - hub.x);
  let was = angle(e), then = e.timeStamp, far = 0;
  const pull = (m) => {
    const a = angle(m), d = half(a - was), t = Math.max(1, m.timeStamp - then);
    was = a; then = m.timeStamp; far += Math.abs(d) * hub.R; turn += d; held = true; spin = spin * .6 + d / t * 1000 * .4;
    if (far > 7) pushed = true;
  };
  const let_go = () => { held = false; spin = Math.max(-9, Math.min(9, spin)); wait = 0; removeEventListener("pointermove", pull); removeEventListener("pointerup", let_go); removeEventListener("pointercancel", let_go); };
  addEventListener("pointermove", pull); addEventListener("pointerup", let_go); addEventListener("pointercancel", let_go);
});

// tap one and you're standing outside it. the squares overlap, so it goes by which building is nearest
function nearest(e) {
  const b = stage.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; let best = null, how = Infinity;
  spots.forEach((s, i) => { const d = Math.hypot(s.x - Math.sin(s.r) * .17 * s.w - x, s.y + Math.cos(s.r) * .17 * s.w - y); if (d < how) { how = d; best = i; } });
  return how < spots[0].w * .62 ? lots[best] : null;
}
stage.addEventListener("click", (e) => {
  e.preventDefault();
  if (pushed || way === "walk") return;
  const a = e.detail ? null : e.target.closest?.("a"), lot = a ? lots[tiles.indexOf(a)] : nearest(e);
  if (!lot) return;
  history.replaceState(null, "", "#" + lot.id);
  visit(lot);
});
let point = null;
const show = (lot) => { if (lot === point || way === "walk" || way === "wheel") return; point = lot; lot ? sign(lot) : words(); };
stage.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse" && !held) show(nearest(e)); });
stage.addEventListener("pointerleave", () => show(null));
stage.addEventListener("focusin", (e) => { const i = tiles.indexOf(e.target); if (i < 0) return; if (way === "wheel") { turn += half(i * hub.step - turn); wait = performance.now() + 5000; spin = 0; } else show(lots[i]); });

$("go").hidden = $("lunch").hidden = false;
$("go").addEventListener("click", () => {
  if (!walking && done()) { walking = !still; visit(office, 2500); return; }
  trip = null; at = street.scrollLeft; walking = !walking; wait = 0; label();
});

// lunch: everywhere gets a turn before anywhere gets a second one
const food = lots.filter((l) => l.dataset.food);
let menu = [];
$("lunch").addEventListener("click", () => {
  if (!menu.length) menu = food.map((l) => [Math.random(), l]).sort((a, b) => a[0] - b[0]).map((m) => m[1]);
  if (menu.at(-1) === here && menu.length > 1) menu.unshift(menu.pop());
  const lot = menu.pop(), blocks = +lot.dataset.blocks, back = new Date(Date.now() + (blocks * 2 + 20) * 60000);
  lunch = lot;
  order = `${lot.dataset.food}. Leave now and you’re back at ${back.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).replace(/\s?[AP]M/, "")}.`;
  $("order").textContent = `${lot.dataset.name}, ${blocks} blocks. ${order}`;
  if (lot === here && way === "walk") sign(lot);
  visit(lot);
});

// tap the map and you go to whichever of ours is nearest
$("map").addEventListener("click", (e) => {
  const box = $("map").getBoundingClientRect(), x = (e.clientX - box.left) / box.width * 73 - 36.5, y = 36.5 - (e.clientY - box.top) / box.height * 73;
  const how = (l) => { const [a, b] = place(l); return Math.hypot(a - x, b - y); };
  visit(lots.reduce((best, l) => (how(l) < how(best) ? l : best)));
  $("walk").scrollIntoView({ block: "end", behavior: still ? "auto" : "smooth" });
});

// a link to one place, like #donut-shop, goes straight there. a link to a way of looking, like #wheel, starts with that
function go(first) {
  const name = decodeURIComponent(location.hash.slice(1)), lot = lots.find((l) => l.id === name);
  if (chips.has(name)) return see(name, here, first === true || still);
  if (!lot) return;
  if (way === "walk") street.scrollLeft = at;
  visit(lot);
  $("walk").scrollIntoView({ block: "end", behavior: still ? "auto" : "smooth" });
}
$("list").addEventListener("click", (e) => { const a = e.target.closest("a"); if (!a) return; e.preventDefault(); history.replaceState(null, "", a.hash); go(); });
addEventListener("hashchange", go);
let wide = innerWidth;
addEventListener("resize", () => {
  if (innerWidth === wide) return; // a phone's address bar coming and going doesn't count
  wide = innerWidth;
  if (way === "walk") { if (here && !trip && !arriving) street.scrollLeft = at = middleOf(here); return; }
  const p = plan(); spots = p.spots; view.style.height = p.height + "px";
  spots.forEach((s, i) => { tiles[i].style.zIndex = way === "map" ? Math.round(s.y) : 1; send(tiles[i], s); });
});
label(); lookUp(); go(true);
requestAnimationFrame((now) => { last = now; wait = Math.max(wait, now + 2200); walk(now); });
addEventListener("load", () => setTimeout(load, 1500)); // so the first change of view has its pictures ready
