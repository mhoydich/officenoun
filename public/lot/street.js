// Everything that's gone up on Anybody Street so far, and five ways to look at it.
import { SIZE, lives, scaffold, shade, sign, tall, unpack, who } from "./draw.js";
import { grid, wheel, GROUND, LINE, SQUARE } from "../ways/layouts.js";
import { ways } from "../ways/ways.js";
import { picture, still } from "./board.js";
const $ = (id) => document.getElementById(id), ACROSS = SIZE + 14, PX = 10, EACH = 6; // a photo has seven squares of sky on both sides, and you walk past a building in six seconds

function photo(art) {
  const c = document.createElement("canvas"); c.width = c.height = ACROSS * PX;
  c.getContext("2d").drawImage(picture(art, PX), 7 * PX, Math.round(GROUND * ACROSS * PX) - SIZE * PX);
  return c.toDataURL();
}
const words = {
  up: (b) => [`No. ${b.no}`, b.name, `${lives(b.art)}${b.by ? ` Built by ${b.by}.` : ""}`],
  yours: (b) => ["Only you can see this one", b.name, "Everybody else sees scaffolding until the front desk’s had a look."],
  site: () => ["Not open yet", "Going up", "The front desk’s having a look at it first."],
  free: () => ["The end of the street", "An empty lot", "It’s yours if you want it."],
};
const paste = (lot, b) => {
  const img = lot.firstElementChild, noun = lot.lastElementChild, n = who(b.art);
  img.src = b.photo = photo(b.art); img.alt = b.kind === "free" ? "An empty lot, with a sign that says YOURS." : b.kind === "site" ? "Scaffolding, with a question mark on the door." : `A drawing of a building called ${b.name}.`;
  noun.hidden = b.kind === "site" || b.kind === "free"; noun.style.backgroundPosition = `${n % 16 / 15 * 100}% ${Math.floor(n / 16) / 3 * 100}%`;
};

