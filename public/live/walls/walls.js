import { EACH, slot, turn, part, guard, night, today, when, month, neighbours } from "./clock.mjs";
import { arrivals, fetchInto, signedFor, keyOf, link } from "../../wall/chain.mjs";

const $ = (id) => document.getElementById(id), root = document.documentElement;
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const ART = "../../wall/art/", copy = (c, t) => `${c.slice(3, 11)}-${t.slice(0, 16)}`.toLowerCase(); // our own copies, made by scripts/walls-pictures.py
const from = (p) => (p.art ? `../../${p.art}` : ART), whole = (p) => (p.go ? `../../${p.go}` : `https://objkt.com/collections/${p.c}`); // a place we've got has its own pictures and its own page
const still = matchMedia("(prefers-reduced-motion: reduce)"), set = new URLSearchParams(location.search).has("tv");
if (set) root.classList.add("tv");

const { people, pieces } = await (await fetch("art.json")).json();
const N = pieces.length, folk = (p) => p.who.map((i) => people[i]);
let up = -1, shown = "", side = "", held = null, news = null, box = "";

/* the picture, as big as there's room for, whole. the small copy goes up first and the real one goes over it when it's here */
function fit(w, h) {
  const hang = document.querySelector(".hang"), wide = innerWidth >= 860;
  const W = Math.min(hang.clientWidth - 24, 760), H = Math.max(120, hang.clientHeight - (wide ? 140 : 24)), k = Math.min(W / w, H / h);
  return [Math.max(40, Math.round(w * k)), Math.max(40, Math.round(h * k))];
}
function size() {
  const f = $("frame").firstElementChild, p = news ?? pieces[held ?? up];
  if (!f || !p) return;
  if (p.kind === "set") { const n = p.set.length, about = Math.ceil(Math.sqrt(innerWidth >= 860 ? n * 1.5 : n)), cols = [about, about - 1, about + 1].find((c) => n % c === 0) ?? about, rows = Math.ceil(p.set.length / cols), [w] = fit(cols, rows); f.style.width = `${w}px`; f.style.setProperty("--cols", cols); return; }
  const [w, h] = fit(p.w || 1, p.h || 1);
  for (const e of $("frame").children) { e.style.width = `${w}px`; e.style.height = `${h}px`; }
}
function hang(p) {
  const old = $("frame"), a = old.cloneNode(false);
  a.href = p.kind === "set" ? whole(p) : link(p.c, p.t);
  if (p.kind === "set") {
    const g = el("span", p.go ? "set town" : "set");
    for (const [, pic] of p.set) { const i = el("img"); i.src = from(p) + pic; i.alt = ""; g.append(i); }
    a.append(g); a.setAttribute("aria-label", p.name);
  } else {
    const small = el("img"); small.alt = p.by ? `${p.name}, by ${p.by}` : p.name; small.src = p.pic ? ART + p.pic : p.src; a.append(small);
    if (p.pic && p.src && !(still.matches && p.src.endsWith(".mp4"))) {
      const film = p.src.endsWith(".mp4"), big = document.createElement(film ? "video" : "img"), over = () => { if (a.isConnected && small.isConnected) { small.replaceWith(big); size(); } };
      if (film) { big.muted = big.loop = big.autoplay = big.playsInline = true; big.setAttribute("aria-label", small.alt); big.addEventListener("playing", over, { once: true }); big.style.cssText = "position:absolute;width:1px;height:1px;opacity:0"; big.addEventListener("playing", () => { big.style.position = big.style.opacity = ""; }, { once: true }); a.append(big); big.src = p.src; big.play().catch(() => {}); }
      else { big.alt = small.alt; big.addEventListener("load", () => { if (big.naturalWidth < 420) big.style.imageRendering = "pixelated"; over(); }, { once: true }); big.src = p.src; }
    }
  }
  old.replaceWith(a); size();
}
const mini = (c, t) => { const i = el("img"); i.alt = ""; i.decoding = "async"; i.src = `small/${copy(c, t)}.webp`; i.addEventListener("error", () => i.remove(), { once: true }); return i; };
const away = (href, text) => { const a = el("a", "", text); a.href = href; return a; };

