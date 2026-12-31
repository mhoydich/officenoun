/* the card, and what you do with it. it's all on your phone: there's no account, no server and nothing to send. CC0 */
import { ALL, KINDS, ROOMS, SIDE, clock, deal, first, lines, open, place, roomIn, short, words } from "./deck.js";
import { ACROSS, COLORS, H, HATS, W, draw, tint, top } from "./paint.js";
import * as Sound from "./sound.js";

const $ = (id) => document.getElementById(id), KEY = "office-noun-bingo", FACES = { sofa: 6, party: 35, work: 48 }, BACK = { sofa: 3, party: 2, work: 1 };
let game = null, sheet = null, busy = false;
const any = () => crypto.getRandomValues(new Uint32Array(1))[0], still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(game)); } catch { /* a private window. it still works, it just won't be here later */ } };
const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const noun = (p, k, cls = "noun") => { const s = make("span", { className: cls }); s.setAttribute("aria-hidden", "true"); s.style.cssText = `--k:${k};--x:${p % ACROSS};--y:${Math.floor(p / ACROSS)}`; return s; };
const picks = () => deal(game.kind, game.n), said = (i) => words(game.kind, picks()[i]);

/* ---- which room ---- */
for (const kind of KINDS) { const b = make("button", { type: "button" }, noun(FACES[kind], 3), make("span", { textContent: ROOMS[kind].say })); b.style.background = COLORS[BACK[kind]]; b.onclick = () => start(kind); $("rooms").append(b); }
function start(kind, n = any()) { game = { kind, n, marks: Array(ALL).fill(0) }; keep(); table(); $("card").firstChild.focus({ preventScroll: true }); scrollTo({ top: 0 }); }

/* ---- the card ---- */
/* as big as it goes, with every square of it a whole number of the screen's own dots */
const size = () => { const r = devicePixelRatio || 1; return Math.max(1, Math.floor((($("card").clientWidth / SIDE - 24) / 32) * r) / r); };
function table() {
  $("ask").hidden = !!game; $("play").hidden = !game; $("lead").textContent = game ? `${ROOMS[game.kind].say}. tap a square when it happens.` : "it’s whatever happens in your room tonight.";
  if (!game) return; $("card").replaceChildren(...picks().map((_, i) => { const b = make("button", { type: "button" }, make("span", { className: "word", textContent: said(i) })); b.onclick = () => tap(i); return b; }));
  [...$("card").children].forEach((_, i) => square(i, true)); told();
}
function square(i, quiet) {
  const b = $("card").children[i], on = !!game.marks[i], p = place(game.kind, picks()[i]), won = lines(game.marks).some((l) => l.includes(i)), k = size();
  b.className = (on ? "on" : "") + (won ? " won" : "") + (quiet ? " still" : ""); b.style.cssText = on ? `--tint:${tint(p)};--top:${top(p)};--i:${i % SIDE + Math.floor(i / SIDE)}` : "";
  b.setAttribute("aria-pressed", on); b.setAttribute("aria-label", `row ${Math.floor(i / SIDE) + 1}, column ${i % SIDE + 1}: ${said(i)}${on ? ", " + clock(game.marks[i]) : ""}`);
  b.querySelectorAll(".noun, .hat, time").forEach((e) => e.remove()); if (!on) return;
  b.append(make("time", { textContent: short(game.marks[i]) }), noun(p, k)); if (won) { const h = noun(HATS + i % 4, k, "noun hat"); h.style.setProperty("--top", top(p)); b.append(h); }
}
function tap(i) {
  const was = lines(game.marks).length, on = !game.marks[i]; game.marks[i] = on ? Date.now() : 0; keep(); const now = lines(game.marks), won = now.length > was;
  for (let j = 0; j < ALL; j++) if (j === i || won || now.length !== was) square(j, j !== i && !(won && now.some((l) => l.includes(j)))); told();
  if (on) { Sound.play(won ? "line" : "pop"); if (won) bits(); } navigator.vibrate?.(won ? [40, 60, 40, 60, 120] : 12);
}
/* the line over the card, and the diary under it */
const COUNT = ["", "bingo", "two lines", "three lines", "four lines", "five lines", "six lines", "seven lines", "eight lines", "nine lines", "ten lines"];
function told() {
  const m = game.marks, n = m.filter(Boolean).length, l = lines(m).length, b = first(m), close = !l && [...Array(ALL).keys()].some((i) => { if (m[i]) return false; const t = m.slice(); t[i] = 1; return lines(t).length; });
  $("state").textContent = n === ALL ? "that’s everything. go to bed." : l > 1 ? `${COUNT[l]}. first one at ${clock(b.at)}.` : l ? `bingo, at ${clock(b.at)}.` : close ? "one more and that’s a line." : n ? `${n} so far. four in a line is bingo.` : "four in a line is bingo.";
  const list = m.map((t, i) => ({ t, i })).filter((x) => x.t).sort((x, y) => x.t - y.t); $("night").hidden = !list.length;
  $("diary").replaceChildren(...list.flatMap(({ t, i }) => { const li = [make("li", {}, make("time", { textContent: clock(t) }), make("span", { textContent: said(i) }))]; if (b && t === b.at && b.line.includes(i)) li.push(make("li", { className: "bingo" }, make("span"), make("span", { textContent: "bingo" }))); return li; }));
  $("show").textContent = l ? "show somebody" : n ? "show somebody" : "send this card";
}

