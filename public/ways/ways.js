// Several ways to look at one street of pictures. The page looks after its own street. This does the rest: a small copy of each picture
// that flies from where it was to where it's going, a wheel you can push, and which one you tapped.
//
//   view, street, stage   the box, the page's own street in it, and an empty box on top of that for the copies
//   chips                 the row of buttons, each with data-way. The first is the street. Its words are in data-far, data-name and data-say
//   lots                  the street's own places, in order. size, picture, name and body say what each one's copy is like
//   plans                 for each way, (width, height) => where everything goes, from layouts.js
//   land, stand, point, words, pick, changed   what the page does about it
import { half, onWheel } from "./layouts.js";

const svg = (name, attributes = {}) => { const e = document.createElementNS("http://www.w3.org/2000/svg", name); for (const [k, v] of Object.entries(attributes)) e.setAttribute(k, v); return e; };
export { svg };

export function ways(page) {
  const { view, street, stage, lots, plans, still } = page, home = [...page.chips.children][0].dataset.way;
  const chips = new Map([...page.chips.children].map((b) => [b.dataset.way, b])), sizes = lots.map(page.size), bodies = lots.map(page.body);
  const tiles = lots.map((lot, i) => {
    const a = document.createElement("a"), img = new Image(...sizes[i]);
    a.className = "tile"; a.href = "#" + lot.id; a.draggable = img.draggable = false; img.alt = ""; img.decoding = "async";
    a.setAttribute("aria-label", page.name(lot)); a.append(img);
    return a;
  });
  const rim = svg("svg", { class: "rim", viewBox: "-100 -100 200 200", "aria-hidden": "true" }), runner = new Image(320, 320), tags = document.createElement("div");
  runner.className = "runner"; runner.alt = page.runner.alt; tags.className = "tags";
  stage.append(...(page.extras ?? []), rim, runner, tags, ...tiles);

  let way = home, spots = [], hub = null, turn = 0, spin = 0, held = false, arriving = false, takes = 0, wait = 0, loaded = false, pushed = false, pointed = null, back = null;
  // the pictures aren't fetched until somebody might want them
  function load() { if (loaded) return; loaded = true; runner.src = page.runner.src; tiles.forEach((a, i) => { a.firstChild.src = page.picture(lots[i]); }); }

  function plan() {
    const W = view.clientWidth, p = plans[way](W, Math.max(340, Math.min(innerHeight * (W < 700 ? .82 : .66), 720)));
    hub = p.angles ? p : null;
    if (hub) {
      const inside = (hub.R - hub.rim) * 2, big = inside * .5, t = hub.rim / hub.R * 100;
      p.spots = lots.map((_, i) => onWheel(hub, i, turn));
      Object.assign(rim.style, { width: hub.R * 2 + "px", height: hub.R * 2 + "px", left: hub.x - hub.R + "px", top: hub.y - hub.R + "px", transform: `rotate(${turn}rad)` });
      Object.assign(runner.style, { width: big + "px", left: hub.x - big / 2 + "px", top: hub.y + inside / 2 - big * 1.012 + "px" });
      rim.replaceChildren(svg("circle", { class: "inside", r: 100 - t }), svg("circle", { class: "tarmac", r: 100 - t / 2, "stroke-width": t }), svg("circle", { class: "dashes", r: 100 - t * .2, "stroke-width": t * .22, pathLength: 144, "stroke-dasharray": "3.4 2.6" }));
    }
    tags.replaceChildren(...(p.labels ?? []).map((l) => { const e = document.createElement("p"); e.textContent = l.name; e.style.transform = `translate(${l.x}px,${l.y}px) translateY(-100%)`; return e; }));
    p.order ??= [...lots.keys()];
    return p;
  }

  const css = (s, i) => `translate(${s.x - sizes[i][0] * s.k / 2}px,${s.y - sizes[i][1] * s.k / 2}px) rotate(${half(s.r)}rad)`;
  // where a copy has got to right now, even halfway through a move
  function now(a, i) { const m = new DOMMatrix(getComputedStyle(a).transform), w = a.offsetWidth, h = a.offsetHeight; return { x: m.e + w / 2, y: m.f + h / 2, k: w * Math.hypot(m.a, m.b) / sizes[i][0], r: Math.atan2(m.b, m.a) }; }
  // where the real one is on the street
  function box(lot, i, rise = 0) { const a = lot.getBoundingClientRect(), b = view.getBoundingClientRect(), k = a.width / sizes[i][0]; return { x: a.left - b.left + a.width / 2, y: a.bottom - b.top - sizes[i][1] * k / 2 + rise, k, r: 0 }; }
  function send(i, to, from, delay = 0) {
    const a = tiles[i], w = sizes[i][0] * to.k, h = sizes[i][1] * to.k;
    for (const old of a.getAnimations()) old.cancel();
    a.style.width = w + "px"; a.style.height = h + "px"; a.style.transform = css(to, i);
    if (!from) return;
    const r = to.r + half(from.r - to.r);
    a.animate([{ transform: `translate(${from.x - w / 2}px,${from.y - h / 2}px) rotate(${r}rad) scale(${from.k / to.k})` }, { transform: `translate(${to.x - w / 2}px,${to.y - h / 2}px) rotate(${to.r}rad) scale(1)` }], { duration: 820, delay, easing: "cubic-bezier(.45,.05,.2,1)", fill: "backwards" });
  }

  function see(next, lot = page.at(), fast = still) {
    if (next === way && !arriving) return;
    load();
    const id = ++takes, was = way === home && !arriving ? lots.map((l, i) => box(l, i)) : tiles.map(now), from = view.offsetHeight;
    let tall;
    way = next; arriving = false; pointed = null; back = lot;
    view.dataset.way = view.parentElement.dataset.way = way;
    for (const [name, chip] of chips) chip.setAttribute("aria-pressed", name === way);
    stage.hidden = false;
    if (way === home) {
      // the street's laid out behind the scenes, and everybody runs to their place on it
      street.hidden = false; street.style.visibility = "hidden"; arriving = true;
      page.land(lot);
      tall = street.offsetHeight;
      const rise = view.getBoundingClientRect().top - street.getBoundingClientRect().top, picture = lot.querySelector("img");
      lots.forEach((l, i) => send(i, box(l, i, rise), fast ? null : was[i]));
      if (picture) picture.loading = "eager";
      const pause = (ms) => new Promise((r) => setTimeout(r, ms));
      Promise.all([Promise.race([picture?.decode().catch(() => {}), pause(2500)]), pause(fast ? 0 : 860)]).then(() => {
        if (id !== takes) return;
        arriving = false; street.style.visibility = ""; stage.hidden = true; view.style.height = "";
        page.land(lot, true);
      });
    } else {
      let p = plan();
      if (hub) { turn = hub.angles[lots.indexOf(lot)]; spin = 0; p = plan(); }
      tall = p.height; spots = p.spots; street.hidden = true; street.style.visibility = "";
      stage.append(...p.order.map((i) => tiles[i])); // so tabbing goes round the same way as your eyes
      p.order.forEach((i, n) => { tiles[i].style.zIndex = p.stack ? Math.round(spots[i].y) : 1; send(i, spots[i], fast ? null : was[i], n * 340 / lots.length); });
      wait = performance.now() + 1700;
      words();
    }
    view.style.height = from + "px";
    void view.offsetHeight;
    view.style.height = tall + "px";
    page.changed(way);
  }
  // the sign says what you're looking at, or which one you're pointing at
  function words() { const { far, name, say } = chips.get(way).dataset; if (name) page.words(far, name, say); else page.stand(back, true); }

  for (const [name, chip] of chips) chip.addEventListener("click", () => {
    history.replaceState(null, "", name === home ? location.pathname + location.search : "#" + name);
    see(name);
    if (page.chips.getBoundingClientRect().top + parseFloat(view.style.height || 0) + 90 > innerHeight) page.chips.scrollIntoView({ block: "start", behavior: still ? "auto" : "smooth" });
  });
  page.chips.hidden = false;

  // it walks, and the town goes round. you can give it a push. pace is in turns a second
  function roll(time, gone, pace) {
    if (!held) { spin += ((time > wait ? pace * 2 * Math.PI : 0) - spin) * Math.min(1, gone / 900); turn += spin * gone / 1000; }
    tiles.forEach((a, i) => { spots[i] = onWheel(hub, i, turn); a.style.transform = css(spots[i], i); });
    rim.style.transform = `rotate(${turn}rad)`;
    let top = 0;
    hub.angles.forEach((a, i) => { if (Math.abs(half(turn - a)) < Math.abs(half(turn - hub.angles[top]))) top = i; });
    back = lots[top];
    page.stand(back);
    return held || Math.abs(spin) > .004;
  }
  stage.addEventListener("pointerdown", (e) => {
    pushed = false;
    if (!hub || way === home || e.button) return;
    const b = stage.getBoundingClientRect(), angle = (m) => Math.atan2(m.clientY - b.top - hub.y, m.clientX - b.left - hub.x);
    let was = angle(e), then = e.timeStamp, far = 0;
    const pull = (m) => {
      const a = angle(m), d = half(a - was), t = Math.max(1, m.timeStamp - then);
      was = a; then = m.timeStamp; far += Math.abs(d) * hub.R; turn += d; held = true; spin = spin * .6 + d / t * 1000 * .4;
      if (far > 7) pushed = true;
    };
    const drop = () => { held = false; spin = Math.max(-9, Math.min(9, spin)); wait = 0; removeEventListener("pointermove", pull); removeEventListener("pointerup", drop); removeEventListener("pointercancel", drop); };
    addEventListener("pointermove", pull); addEventListener("pointerup", drop); addEventListener("pointercancel", drop);
  });

  // tap one and you're standing outside it. the pictures can overlap, so it goes by which building your finger's on, or right next to
  function nearest(e) {
    const b = stage.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; let best = null, how = Infinity;
    spots.forEach((s, i) => {
      const dx = x - s.x, dy = y - s.y, u = dx * Math.cos(s.r) + dy * Math.sin(s.r), v = dy * Math.cos(s.r) - dx * Math.sin(s.r) - bodies[i].down * s.k, w = bodies[i].w * s.k / 2, h = bodies[i].h * s.k / 2;
      const off = Math.hypot(Math.max(0, Math.abs(u) - w), Math.max(0, Math.abs(v) - h)), d = off + Math.hypot(u / w, v / h) * .01;
      if (off < 14 && d < how) { how = d; best = i; }
    });
    return best === null ? null : lots[best];
  }
  stage.addEventListener("click", (e) => {
    e.preventDefault();
    if (pushed || way === home) return;
    const a = e.detail ? null : e.target.closest?.("a"), lot = a ? lots[tiles.indexOf(a)] : nearest(e);
    if (!lot) return;
    history.replaceState(null, "", "#" + lot.id);
    page.pick(lot);
  });
  const show = (lot) => { if (lot === pointed || way === home || hub) return; pointed = lot; if (lot) page.point(lot); else words(); };
  stage.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse" && !held) show(nearest(e)); });
  stage.addEventListener("pointerleave", () => show(null));
  stage.addEventListener("focusin", (e) => { const i = tiles.indexOf(e.target); if (i < 0) return; if (hub) { turn += half(hub.angles[i] - turn); wait = performance.now() + 5000; spin = 0; } else show(lots[i]); });

  let wide = innerWidth;
  addEventListener("resize", () => {
    if (innerWidth === wide || way === home) { wide = innerWidth; return; } // a phone's address bar coming and going doesn't count
    wide = innerWidth;
    const p = plan(); spots = p.spots; view.style.height = p.height + "px";
    spots.forEach((s, i) => { tiles[i].style.zIndex = p.stack ? Math.round(s.y) : 1; send(i, s); });
  });
  addEventListener("load", () => setTimeout(load, 1500)); // so the first change of view has its pictures ready

  return { see, roll, has: (name) => chips.has(name), get way() { return way; }, get street() { return way === home && !arriving; }, get wheel() { return way !== home && !!hub; } };
}