/* the card next to it: what it is, what they wrote, then and now */
function write(p) {
  const F = folk(p), who = p.by || "";
  $("name").textContent = p.name; $("by").textContent = p.kind === "set" ? "" : who || "There's no name on the wallet.";
  const f = [];
  if (p.year) f.push(`Made in ${p.year}`);
  if (p.of > 1) f.push(`one of ${p.of.toLocaleString("en-US")}`); else if (p.of === 1) f.push("the only one");
  $("facts").textContent = `${f.length ? `${f.join(", ")}. ` : ""}${p.gift ? `A gift from the artist, ${when(p.at, Date.now())}.` : `Came in ${when(p.at, Date.now())}.`}${p.kind === "play" ? " It's made of code, and it does things if you open it." : p.moves ? " It moves on its own page." : ""}`;
  if (p.fact && !(p.more?.length > 1)) $("facts").textContent += ` ${p.fact[0].toUpperCase()}${p.fact.slice(1)}`;
  $("words").textContent = p.words ? `“${p.words}”` : "";
  const m = $("others"); m.textContent = "";
  for (const [c, t, name] of p.more ?? []) { const a = away(link(c, t), ""); a.append(mini(c, t), name); m.append(a); }
  $("moreby").textContent = p.more?.length > 1 ? `More by ${p.maker ?? who}` : ""; $("fact").textContent = p.fact ?? "";
  const g = $("then"); g.textContent = "";
  const one = F.length === 1 ? F[0] : F.find((x) => x.first) ?? F[0], i = one ? people.indexOf(one) : -1;
  if (one) {
    const add = (t, says) => { const a = away(link(t.c, t.t), ""); a.append(t.pic ? Object.assign(el("img"), { src: ART + t.pic, alt: "" }) : mini(t.c, t.t), says); a.title = t.name; g.append(a); };
    const same = one.first && one.first.c === p.c && one.first.t === p.t;
    if (one.first && !same) add(one.first, `the first one here, ${month(one.first.at)}`);
    add(p, same ? "this was the first one" : "ours");
    if (one.last) add(one.last, `a recent one, ${month(one.last.at)}`);
  }
  $("thenby").textContent = one?.name && g.children.length > 1 ? `${one.name}, then and now` : one?.name ?? "";
  g.hidden = g.children.length < 2; $("near").textContent = i >= 0 ? neighbours(people, i) : "";
  $("line").textContent = p.line ?? "";
  const l = $("links"); l.textContent = "";
  if (p.kind === "set") l.append(away(whole(p), p.says ?? "The whole collection"));
  else { l.append(away(link(p.c, p.t), p.kind === "play" ? "Open it and play" : "The picture’s own page")); for (const x of F) { if (!x.name) continue; if (x.x) l.append(away(`https://x.com/${x.x}`, `@${x.x}`)); l.append(away(`https://objkt.com/users/${x.w[0]}`, `More by ${x.name}`)); } }
  if (i >= 0 && !$("homes").hidden) light(i);
}
function turnTo(name) { if (name === side) return; side = name; for (const s of document.querySelectorAll(".side")) s.classList.toggle("on", s.dataset.part === name); }