/* ---- bits of paper ---- */
function bits() {
  if (still()) return; const c = $("paper-bits"), x = c.getContext("2d"), r = devicePixelRatio || 1, w = innerWidth, h = innerHeight, at = performance.now(); c.hidden = false; c.width = w * r; c.height = h * r; x.scale(r, r);
  const all = Array.from({ length: 110 }, (_, i) => ({ x: w * Math.random(), y: -20 - Math.random() * h * .5, v: 190 + Math.random() * 230, a: Math.random() * 6, s: 5 + Math.random() * 7, c: COLORS[i % COLORS.length], q: 2 + Math.random() * 4 }));
  const step = (now) => { const t = (now - at) / 1000; x.clearRect(0, 0, w, h); for (const b of all) { const y = b.y + b.v * t; if (y > h + 20) continue; x.save(); x.translate(b.x + Math.sin(t * 2 + b.a) * 26, y); x.rotate(b.a + t * b.q); x.scale(1, Math.cos(t * b.q * 1.7 + b.a)); x.fillStyle = b.c; x.fillRect(-b.s, -b.s * .6, b.s * 2, b.s * 1.2); x.restore(); } if (t < 3.6) requestAnimationFrame(step); else c.hidden = true; }; requestAnimationFrame(step);
}

/* ---- showing somebody, and dealing somebody in ---- */
const ready = () => (sheet ??= new Promise((yes, no) => { const i = new Image(); i.onload = () => yes(i); i.onerror = no; i.src = new URL("nouns.png", import.meta.url).href; }));
async function picture() { const [s] = await Promise.all([ready(), document.fonts.load("700 40px Jost"), document.fonts.load("500 40px Jost")]); const c = make("canvas", { width: W, height: H }); draw(c.getContext("2d"), s, { kind: game.kind, picks: picks(), marks: game.marks }); return new Promise((yes) => c.toBlob(yes, "image/png")); }
const flash = (b, t) => { const was = b.textContent; b.textContent = t; setTimeout(() => { b.textContent = was; }, 1800); };
$("show").onclick = async () => {
  if (busy) return; busy = true;
  try {
    const f = new File([await picture()], "new-years-eve-bingo.png", { type: "image/png" });
    if (navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f] });
    else { const a = make("a", { href: URL.createObjectURL(f), download: f.name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); flash($("show"), "saved"); }
  } catch (e) { if (e?.name !== "AbortError") flash($("show"), "that didn’t work"); } finally { busy = false; }
};
$("friend").onclick = async () => {
  const url = "https://officenoun.xyz/bingo/";
  try { if (navigator.share && matchMedia("(pointer: coarse)").matches) await navigator.share({ title: "new year’s eve bingo", text: "new year’s eve bingo. you get your own card.", url }); else { await navigator.clipboard.writeText(url); flash($("friend"), "link copied"); } } catch (e) { if (e?.name !== "AbortError") flash($("friend"), "officenoun.xyz/bingo"); }
};

/* ---- the small buttons ---- */
let sure = 0; $("again").onclick = () => { if (game.marks.some(Boolean) && Date.now() - sure > 4000) { sure = Date.now(); return flash($("again"), "tap again to lose this one"); } sure = 0; start(game.kind); };
$("move").onclick = () => { if (game.marks.some(Boolean) && Date.now() - sure > 4000) { sure = Date.now(); return flash($("move"), "tap again to lose this one"); } sure = 0; game = null; try { localStorage.removeItem(KEY); } catch { /* nothing to forget */ } table(); $("rooms").firstChild.focus(); };
$("mute").onclick = () => { const off = Sound.mute(); $("mute").setAttribute("aria-pressed", off); $("mute").textContent = off ? "sound on" : "sound off"; };
$("paper").onclick = () => {
  $("sheet").replaceChildren(...Array.from({ length: 4 }, () => { const n = any(), s = make("article", { className: "slip" }, make("h3", { textContent: "new year’s eve bingo" }), make("p", { textContent: `${ROOMS[game.kind].say}. cross it off when it happens. officenoun.xyz/bingo` })), d = make("div"); d.append(...deal(game.kind, n).map((k) => make("span", { textContent: words(game.kind, k) }))); s.append(d); return s; }));
  print();
};
addEventListener("resize", () => { if (game) for (let i = 0; i < ALL; i++) square(i, true); });

/* ---- where were we ---- */
try { game = open(localStorage.getItem(KEY)); } catch { game = null; }
const asked = roomIn(location.hash); if (!game && asked) { game = { kind: asked, n: any(), marks: Array(ALL).fill(0) }; keep(); }
table();
