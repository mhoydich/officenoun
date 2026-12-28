// The street walks by itself, at the speed that gets you to the far end in five minutes. Everything here also works by hand.
import { fold, shelves, ring } from "../ways/layouts.js";
import { ways } from "../ways/ways.js";
const $ = (id) => document.getElementById(id);
const street = $("street"), shops = [...street.children], cats = [...document.querySelectorAll(".cat")], rows = new Map([...document.querySelectorAll("#list a")].map((a) => [a.hash.slice(1), a.parentElement]));
const still = matchMedia("(prefers-reduced-motion: reduce)").matches, FIVE_MINUTES = 300, KEY = "dream-street-cats", OBJKT = "https://objkt.com/tokens/KT1RJ6PbjHpwc3M5rw5s2Nbmefwbuwbdxton/";

// every dot of the drawing gets a whole number of the screen's own dots, so nothing smears
function size() {
  const dots = window.devicePixelRatio || 1, want = Math.max(1, Math.min(2, (innerHeight - 420) / 320)), before = where();
  document.documentElement.style.setProperty("--s", Math.max(1, Math.round(want * dots) / dots));
  street.scrollLeft = at = before * room();
}
const room = () => Math.max(1, street.scrollWidth - street.clientWidth), where = () => street.scrollLeft / room();

let at = 0, last = 0, wait = 1500, walking = !still, here = null, stepping = false;
const button = $("go"), done = () => look.street && at >= room() - 1;
const label = () => { button.textContent = walking ? "Stand still" : done() ? "Go round again" : "Walk"; button.hidden = look.way !== "walk" && !look.wheel; };

function lookUp() {
  const middle = street.scrollLeft + street.clientWidth / 2;
  stand(shops.find((s) => s.offsetLeft - street.offsetLeft + s.offsetWidth > middle) ?? shops.at(-1));
}
function stand(shop, again) {
  if (shop === here && !again) return;
  here = shop;
  sign(shop);
}
function sign(shop) {
  $("say").hidden = true;
  $("no").textContent = shop.dataset.no;
  $("name").textContent = shop.dataset.name;
  $("see").hidden = !shop.dataset.see;
  if (shop.dataset.see) $("see").href = OBJKT + shop.dataset.see;
}
function step(on) { if (on !== stepping) { stepping = on; $("walk").classList.toggle("go", on); } }
function walk(now) {
  const gone = Math.min(80, now - last), on = walking && now > wait && !document.hidden;
  last = now;
  if (look.wheel) step(look.roll(now, gone, on ? 1 / FIVE_MINUTES : 0));
  else if (look.street) {
    const moved = Math.abs(street.scrollLeft - at) > 3, go = on && !moved;
    if (moved) { at = street.scrollLeft; wait = Math.max(wait, now + 1200); } // somebody's swiping, so let it run out
    if (go) {
      at = Math.min(room(), at + room() * gone / 1000 / FIVE_MINUTES);
      street.scrollLeft = at;
      if (done()) { walking = false; label(); }
    }
    step(go || moved);
    lookUp();
  } else step(false);
  requestAnimationFrame(walk);
}
for (const kind of ["pointerdown", "touchmove", "wheel", "keydown"]) street.addEventListener(kind, () => { wait = performance.now() + 2500; }, { passive: true });
// a mouse can pull the street along
street.addEventListener("pointerdown", (e) => {
  if (e.pointerType !== "mouse" || e.button) return;
  const from = e.clientX + street.scrollLeft, pull = (m) => { street.scrollLeft = from - m.clientX; };
  addEventListener("pointermove", pull);
  addEventListener("pointerup", () => removeEventListener("pointermove", pull), { once: true });
});
button.addEventListener("click", () => {
  if (!walking && done()) street.scrollLeft = at = 0;
  walking = !walking; wait = 0; label();
});