const clock = (ms) => new Date(ms).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
function tick() {
  const now = Date.now(), at = slot(now, N);
  root.classList.toggle("night", night(now));
  const [g] = guard(now); if ($("guard").dataset.g !== g) { $("guard").dataset.g = g; $("guard").src = `guards/${g}.png`; }
  if (news && now > news.until) { news = null; shown = ""; }
  if (at.i !== up) { up = at.i; marks(now); }
  const p = news ?? pieces[held ?? up], key = p.c + p.t + (news ? "!" : "");
  if (key !== shown) { shown = key; side = ""; write(p); hang(p); turnTo("label"); held === null || (heldAt = now); }
  const t = held !== null ? ((now - heldAt) / 1000) % EACH : news ? EACH - (news.until - now) / 1000 : at.t;
  turnTo(part(t, folk(p).map((x) => ({ ...x, got: people.filter((y) => y.has.includes(people.indexOf(x))) })), p.more));
  $("bar").style.transform = held !== null ? "scaleX(0)" : `scaleX(${Math.min(1, t / EACH).toFixed(3)})`;
  const n = pieces[(up + 1) % N];
  $("next").textContent = news ? "Just came in. Everybody gets a look at a new one." : held !== null ? "You've stopped here. Everybody else has walked on." : `Next, in ${Math.ceil(at.left)} seconds: ${n.name}${n.by && n.kind !== "set" ? `, by ${n.by}` : ""}.`;
  $("hold").hidden = held !== null || Boolean(news); $("back").hidden = held === null;
  // the next one gets fetched a little early
  if (held === null && at.left < 14 && box !== n.c + n.t) { box = n.c + n.t; if (n.src?.endsWith(".mp4")) { if (!still.matches) fetch(n.src).catch(() => {}); } else if (n.src) new Image().src = n.src; if (n.pic) new Image().src = ART + n.pic; }
}
let heldAt = 0;
const stop = (i) => { held = i; heldAt = Date.now(); shown = ""; news = null; tick(); };
$("hold").addEventListener("click", () => { if (news) return; held = up; heldAt = Date.now(); tick(); });
$("back").addEventListener("click", () => { held = null; shown = ""; tick(); });

/* everything that's come in, newest first, by the day */
const rows = [];
function feed() {
  const list = pieces.map((p, i) => [p, i]).sort((a, b) => (a[0].at < b[0].at ? 1 : a[0].at > b[0].at ? -1 : a[1] - b[1])), now = Date.now();
  let day = "";
  for (const [p, i] of list) {
    if (p.at !== day) { day = p.at; const w = when(day, now).replace(/^on /, ""), li = el("li", "day", w[0].toUpperCase() + w.slice(1)); $("feed").append(li); rows.push({ li }); }
    const li = el("li"), b = el("button"), im = el("img"), s = el("span"), t = el("time");
    b.type = "button"; im.src = from(p) + (p.pic ?? p.set[0][1]); im.alt = ""; im.loading = "lazy"; im.width = im.height = 64;
    s.append(el("b", "", p.name), p.kind === "set" ? "a set" : p.by || "no name on the wallet", p.gift ? ", a gift" : "");
    b.append(im, s, t); b.addEventListener("click", () => { stop(i); $("hall").scrollIntoView({ behavior: still.matches ? "auto" : "smooth" }); });
    li.append(b); $("feed").append(li); rows.push({ li, t, i });
  }
  let n = 0; for (const r of rows) { if (r.t) n++; if (n > 18) r.li.hidden = true; }
  $("more").hidden = false; $("more").textContent = `All ${N} of them`;
  $("more").addEventListener("click", () => { for (const r of rows) r.li.hidden = false; $("more").hidden = true; });
}
function marks(now) { for (const r of rows) if (r.t) { const on = r.i === up; r.t.textContent = on ? "up now" : `up at ${clock(turn(r.i, now, N))}`; r.li.classList.toggle("on", on); } }

