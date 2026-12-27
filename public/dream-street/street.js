// The street walks by itself, at the speed that gets you to the far end in five minutes. Everything here also works by hand.
const $ = (id) => document.getElementById(id);
const street = $("street"), shops = [...street.children], cats = [...document.querySelectorAll(".cat")], rows = new Map([...document.querySelectorAll("#list a")].map((a) => [a.hash.slice(1), a.parentElement]));
const FIVE_MINUTES = 300, KEY = "dream-street-cats", OBJKT = "https://objkt.com/tokens/KT1RJ6PbjHpwc3M5rw5s2Nbmefwbuwbdxton/";

// every dot of the drawing gets a whole number of the screen's own dots, so nothing smears
function size() {
  const dots = window.devicePixelRatio || 1, want = Math.max(1, Math.min(2, (innerHeight - 420) / 320)), before = where();
  document.documentElement.style.setProperty("--s", Math.max(1, Math.round(want * dots) / dots));
  street.scrollLeft = at = before * room();
}
const room = () => Math.max(1, street.scrollWidth - street.clientWidth), where = () => street.scrollLeft / room();

let at = 0, last = 0, wait = 1500, walking = !matchMedia("(prefers-reduced-motion: reduce)").matches, here = null, stepping = false;
const button = $("go"), done = () => at >= room() - 1;
const label = () => { button.textContent = walking ? "Stand still" : done() ? "Go round again" : "Walk"; };

function lookUp() {
  const middle = street.scrollLeft + street.clientWidth / 2, shop = shops.find((s) => s.offsetLeft - street.offsetLeft + s.offsetWidth > middle) ?? shops.at(-1);
  if (shop === here) return;
  here = shop;
  $("no").textContent = shop.dataset.no;
  $("name").textContent = shop.dataset.name;
  $("see").hidden = !shop.dataset.see;
  if (shop.dataset.see) $("see").href = OBJKT + shop.dataset.see;
}
function step(on) { if (on !== stepping) { stepping = on; $("walk").classList.toggle("go", on); } }
function walk(now) {
  const gone = Math.min(80, now - last), moved = Math.abs(street.scrollLeft - at) > 3;
  last = now;
  if (moved) { at = street.scrollLeft; wait = Math.max(wait, now + 1200); } // somebody's swiping, so let it run out
  const on = walking && now > wait && !document.hidden;
  if (on) {
    at = Math.min(room(), at + room() * gone / 1000 / FIVE_MINUTES);
    street.scrollLeft = at;
    if (done()) { walking = false; label(); }
  }
  step(on || moved);
  lookUp();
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
button.hidden = false;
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
}
for (const cat of cats) cat.addEventListener("click", () => {
  met.add(home(cat)); count();
  try { localStorage.setItem(KEY, JSON.stringify([...met])); } catch { /* then it's only for today */ }
});

// a link to one shop, like #no-17, goes straight there
function go() {
  const shop = shops.find((s) => s.id === decodeURIComponent(location.hash.slice(1)));
  if (!shop) return;
  street.scrollLeft = at = Math.max(0, Math.min(room(), shop.offsetLeft - street.offsetLeft - (street.clientWidth - shop.offsetWidth) / 2));
  $("walk").scrollIntoView({ block: "end" });
  wait = performance.now() + 6000; label();
}
$("list").addEventListener("click", (e) => { const a = e.target.closest("a"); if (a && a.hash === location.hash) { e.preventDefault(); go(); } });
addEventListener("hashchange", go);
addEventListener("resize", size);
size(); count(); label(); go();
requestAnimationFrame((now) => { last = now; wait += now; walk(now); });
