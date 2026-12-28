// The other ways of looking at the wall. The flying is in ../ways/, and this says what goes where.
// What each picture's like comes from ways.json, which scripts/wall-ways.py makes. The frames don't need any of this.
import { blocks, fold, onWheel, rings, shelves } from "../ways/layouts.js";
import { ways } from "../ways/ways.js";
const $ = (id) => document.getElementById(id), still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const WHERE = { solana: ["Solana", "Solana"], hen: ["Hic et Nunc", "Hic et Nunc, on Tezos"], open: ["open objkt", "open objkt, on Tezos"], aka: ["akaSwap", "akaSwap, on Tezos"], "8bidou": ["8bidou", "8bidou, on Tezos"], versum: ["Versum", "Versum, on Tezos"], own: ["A place of their own", "a collection of their own, on Tezos"] };
const ROUND = 300, commas = (n) => n.toLocaleString("en-US"), words = (n) => ["none", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"][n] ?? String(n);

/** all is a list of {img, piece, like}: the picture in its frame, what's on its label, and what ways.json says about it. */
export function look(all, link) {
  const every = [...all.keys()], lots = all.map((a) => a.img), at = new Map(lots.map((l, i) => [l, i])), of = (lot) => all[at.get(lot)];
  const sizes = all.map(({ piece: p }) => [p.w / p.h * 100, 100]);
  // red round to pink, and then the grays from white to black
  const gray = (i) => all[i].like.hue === null, colors = [...every].sort((a, b) => gray(a) - gray(b) || (gray(a) ? all[b].like.light - all[a].like.light : (all[a].like.hue + 345) % 360 - (all[b].like.hue + 345) % 360)), rank = [];
  colors.forEach((i, n) => { rank[i] = n; });
  const by = (list) => [...list].sort((a, b) => rank[a] - rank[b]), group = (key) => { const m = new Map(); for (const i of every) { const k = key(all[i]); m.set(k, [...(m.get(k) ?? []), i]); } return [...m]; };
  const artists = group((a) => a.like.who).filter(([who]) => who), many = artists.filter((g) => g[1].length > 1).sort((a, b) => b[1].length - a[1].length), once = by([...artists.filter((g) => g[1].length === 1).flatMap((g) => g[1]), ...every.filter((i) => !all[i].like.who)]);
  const moves = by(every.filter((i) => all[i].like.moves)), play = by(every.filter((i) => all[i].like.play && !all[i].like.moves)), quiet = by(every.filter((i) => !all[i].like.moves && !all[i].like.play));
  const places = Object.keys(WHERE).map((w) => [WHERE[w][0], by(every.filter((i) => all[i].like.at === w))]).filter((g) => g[1].length), solana = every.filter((i) => all[i].like.at === "solana").length;
  const measured = every.filter((i) => all[i].like.px).sort((a, b) => all[a].like.px - all[b].like.px), code = by(every.filter((i) => !all[i].like.px));

  // the first spot goes to the first in line, and so on
  const line = (p, order) => { const spots = []; order.forEach((i, n) => { spots[i] = p.spots[n]; }); return { ...p, spots, order }; };
  const named = (p, groups) => { p.labels.forEach((l, i) => { l.name = groups[i][0]; }); return line(p, groups.flatMap((g) => g[1])); };
  const shelf = (groups, W, H) => named(shelves(groups.map((g) => g[1].map((i) => sizes[i])), W, H), groups);
  const less = (W, H) => W < 700 ? Math.max(330, H - 112) : H; // on a phone the sign takes some of the room
  // the same place on every ring, round to round: the least colorful in the middle, everybody else by color, and the dark ones furthest out
  function wheel(W, H) {
    const p = rings(all.length, W - 12, less(W, H) - 12), dull = [...every].sort((a, b) => all[a].like.vivid - all[b].like.vivid), grays = dull.filter(gray).length;
    let inner = 0, holds = 0;
    while (inner < p.many.length - 1 && Math.abs(holds + p.many[inner] - grays) < Math.abs(holds - grays)) holds += p.many[inner++];
    const middle = new Set(dull.slice(0, holds)), round = (ok) => p.places.map((q, i) => ({ ...q, i })).filter(ok).sort((a, b) => a.angle - b.angle || a.ring - b.ring), put = [];
    const light = [...middle].sort((a, b) => all[b].like.light - all[a].like.light), there = light.filter((_, n) => n % 2 === 0), back = light.filter((_, n) => n % 2).reverse();
    round((q) => q.ring < inner).forEach((q, n) => { put[[...there, ...back][n]] = q; });
    const rest = colors.filter((i) => !middle.has(i)).sort((a, b) => ((all[a].like.hue ?? 0) + 345) % 360 - ((all[b].like.hue ?? 0) + 345) % 360), out = round((q) => q.ring >= inner), wide = p.many.length - inner;
    for (let n = 0; n < rest.length; n += wide) { const q = out.slice(n, n + wide).sort((a, b) => a.ring - b.ring), some = rest.slice(n, n + wide).sort((a, b) => all[b].like.light - all[a].like.light); q.forEach((s, j) => { put[some[j]] = s; }); }
    return { ...p, x: W / 2, y: p.y + 6, height: p.height + 12, angles: every.map((i) => put[i].angle), far: every.map((i) => put[i].far), ks: every.map((i) => p.size * .95 / Math.max(...sizes[i])), order: [...every].sort((a, b) => put[a].ring - put[b].ring || put[a].angle - put[b].angle) };
  }
  const plans = {
    all: (W, H) => fold(sizes, W, less(W, H)),
    color: (W, H) => line(fold(colors.map((i) => sizes[i]), W, less(W, H)), colors),
    artist: (W, H) => shelf([...many, ["One each", once]], W, less(W, H)),
    chain: (W, H) => shelf(places, W, less(W, H)),
    moving(W, H) { const g = [[`These move`, moves], ["You can play with these", play], ["These hold still", quiet]].filter((x) => x[1].length); return named(blocks(g.map((x) => x[1].map((i) => sizes[i])), g.map((x) => x[1] === moves ? 58 : x[1] === play ? 18 : 24), W, less(W, H)), g); },
    // a square root would be true to size, but then you couldn't see the small ones at all
    size(W, H) {
      const order = [...measured, ...code], long = order.map((i) => (all[i].like.px || 1400) ** .36), scaled = order.map((i, n) => sizes[i].map((v) => v * long[n] / Math.max(...sizes[i]))), p = line(fold(scaled, W, less(W, H), true), order);
      order.forEach((i, n) => { p.spots[i] = { ...p.spots[i], k: p.spots[i].k * long[n] / Math.max(...sizes[i]) }; });
      return p;
    },
    wheel,
  };

  const people = artists.length, small = measured.length ? all[measured[0]].like.px : 0, big = measured.length ? all[measured.at(-1)].like.px : 0;
  const about = {
    all: ["Everything at once", `${all.length} pictures`, "Tap one to see whose it is."],
    artist: ["By artist", `${people} people`, `${many[0][0]} made ${words(many[0][1].length)} of them. Most people made one.`],
    color: ["By color", "Red round to pink, then the grays", "The owl sorted them. It took him all night."],
    moving: ["By how much they move", `${moves.length} that move`, still ? "They’re holding still, because your phone or computer’s asked for less movement." : `And ${words(play.length)} you can play with.`],
    chain: ["By chain", `${all.length - solana} on Tezos, ${words(solana)} on Solana`, "And where on Tezos each one was put up."],
    size: ["By size", `${small} dots to ${commas(big)}`, "The ones at the end are made of code, so they’re as big as you like."],
  };
  for (const [way, [far, name, say]] of Object.entries(about)) Object.assign(document.querySelector(`#ways [data-way=${way}]`).dataset, { far, name, say });

  // ---- the sign ----
  let picked = null, finger = false, going = !still, last = 0, running = false;
  const go = $("go"), see = $("see");
  function sign(far, name, say, lot) {
    $("far").textContent = far; $("name").textContent = name; $("say").textContent = say;
    const one = lot && of(lot); $("pic").hidden = see.hidden = !one;
    if (one) { $("pic").src = `small/${one.piece.pic}`; see.href = link(one); see.textContent = one.like.play ? "Play" : "See it"; }
    mark(lot);
  }
  function show(lot) {
    const { piece, like } = of(lot), who = like.who ? `by ${like.who}` : "there’s no name on the wallet";
    sign(who, piece.name, say.way === "size" ? (like.px ? `${commas(like.px)} dots across` : "It’s made of code, so it hasn’t got a size.") : say.way === "chain" ? `It was put up on ${WHERE[like.at][1]}.`.replace("up on a", "up in a") : like.line ?? "", lot);
  }
  let marked = null;
  function mark(lot) { if (lot === marked) return; if (marked) tiles[at.get(marked)].classList.remove("here"); marked = lot ?? null; if (marked) tiles[at.get(marked)].classList.add("here"); }

  const say = ways({
    view: $("view"), street: $("wall"), stage: $("stage"), chips: $("ways"), lots, plans, still,
    size: (lot) => sizes[at.get(lot)], body: (lot) => { const [w, h] = sizes[at.get(lot)]; return { w, h, down: 0 }; },
    picture: (lot) => `small/${of(lot).piece.pic}`, name: (lot) => `${of(lot).piece.name}, ${of(lot).like.who ? `by ${of(lot).like.who}` : "nobody’s name on it"}`,
    runner: { src: "brush.svg", alt: "A Noun with a paintbrush for a head and a rainbow shirt, walking inside a wheel of pictures." },
    at: () => picked ?? lots[colors[0]], // so the wheel starts with red at the top
    land(lot, there) { if (there && picked) { lot.closest("li").scrollIntoView({ block: "center" }); frame(lot); } },
    stand: show, point: show, words: (far, name, text) => sign(far, name, text),
    // a mouse has already had a look, so a click goes there. a finger gets the sign first, and goes on the second tap
    pick(lot) {
      if (finger && lot !== picked) { picked = lot; show(lot); history.replaceState(null, "", `#${say.way}`); return; }
      history.replaceState(null, "", `#${say.way}`);
      location.href = link(of(lot));
    },
    changed,
  });
  const tiles = [...document.querySelectorAll("#stage .tile")];
  $("stage").addEventListener("pointerdown", (e) => { finger = e.pointerType !== "mouse"; }, true);
  $("stage").addEventListener("keydown", () => { finger = false; }, true);

  // small copies are enough, unless a picture's big on the screen or it's supposed to be moving
  function dress() {
    tiles.forEach((a, i) => {
      const { piece, like } = all[i], src = say.way === "moving" && going && like.moves ? `small/${like.moves}` : say.way === "size" && a.offsetWidth * devicePixelRatio > 210 ? `art/${piece.pic}` : `small/${piece.pic}`, img = a.firstChild;
      if (img.src && img.getAttribute("src") !== src) img.src = src;
    });
  }
  function changed(way) {
    picked = null; mark(null);
    $("sign").hidden = way === "frames";
    go.hidden = way !== "wheel" && way !== "moving"; label();
    dress();
    if (way === "wheel" && !running) { running = true; requestAnimationFrame((now) => { last = now; roll(now); }); }
  }
  function roll(now) {
    if (!say.wheel) { running = false; return; }
    const gone = Math.min(80, now - last); last = now;
    const on = say.roll(now, gone, going && !document.hidden ? 1 / ROUND : 0);
    $("stage").classList.toggle("go", on);
    requestAnimationFrame(roll);
  }
  const label = () => { go.textContent = going ? "Hold still" : say.way === "wheel" ? "Go round" : "Let them move"; };
  go.addEventListener("click", () => { going = !going; label(); dress(); });

  // a link to one picture, like #horatio, goes to its frame. a link to a way of looking, like #color, starts with that
  function frame(lot) { document.querySelector("#wall .here")?.classList.remove("here"); lot.closest("li").classList.add("here"); }
  function arrive(first) {
    const name = decodeURIComponent(location.hash.slice(1)), lot = lots.find((l) => l.id === name);
    if (say.has(name)) { say.see(name, undefined, first === true || still); if (first === true) $("ways").scrollIntoView({ block: "start" }); return; }
    if (!lot) return;
    if (say.way !== "frames") { say.see("frames", lot); picked = lot; } else { lot.closest("li").scrollIntoView({ block: "center" }); frame(lot); }
  }
  addEventListener("hashchange", arrive);
  arrive(true);
  let moved = false; // once somebody's scrolled, the page stays where they put it
  for (const kind of ["pointerdown", "wheel", "touchmove", "keydown"]) addEventListener(kind, () => { moved = true; }, { once: true, passive: true });
  // what came in after the list was written has a frame, but nobody's looked at it yet, so it can't be sorted
  return { late(n) { document.querySelector("#ways [data-way=all]").dataset.say = `Tap one to see whose it is. ${n === 1 ? "One more’s" : `${words(n)[0].toUpperCase() + words(n).slice(1)} more are`} at the framer’s.`; if (!moved && say.way === "frames" && location.hash) arrive(); } };
}