/* who has whose. a thread is one having at least one of the other's */
const NS = "http://www.w3.org/2000/svg", dots = [], threads = [];
const sv = (tag, o) => { const e = document.createElementNS(NS, tag); for (const k in o) e.setAttribute(k, o[k]); return e; };
function ring() {
  const linked = people.map((p, i) => i).filter((i) => people[i].name && (people[i].has.length || people.some((q) => q.has.includes(i)))), n = linked.length, R = 440, spot = {};
  if (n < 3) return;
  // whoever's got the most in common sits together: each next chair goes to whoever has the most threads to the last few people seated
  const tied = (a, b) => people[a].has.includes(b) || people[b].has.includes(a), left = new Set(linked), row = [linked.reduce((a, b) => (people[b].has.length > people[a].has.length ? b : a))];
  left.delete(row[0]);
  while (left.size) { const near = row.slice(-6); let best = null, most = -1; for (const j of left) { const k = near.reduce((s, x) => s + (tied(x, j) ? 1 : 0), 0); if (k > most) { most = k; best = j; } } row.push(best); left.delete(best); }
  row.forEach((i, k) => { const a = (k / n) * Math.PI * 2 - Math.PI / 2; spot[i] = [Math.cos(a) * R, Math.sin(a) * R]; });
  const s = $("ring"), seen = new Set(); let both = 0;
  for (const a of row) for (const b of people[a].has) {
    if (!spot[b]) continue; const k = a < b ? `${a}-${b}` : `${b}-${a}`; if (seen.has(k)) { both++; continue; } seen.add(k);
    const [x, y] = spot[a], [u, v] = spot[b], path = sv("path", { d: `M${x.toFixed(0)} ${y.toFixed(0)}Q${((x + u) * 0.12).toFixed(0)} ${((y + v) * 0.12).toFixed(0)} ${u.toFixed(0)} ${v.toFixed(0)}` }); threads.push([a, b, path]); s.append(path);
  }
  const r = Math.min(26, (Math.PI * R) / n - 1.5);
  for (const i of row) {
    const p = pieces.find((x) => x.who.includes(i)), g = sv("g", {}), [x, y] = spot[i], id = `c${i}`;
    const clip = sv("clipPath", { id }); clip.append(sv("circle", { cx: x, cy: y, r })); g.append(clip, sv("circle", { cx: x, cy: y, r }), sv("image", { href: ART + p.pic, x: x - r, y: y - r, width: r * 2, height: r * 2, preserveAspectRatio: "xMidYMid meet", "clip-path": `url(#${id})` }));
    const t = sv("title", {}); t.textContent = people[i].name; g.append(t); g.addEventListener("click", () => { picked = true; light(i); }); dots[i] = g; s.append(g);
  }
  for (const i of [...row].sort((a, b) => people[a].name.localeCompare(people[b].name))) { const o = el("option", "", people[i].name); o.value = i; $("find").append(o); }
  $("find").addEventListener("change", (e) => { picked = true; light(+e.target.value); });
  $("homesay").textContent = `We didn't know this when we bought them. ${n} of the people on our walls are joined up: a thread means one of them has something by the other at home. In ${both} pairs, each has one by the other.`;
  $("homes").hidden = false;
}
let picked = false, lit = -1;
function light(i) {
  if (!dots[i] || (picked && lit >= 0 && arguments.length === 1 && i === lit)) return;
  lit = i; const near = new Set();
  for (const [a, b, e] of threads) { const on = a === i || b === i; e.classList.toggle("on", on); if (on) { near.add(a === i ? b : a); e.parentNode.insertBefore(e, dots.find(Boolean)); } }
  dots.forEach((g, j) => { g.classList.toggle("me", j === i); g.classList.toggle("lit", near.has(j)); });
  $("find").value = String(i); $("ringsay").textContent = neighbours(people, i);
}