// list is every building in order: { kind, id, no, name, by, art }. The empty lot goes on the end
export function town(list, { build }) {
  const street = $("street"), all = [...list.map((b) => ({ ...b, art: b.kind === "site" ? scaffold() : typeof b.art === "string" ? unpack(b.art) : b.art })), { kind: "free", id: "free", art: sign("YOURS") }], of = new Map();
  const lots = all.map((b) => { const lot = document.createElement("div"); lot.className = "lot"; lot.id = b.id; lot.append(new Image(ACROSS * PX, ACROSS * PX), document.createElement("i")); lot.firstElementChild.decoding = "async"; paste(lot, b); of.set(lot, b); return lot; });
  street.replaceChildren(...lots);

  let at = 0, last = 0, wait = 0, walking = !still, here = null, stepping = false, trip = null, near = false;
  const room = () => Math.max(1, street.scrollWidth - street.clientWidth), done = () => look.street && at >= room() - 1;
  const middleOf = (lot) => Math.max(0, Math.min(room(), lot.offsetLeft - street.offsetLeft - (street.clientWidth - lot.offsetWidth) / 2));
  const label = () => { $("walking").textContent = walking ? "Stand still" : done() ? "Back to No. 1" : "Walk"; $("walking").hidden = look.way !== "walk" && !look.wheel; };
  const write = (far, name, say) => { $("far").textContent = far; $("title-of").textContent = name; $("say").textContent = say; };
  const read = (lot) => write(...words[of.get(lot).kind](of.get(lot)));
  const stand = (lot, again) => { if (lot === here && !again) return; here = lot; read(lot); };
  const lookUp = () => { const middle = street.scrollLeft + street.clientWidth / 2; stand(lots.find((l) => l.offsetLeft - street.offsetLeft + l.offsetWidth > middle) ?? lots.at(-1)); };
  function visit(lot, stay = 7000) {
    const now = performance.now();
    if (look.way !== "walk") { look.see("walk", lot); wait = now + stay; return; }
    const from = street.scrollLeft, far = Math.abs(middleOf(lot) - from) / street.clientWidth;
    trip = still ? null : { lot, from, start: now, takes: Math.min(2600, 700 + far * 120) };
    if (still) { street.scrollLeft = at = middleOf(lot); lookUp(); }
    wait = now + (trip?.takes ?? 0) + stay; label();
  }
  function walk(now) {
    const gone = Math.min(80, now - last); last = now;
    let moving = false;
    if (!near) return requestAnimationFrame(walk);
    if (look.wheel) moving = look.roll(now, gone, walking && now > wait && !document.hidden ? 1 / (EACH * lots.length) : 0);
    else if (look.street) {
      if (trip) {
        const t = Math.min(1, (now - trip.start) / trip.takes), ease = t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
        street.scrollLeft = at = trip.from + (middleOf(trip.lot) - trip.from) * ease; moving = true;
        if (t === 1) { trip = null; label(); }
      } else {
        const swiped = Math.abs(street.scrollLeft - at) > 3;
        if (swiped) { at = street.scrollLeft; wait = Math.max(wait, now + 1200); label(); } // somebody's swiping, so let it run out
        const on = walking && now > wait && !document.hidden;
        if (on) { street.scrollLeft = at = Math.min(room(), at + street.firstElementChild.offsetWidth * gone / 1000 / EACH); if (done()) { walking = false; label(); } }
        moving = on || swiped;
      }
      lookUp();
    }
    if (moving !== stepping) $("walk").classList.toggle("go", stepping = moving);
    requestAnimationFrame(walk);
  }
  for (const kind of ["pointerdown", "touchmove", "wheel", "keydown"]) street.addEventListener(kind, () => { trip = null; at = street.scrollLeft; wait = performance.now() + 2500; }, { passive: true });
  street.addEventListener("pointerdown", (e) => { // a mouse can pull the street along
    if (e.pointerType !== "mouse" || e.button) return;
    const from = e.clientX + street.scrollLeft, pull = (m) => { street.scrollLeft = from - m.clientX; };
    addEventListener("pointermove", pull); addEventListener("pointerup", () => removeEventListener("pointermove", pull), { once: true });
  });

  const line = (p, key) => { const order = [...lots.keys()].sort((a, b) => key(all[a].art) - key(all[b].art) || a - b), spots = []; order.forEach((lot, i) => { spots[lot] = p.spots[i]; }); return { ...p, spots, order }; };
  const look = ways({
    view: $("view"), street, stage: $("stage"), chips: $("ways"), lots, still,
    plans: { all: (W, H) => grid(lots.length, W, H), height: (W, H) => line(grid(lots.length, W, H), tall), color: (W, H) => line(grid(lots.length, W, H), shade), wheel: (W, H) => wheel(lots.length, W, H) },
    size: () => [SQUARE, SQUARE], picture: (lot) => of.get(lot).photo, name: (lot) => words[of.get(lot).kind](of.get(lot)).slice(0, 2).reverse().join(", "),
    body: (lot) => { const h = tall(of.get(lot).art) * SQUARE / ACROSS + 40; return { w: LINE * SQUARE, h, down: (GROUND - .5) * SQUARE - h / 2 }; },
    runner: { src: "house.svg", alt: "The Noun with a house for a head, walking inside a wheel with the whole street on the outside." },
    at: () => here, stand, point: read, pick: (lot) => visit(lot), changed: label, words: write,
    land(lot, there) { trip = null; street.scrollLeft = at = middleOf(lot); here = null; stand(lot); if (there) wait = Math.max(wait, performance.now() + 1500); },
  });
  $("walking").addEventListener("click", () => {
    if (!walking && done()) { walking = !still; visit(lots[0], 2500); return; }
    trip = null; at = street.scrollLeft; walking = !walking; wait = 0; label();
  });
  $("mine").addEventListener("click", build);
  addEventListener("resize", () => { if (look.street && here && !trip) street.scrollLeft = at = middleOf(here); });
  if (window.IntersectionObserver) new IntersectionObserver(([e]) => { if (e.isIntersecting && !near) wait = Math.max(wait, performance.now() + 1600); near = e.isIntersecting; }, { threshold: .2 }).observe($("walk")); else near = true;
  label(); lookUp(); requestAnimationFrame((now) => { last = now; walk(now); });

  return {
    // a link to one building, like #7, or to a way of looking, like #wheel
    go(name, first) {
      const lot = lots.find((l) => l.id === name);
      if (look.has(name)) look.see(name, here, first || still); else if (lot) { if (look.street) street.scrollLeft = at; visit(lot); } else return false;
      near = true; $("street-so-far").scrollIntoView({ block: "start", behavior: first || still ? "auto" : "smooth" }); return true;
    },
    // the empty lot isn't empty any more
    moveIn(b) { const lot = lots.at(-1); of.set(lot, Object.assign(all.at(-1), { ...b, kind: "yours", id: "free" })); paste(lot, all.at(-1)); for (const img of $("stage").querySelectorAll("a[href='#free'] img")) img.src = all.at(-1).photo; if (here === lot) read(lot); },
  };
}
