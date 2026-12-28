// The walk goes outward from the office, nearest place first. Everything here also works by hand.
const $ = (id) => document.getElementById(id);
const street = $("street"), lots = [...street.children], office = lots[0], rows = new Map([...document.querySelectorAll("#list a")].map((a) => [a.hash.slice(1), a.parentElement]));
const WALK = 210, OPENSEA = "https://opensea.io/item/ethereum/0x55d89273143de3de00822c9271dbcbd9b44b44c6/";
const still = matchMedia("(prefers-reduced-motion: reduce)").matches, place = (lot) => lot.dataset.at.split(",").map(Number);

let at = 0, last = 0, wait = 2200, walking = !still, here = null, stepping = false, trip = null, lunch = null, order = "";
const room = () => Math.max(1, street.scrollWidth - street.clientWidth), done = () => at >= room() - 1;
const middleOf = (lot) => Math.max(0, Math.min(room(), lot.offsetLeft - street.offsetLeft - (street.clientWidth - lot.offsetWidth) / 2));
const label = () => { $("go").textContent = walking ? "Stand still" : done() ? "Back to the office" : "Walk"; };

function lookUp() {
  const middle = street.scrollLeft + street.clientWidth / 2, lot = lots.find((l) => l.offsetLeft - street.offsetLeft + l.offsetWidth > middle) ?? lots.at(-1);
  if (lot === here) return;
  if (here && here === lunch) lunch = null; // lunch is over once you've left
  rows.get(here?.id)?.classList.remove("here");
  here = lot;
  rows.get(lot.id)?.classList.add("here");
  sign();
  const [x, y] = place(lot), [ox, oy] = place(office);
  $("way").setAttribute("d", lot === office ? "" : `M${ox} ${-oy}H${x}V${-y}`);
  $("dot").toggleAttribute("hidden", lot === office);
  $("dot").setAttribute("cx", x);
  $("dot").setAttribute("cy", -y);
}
function sign() {
  const { name, blocks, say, see } = here.dataset;
  $("far").textContent = here === office ? "You’re here" : `${blocks} blocks from the office`;
  $("name").textContent = name;
  $("say").textContent = here === lunch ? order : say;
  $("see").href = OPENSEA + see;
}
function step(on) { if (on !== stepping) { stepping = on; $("walk").classList.toggle("go", on); } }

function walk(now) {
  const gone = Math.min(80, now - last);
  last = now;
  let moving = false;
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
  step(moving);
  if (!trip || trip.lot !== here) lookUp();
  requestAnimationFrame(walk);
}
// goes there at a run, looks at it for a while, then carries on
function visit(lot, stay = 9000) {
  const now = performance.now(), from = street.scrollLeft, far = Math.abs(middleOf(lot) - from) / street.clientWidth;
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
  if (lot === here) sign();
  visit(lot);
});

// tap the map and you go to whichever of ours is nearest
$("map").addEventListener("click", (e) => {
  const box = $("map").getBoundingClientRect(), x = (e.clientX - box.left) / box.width * 73 - 36.5, y = 36.5 - (e.clientY - box.top) / box.height * 73;
  const how = (l) => { const [a, b] = place(l); return Math.hypot(a - x, b - y); };
  visit(lots.reduce((best, l) => (how(l) < how(best) ? l : best)));
  $("walk").scrollIntoView({ block: "end", behavior: still ? "auto" : "smooth" });
});

// a link to one place, like #donut-shop, goes straight there
function go() {
  const lot = lots.find((l) => l.id === decodeURIComponent(location.hash.slice(1)));
  if (!lot) return;
  street.scrollLeft = at;
  visit(lot);
  $("walk").scrollIntoView({ block: "end", behavior: still ? "auto" : "smooth" });
}
$("list").addEventListener("click", (e) => { const a = e.target.closest("a"); if (!a) return; e.preventDefault(); history.replaceState(null, "", a.hash); go(); });
addEventListener("hashchange", go);
addEventListener("resize", () => { if (here && !trip) street.scrollLeft = at = middleOf(here); });
label(); lookUp(); go();
requestAnimationFrame((now) => { last = now; wait = Math.max(wait, now + 2200); walk(now); });