/* anything the office has bought since the list was written breaks in, for everybody who's here */
const known = new Set(pieces.flatMap((p) => (p.set ? p.set.map(([t]) => `${p.c}/${t}`) : [keyOf(p)])));
async function listen() {
  if (document.hidden) return;
  try {
    const last = pieces.map((p) => p.at).sort().at(-1), fresh = (await arrivals(fetch.bind(window), last)).filter((p) => !known.has(keyOf(p))).slice(0, 12);
    for (const p of fresh.reverse()) {
      known.add(keyOf(p)); if (!(await signedFor(fetch.bind(window), p))) continue;
      if (p.at >= today(Date.now())) {
        const pic = new Image(), here = await fetchInto(pic, p.pics);
        if (here) news = { ...p, who: [], kind: "img", w: pic.naturalWidth || 400, h: pic.naturalHeight || 400, src: pic.src, line: "this one’s just come in. i haven’t written anything yet. i’m still looking.", until: Date.now() + EACH * 1000 }; if (here) { held = null; shown = ""; tick(); }
      }
      const li = el("li"), b = away(link(p.c, p.t), ""); b.append(`${p.name}${p.by ? `, by ${p.by}` : ""}`); li.append(`${when(p.at, Date.now()).replace(/^./, (c) => c.toUpperCase())}: `, b); $("feed").prepend(li);
      if (news) await new Promise((r) => setTimeout(r, EACH * 1000));
    }
  } catch { /* the list we have is still true */ }
}

/* everybody with this page open stands on the floor in front of the picture. it's the same room the rest of the site uses */
const script = (src) => new Promise((ok, no) => { const s = document.createElement("script"); s.src = src; s.dataset.quiet = ""; s.onload = ok; s.onerror = no; document.body.append(s); });
/* a visitor's Noun, the whole of it and nothing behind it */
const noun = (n) => { const O = window.OfficeNoun; n += n > 10 ? 0 : 20; while (/mouse/.test(O.forDay(n).parts?.head?.label ?? "")) n += 1; const o = O.svg(O.forDay(n)); return `data:image/svg+xml,${encodeURIComponent(o.replace(/<rect width="100%" height="100%"[^>]*>/, ""))}`; };
async function company() {
  if (window.top !== window) return;
  await script("/office-traits.js"); await script("/office-noun.js"); await script("/presence/office-presence.js");
  const P = window.OfficePresence, floor = $("floor"), up = new Map(), said = new Set(); let api = null, me = 0;
  const draw = (s) => {
    me = s.myNounId; const all = P.orderRoster(s.sessions, me, location.pathname).filter((x) => x.isYou || x.currentPath.startsWith("/live/walls")).slice(0, innerWidth >= 860 ? 9 : 6), keep = new Set();
    all.forEach((x, i) => {
      const id = `${x.isYou ? "you" : i}:${x.nounId}`; keep.add(id); if (up.has(id)) return;
      const b = el("button", x.isYou ? "you" : ""), im = el("img"); im.alt = ""; im.src = noun(x.nounId); b.type = "button"; b.title = x.isYou ? "This is you" : "Wave"; b.setAttribute("aria-label", x.isYou ? "You" : "Somebody else who's here. Wave at them");
      if (!x.isYou) b.addEventListener("click", () => { if (api?.wave(x.nounId)) hi(up.get(`you:${me}`)); }); b.append(im); floor.append(b); up.set(id, b);
    });
    for (const [id, b] of up) if (!keep.has(id)) { b.remove(); up.delete(id); }
    for (const w of s.waves) { const k = `${w.fromNoun}@${w.at}`; if (said.has(k)) continue; said.add(k); if (Date.now() - w.at < 9000) for (const [id, b] of up) if (id.endsWith(`:${w.fromNoun}`)) hi(b); }
  };
  api = await P.connect({ state: draw }, window);
}
function hi(b) { if (!b) return; b.classList.add("hi"); setTimeout(() => b.classList.remove("hi"), 3000); }

if (!set) { feed(); ring(); }
tick(); setInterval(tick, 250); addEventListener("resize", size);
const hash = decodeURIComponent(location.hash.slice(1)); if (hash) { const i = pieces.findIndex((p) => keyOf(p) === hash); if (i >= 0) stop(i); }
if (!set) { setTimeout(listen, 9000); setInterval(listen, 180000); setTimeout(() => company().catch(() => {}), 2500); }
root.dataset.ready = "1";