// the cats you've met stay met on this device
let met = new Set();
try { met = new Set(JSON.parse(localStorage.getItem(KEY)) ?? []); } catch { /* it's fine, start again */ }
const home = (cat) => cat.parentElement.id;
function count() {
  let n = 0;
  for (const cat of cats) { const yes = met.has(home(cat)); if (yes) n++; cat.setAttribute("aria-pressed", yes); rows.get(home(cat))?.classList.toggle("met", yes); }
  $("cats").textContent = n === cats.length ? `All ${n} cats. That’s everybody.` : `${n} of ${cats.length} cats`;
  document.querySelector("[data-way=cats]").dataset.name = n === cats.length ? "You’ve met them all" : `${cats.length - n} still to find`;
}
for (const cat of cats) cat.addEventListener("click", () => {
  met.add(home(cat)); count();
  try { localStorage.setItem(KEY, JSON.stringify([...met])); } catch { /* then it's only for today */ }
});

// ---- the other ways of looking ----
const all = [...shops.keys()], sizes = shops.map((s) => { const i = s.querySelector("img"); return i ? [+i.getAttribute("width"), +i.getAttribute("height")] : [300, 300]; });
const JOBS = ["Food", "Shops", "Fun", "Houses", "Elsewhere", "Errands", "Not ours"].map((name) => [name, all.filter((i) => shops[i].dataset.job === name)]);
// the first spot goes to the first in line, and so on
const line = (p, order) => { const spots = []; order.forEach((shop, i) => { spots[shop] = p.spots[i]; }); return { ...p, spots, order }; };
function shelf(groups, W, H) {
  const some = groups.filter((g) => g[1].length), p = shelves(some.map((g) => g[1].map((i) => sizes[i])), W, H);
  p.labels.forEach((l, i) => { l.name = some[i][0]; });
  return line(p, some.flatMap((g) => g[1]));
}
const plans = {
  all: (W, H) => fold(sizes, W, H),
  height(W, H) { const order = [...all].sort((a, b) => shops[a].dataset.tall - shops[b].dataset.tall); return line(fold(order.map((i) => sizes[i]), W, H, true), order); },
  job: (W, H) => shelf(JOBS, W, H),
  cats: (W, H) => shelf([["To find", all.filter((i) => shops[i].querySelector(".cat") && !met.has(shops[i].id))], ["Met", all.filter((i) => met.has(shops[i].id))], ["No cat", all.filter((i) => !shops[i].querySelector(".cat"))]], W, H),
  wheel: (W, H) => ring(sizes, W, H),
};
const middleOf = (shop) => Math.max(0, Math.min(room(), shop.offsetLeft - street.offsetLeft - (street.clientWidth - shop.offsetWidth) / 2));
const look = ways({
  view: $("view"), street, stage: $("stage"), chips: $("ways"), lots: shops, plans, still,
  size: (shop) => sizes[shops.indexOf(shop)], picture: (shop) => shop.querySelector("img")?.getAttribute("src") ?? "art/35.svg", name: (shop) => `${shop.dataset.no}, ${shop.dataset.name}`,
  body: (shop) => { const [w, h] = sizes[shops.indexOf(shop)]; return { w, h, down: 0 }; },
  runner: { src: "post.svg", alt: "The Noun with a mailbox for a head, walking inside a wheel with the whole street on the outside." },
  at: () => here, stand, point: sign, pick: visit, changed: label,
  land(shop, there) { street.scrollLeft = at = middleOf(shop); stand(shop, true); if (there) wait = Math.max(wait, performance.now() + 1500); },
  words(far, name, say) { $("no").textContent = far; $("name").textContent = name; $("say").textContent = say; $("say").hidden = false; $("see").hidden = true; },
});
function visit(shop) {
  if (look.way !== "walk") look.see("walk", shop);
  else street.scrollLeft = at = middleOf(shop);
  wait = performance.now() + 9000; label();
}

// a link to one shop, like #no-17, goes straight there. a link to a way of looking, like #wheel, starts with that
function go(first) {
  const name = decodeURIComponent(location.hash.slice(1)), shop = shops.find((s) => s.id === name);
  if (look.has(name)) { look.see(name, here, first === true || still); return; }
  if (!shop) return;
  visit(shop);
  $("walk").scrollIntoView({ block: "end" });
}
$("list").addEventListener("click", (e) => { const a = e.target.closest("a"); if (!a) return; e.preventDefault(); history.replaceState(null, "", a.hash); go(); });
addEventListener("hashchange", go);
addEventListener("resize", () => { if (look.street) size(); });
size(); count(); label(); lookUp(); go(true);
requestAnimationFrame((now) => { last = now; wait += now; walk(now); });
