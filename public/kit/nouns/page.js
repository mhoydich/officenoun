// the page at officenoun.xyz/kit/nouns. the kits themselves come from derive.js and don't need any of this.
import { dress, kit, sheet, trace, decode } from "./derive.js";

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const HOME = "https://officenoun.xyz/kit/nouns/", ACROSS = 16;
const asked = document.getElementById(location.hash.slice(1));      // somebody was sent to one part of the page
const KINDS = { all: "All", animals: "Animals", food: "Food", machines: "Machines", places: "Places", things: "Things" };
const WORDS = {
  animals: { eyebrow: "the front step", title: "Visiting hours", line: "Somebody's asleep on the keyboard.", yes: "Say hello", no: "Back away slowly", t1: "Visitors", t2: "Treats left", t2s: "he counted", card: "He came in through the window on Tuesday. He has a badge now.", list: "Who's in", l1: "The quiet one", l1s: "Under the desk.", l2: "The loud one", l2s: "You'll know.", l3: "The new one", l3s: "Hasn't picked a chair.", ask: "What should he call you?", hint: "something short", s1: "Quiet, please", s2: "Leave the door open", c1: "I fed him", c2: "I fed him twice", slide: "How close can you get?", n1: "He's out.", n1s: "Check under the desk.", h1: "Visitor", e1: "Nobody's here.", d1: "Did you bring a snack?" },
  food: { eyebrow: "the kitchen", title: "Lunch", line: "Soup's at noon.", yes: "Order lunch", no: "Not hungry", t1: "Soups left", t2: "Spoons", t2s: "all of them clean", card: "He's been in the fridge since Monday. There's a name on him. It isn't yours.", list: "Today's menu", l1: "Soup", l1s: "The same soup.", l2: "Sandwich", l2s: "Cut the other way today.", l3: "Cake", l3s: "Nobody will say whose birthday it is.", ask: "What are you having?", hint: "the usual", s1: "Extra napkins", s2: "Tell the others", c1: "I washed my hands", c2: "I washed the mug", slide: "How hungry?", n1: "It's hot.", n1s: "Give it a minute.", h1: "Dish", e1: "The fridge is empty.", d1: "Is this your soup?" },
  machines: { eyebrow: "the equipment", title: "Status", line: "It was working this morning.", yes: "Turn it on", no: "Off and on again", t1: "Jams today", t2: "Cables", t2s: "one does something", card: "He makes a noise at 3:00 every day. We've stopped asking.", list: "What's plugged in", l1: "The printer", l1s: "Don't look at it.", l2: "The fan", l2s: "Two speeds, both loud.", l3: "Something", l3s: "Nobody wants to unplug it.", ask: "What were you doing when it stopped?", hint: "nothing", s1: "Make a noise", s2: "Blink when it's finished", c1: "I checked the plug", c2: "I checked the other plug", slide: "How loud?", n1: "Warming up.", n1s: "He does this.", h1: "Machine", e1: "No errors.", d1: "Did you turn it off and on?" },
  places: { eyebrow: "the window", title: "Forecast", line: "Clear until the meeting.", yes: "Go there", no: "Look out the window", t1: "Clouds", t2: "Miles away", t2s: "in a straight line", card: "He's a long walk from the office. He says the light's better.", list: "On the way", l1: "The long way", l1s: "Better trees.", l2: "The short way", l2s: "Same trees, faster.", l3: "The stairs", l3s: "Bring a snack.", ask: "Where to?", hint: "anywhere with a window", s1: "Stay for the sunset", s2: "Bring a coat", c1: "I told somebody", c2: "I told everybody", slide: "How far?", n1: "Wind's picking up.", n1s: "Hold your papers.", h1: "Stop", e1: "Nothing as far as he can see.", d1: "Are we there yet?" },
  things: { eyebrow: "the supply closet", title: "Supplies", line: "One each, please.", yes: "Borrow it", no: "Put it back", t1: "Staplers", t2: "Staples", t2s: "he counted", card: "He was here when we moved in. He isn't on the inventory.", list: "On the shelf", l1: "Tape", l1s: "The end's in there somewhere.", l2: "Pens", l2s: "Two of them work.", l3: "A key", l3s: "We're still looking for the door.", ask: "Whose is this?", hint: "mine, actually", s1: "I'll bring it back", s2: "I mean it", c1: "I signed for it", c2: "You can read my signature", slide: "How many?", n1: "The closet's locked.", n1s: "Ask the stapler.", h1: "Item", e1: "Empty shelf.", d1: "Is this yours?" }
};

const [{ kits }, atlas] = await Promise.all([fetch("kits.json").then(r => r.json()), new Promise((yes, no) => { const i = new Image(); i.onload = () => yes(i); i.onerror = no; i.src = "faces.png"; })]);
const small = Object.assign(document.createElement("canvas"), { width: 32, height: 32 }), pen = small.getContext("2d");
const faceAt = i => { pen.clearRect(0, 0, 32, 32); pen.drawImage(atlas, (i % ACROSS) * 32, (i / ACROSS | 0) * 32, 32, 32, 0, 0, 32, 32); return small.toDataURL(); };
const faceOf = grid => { pen.clearRect(0, 0, 32, 32); grid.forEach((r, y) => r.forEach((c, x) => { if (c) { pen.fillStyle = "#" + c; pen.fillRect(x, y, 1, 1); } })); return small.toDataURL(); };

// the full wardrobe is only fetched when somebody opens it
let traits = null;
const wardrobe = () => traits ||= fetch("../../bots/build/traits.json").then(r => r.json()).then(t => {
  const skip = new Set(["mouse", "void", "weed", "peyote"]);
  const shelf = { head: t.head.filter(([n]) => !skip.has(n)), body: t.body, accessory: t.accessory, glasses: t.glasses };
  return { palette: t.palette, shelf, find: (k, n) => (shelf[k].find(x => x[0].toLowerCase() === n.toLowerCase()) || [])[1] };
});
const SHIRT = { "bege-bsod": "stone", "bege-crt": "beige", "blue-sky": "sky blue", bluegrey: "blue-gray", cold: "pale blue", computerblue: "computer blue", darkbrown: "dark brown", darkpink: "dark pink", foggrey: "gray", "grayscale-1": "black", "grayscale-7": "charcoal", "grayscale-8": "gray", "grayscale-9": "light gray", gunk: "gunk green", hotbrown: "hot brown", "orange-yellow": "orange", "peachy-B": "peach", "peachy-a": "pale peach", redpinkish: "pinkish red", slimegreen: "slime green", "teal-light": "light teal", "office-manila-folder": "manila", "office-carbon-copy": "carbon copy" };
const SPECS = { "hip-rose": "rose", "square-black-eyes-red": "black", "square-black-rgb": "black", "square-blue-med-saturated": "blue", "square-frog-green": "frog green", "square-fullblack": "solid black", "square-green-blue-multi": "green and blue", "square-grey-light": "light gray", "square-pink-purple-multi": "pink and purple", "square-yellow-orange-multi": "yellow and orange", "square-yellow-saturated": "yellow", "deep-teal": "deep teal", grass: "grass green" };
const plain = n => n.replace(/^(office|square|txt|bling|body-gradient|body)-/, "").replace(/-/g, " ");
const Named = n => plain(n).replace(/^./, c => c.toUpperCase());

let now = null;      // { id, k, face, own }
const style = document.head.appendChild(Object.assign(document.createElement("style"), { id: "kit" }));

function show(k, face, own, quiet) {
  now = { k, face, own };
  style.textContent = sheet(k, ".ou", face); document.body.dataset.voice = k.voice;
  $("#first")?.remove();
  const words = { ...WORDS[k.kind], name: k.name, low: k.name.toLowerCase(), wears: `${SHIRT[k.wears.body] || plain(k.wears.body)} shirt, ${SPECS[k.wears.glasses] || plain(k.wears.glasses)} glasses` };
  $$("[data-say]").forEach(e => { const w = words[e.dataset.say]; if (w != null) e.textContent = w; });
  $$("[data-hint]").forEach(e => { e.placeholder = words.hint; });
  $$("[data-face]").forEach(e => { e.src = face; });
  $$("[data-alt]").forEach(e => e.setAttribute("aria-label", k.name + ", a Noun"));
  $(".his").setAttribute("aria-label", `${k.name}. Show the next one`);
  $$(".f[aria-pressed=true]").forEach(e => e.setAttribute("aria-pressed", "false"));
  if (!own) { const f = $(`.f[data-id="${k.id}"]`); if (f) { f.setAttribute("aria-pressed", "true"); if (!quiet) f.scrollIntoView({ block: "nearest", inline: "center", behavior: "auto" }); } }
  $("#code").textContent = code();
  history.replaceState(null, "", "#" + (own ? [k.wears.head, k.wears.body, k.wears.glasses, k.wears.accessory].join(".").toLowerCase() : k.id));
  document.title = `${k.name}, a free UI kit`;
  dressed(); xray();
}
const house = (id, quiet) => { const i = kits.findIndex(k => k.id === id); if (i < 0) return false; show(kits[i], faceAt(i), false, quiet); return true; };
async function custom(wears, quiet) {
  const w = await wardrobe(), parts = Object.fromEntries(Object.entries(wears).map(([k, n]) => [k, w.find(k, n)]));
  if (Object.values(parts).some(p => !p)) return false;
  const like = kits.find(k => k.wears.head.toLowerCase() === wears.head.toLowerCase()), k = kit(parts, w.palette);
  Object.assign(k, { id: wears.head.toLowerCase(), name: like ? like.name : Named(wears.head), kind: like ? like.kind : "things", voice: like ? like.voice : "sans", ground: like ? like.ground : "d5d7e1", wears });
  show(k, faceOf(dress(parts, w.palette)), true, quiet);
  return true;
}
const step = n => { const i = kits.findIndex(k => k.id === now.k.id); house(kits[((i < 0 ? 0 : i) + n + kits.length) % kits.length].id); };
const surprise = () => { let k; do k = kits[Math.random() * kits.length | 0]; while (k.id === now.k.id); house(k.id); };

// ---- what you take away ----
const code = () => now.own
  ? `<link rel="stylesheet" href="https://officenoun.xyz/kit/office-ui.css">\n<link rel="stylesheet" href="${HOME}noun-parts.css">\n<style>\n${sheet(now.k, ".ou", now.face)}</style>\n\n<body class="ou">`
  : `<link rel="stylesheet" href="${HOME}${now.k.id}.css">\n\n<body class="ou">`;
const ai = () => { const l = now.k.light; return `Use the "${now.k.name}" UI kit from another day at the office. It's public domain (CC0).

${now.own ? "Put this in the page:\n" + code() : `Load this stylesheet: ${HOME}${now.k.id}.css\nPut class="ou" on the body.`}

Light and dark are both included and follow the reader. In light: main color #${l.main} with #${l["on-main"]} text on it, second #${l.second} with #${l["on-second"]}, third #${l.third} with #${l["on-third"]}, page #${l.bg}, text #${l.ink}.
The corners are stepped pixels and come with the classes. Don't add border-radius, borders or shadows to them.

Classes: ou-h1, ou-h2, ou-h3, ou-eyebrow, ou-lede, ou-fine. ou-pill for buttons (add fill, ink or small). ou-tiles around ou-tile with .k .v .s inside (add hot, two or dark). ou-card. ou-group with a ul inside. ou-tabs. ou-seg around buttons with aria-pressed. ou-label and ou-field. ou-tag (add new, ok, warn or bad). ou-switch or ou-check on a label around an input. ou-range on a range input. ou-progress around ou-track, with style="--at:60%". ou-wait. ou-note (add ok, warn or bad). ou-sheet around ou-table. ou-fold on details. ou-dialog on dialog. ou-empty. ou-face, the Noun himself (add small or big). ou-key. ou-cut on anything else that should have his corners.

${now.own ? "" : `The Noun on his own is ${HOME}${now.k.id}.svg. `}Show him whole. Don't crop him.`; };
const tokens = () => { const c = m => Object.fromEntries(Object.entries(m).map(([k, v]) => [k, { $type: "color", $value: "#" + v }])); return JSON.stringify({ $description: `${now.k.name}, a ui kit from another day at the office. CC0. ${HOME}#${now.k.id}`, light: c(now.k.light), dark: c(now.k.dark), corner: { $type: "number", $description: "how far in each of the first six rows of a corner starts", ...Object.fromEntries(now.k.corner.map((v, i) => [`row-${i + 1}`, { $value: v }])) } }, null, 2) + "\n"; };
async function picture() {
  if (!now.own) return fetch(now.k.id + ".svg").then(r => r.text());
  const w = await wardrobe(), g = dress(Object.fromEntries(Object.entries(now.k.wears).map(([k, n]) => [k, w.find(k, n)])), w.palette);
  let s = ""; g.forEach((r, y) => { for (let x = 0; x < 32;) { const c = r[x]; let e = x; while (e < 32 && r[e] === c) e++; if (c) s += `<path fill="#${c}" d="M${x} ${y}h${e - x}v1H${x}z"/>`; x = e; } });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" shape-rendering="crispEdges"><title>${now.k.name}, a Noun. CC0.</title>${s}</svg>\n`;
}
function save(name, body, type) { const a = document.createElement("a"), u = URL.createObjectURL(new Blob([body], { type })); a.href = u; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 4000); }

// ---- the rail and the wall ----
const spot = i => `${-(i % ACROSS) * 64}px ${-(i / ACROSS | 0) * 64}px`;
const strip = $("#strip"), wall = $("#wall"), kinds = $("#kinds");
kits.forEach((k, i) => {
  const f = document.createElement("button"); f.type = "button"; f.className = "f"; f.dataset.id = k.id; f.dataset.kind = k.kind; f.title = k.name; f.setAttribute("aria-label", k.name); f.setAttribute("aria-pressed", "false"); f.style.setProperty("--ou-noun", "#" + k.ground);
  f.append(Object.assign(document.createElement("i"), {})); f.firstChild.style.backgroundPosition = spot(i); strip.append(f);
  const b = document.createElement("button"); b.type = "button"; b.className = "one"; b.dataset.id = k.id;
  b.style.cssText = `--kb:#${k.light.gray};--km:#${k.light.main};--kl:#${k.light.lip};--ko:#${k.light["on-main"]};${k.corner.map((v, n) => `--n${n + 1}:${v}`).join(";")}`;
  const p = document.createElement("i"), t = document.createElement("b"); p.style.backgroundPosition = spot(i); t.className = "ou-cut"; t.textContent = k.name; b.append(p, t); wall.append(b);
});
Object.entries(KINDS).forEach(([id, name], n) => { const b = document.createElement("button"); b.type = "button"; b.textContent = name; b.setAttribute("aria-selected", String(!n)); b.addEventListener("click", () => { $$("button", kinds).forEach(x => x.setAttribute("aria-selected", String(x === b))); $$(".f", strip).forEach(f => { f.hidden = id !== "all" && f.dataset.kind !== id; }); strip.scrollLeft = 0; }); kinds.append(b); });

$("#more").addEventListener("click", e => { wall.classList.add("whole"); e.target.parentNode.remove(); });

// ---- dress your own ----
const RACK = [["head", "his head"], ["body", "his shirt"], ["accessory", "what's on it"], ["glasses", "his glasses"]];
RACK.forEach(([k, label]) => {
  const d = document.createElement("div"), a = document.createElement("button"), m = document.createElement("span"), z = document.createElement("button"), s = document.createElement("small"), b = document.createElement("b");
  a.type = z.type = "button"; a.textContent = "‹"; z.textContent = "›"; a.setAttribute("aria-label", `${label}, the one before`); z.setAttribute("aria-label", `${label}, the next one`); s.textContent = label; b.dataset.rack = k; m.append(s, b); d.append(a, m, z); $("#wardrobe").append(d);
  const move = async n => { const w = await wardrobe(), row = w.shelf[k].map(x => x[0]), i = row.findIndex(x => x.toLowerCase() === now.k.wears[k].toLowerCase()); custom({ ...now.k.wears, [k]: row[(i + n + row.length) % row.length] }, true); };
  a.addEventListener("click", () => move(-1)); z.addEventListener("click", () => move(1));
});
const dressed = () => $$("[data-rack]").forEach(b => { b.textContent = Named(now.k.wears[b.dataset.rack]); });
const shuffle = async () => { const w = await wardrobe(), any = k => w.shelf[k][Math.random() * w.shelf[k].length | 0][0]; custom({ head: any("head"), body: any("body"), accessory: any("accessory"), glasses: any("glasses") }, true); };

// ---- the outline, once somebody gets that far ----
let near = false;
async function xray() {
  if (!near) return;
  const w = await wardrobe(), wears = now.k.wears, g = dress(Object.fromEntries(Object.entries(wears).map(([k, n]) => [k, w.find(k, n)])), w.palette), t = trace(w.find("head", wears.head));
  const c = $("#xray").getContext("2d"); c.clearRect(0, 0, 320, 320);
  g.forEach((r, y) => r.forEach((p, x) => { if (p) { c.fillStyle = "#" + p; c.fillRect(x * 10, y * 10, 10, 10); } }));
  const line = col => { c.strokeStyle = col; c.beginPath(); c.moveTo((t.x + Math.max(8, t.steps[0] + 3)) * 10, t.y * 10); c.lineTo((t.x + t.steps[0]) * 10, t.y * 10); t.steps.forEach((s, i) => { c.lineTo((t.x + s) * 10, (t.y + i + 1) * 10); const n = t.steps[i + 1] ?? 0; c.lineTo((t.x + n) * 10, (t.y + i + 1) * 10); }); c.lineTo(t.x * 10, (t.y + 9) * 10); c.stroke(); };
  c.lineJoin = "miter"; c.lineCap = "square"; c.lineWidth = 12; line("#ffffff"); c.lineWidth = 6; line("#000000");
}
new IntersectionObserver((e, o) => { if (e.some(x => x.isIntersecting)) { near = true; xray(); o.disconnect(); } }, { rootMargin: "500px" }).observe($("#how"));

// ---- everything you can press ----
document.addEventListener("click", async e => {
  const t = e.target.closest("[data-step],[data-surprise],[data-shuffle],[data-id],[data-copy],[data-save],[data-open]"); if (!t) return;
  const d = t.dataset;
  if (d.step) step(+d.step); else if ("surprise" in d) surprise(); else if ("shuffle" in d) shuffle(); else if (d.id) { house(d.id, t.className === "f"); if (t.classList.contains("one")) scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }
  else if ("open" in d) $("#ask").showModal();
  else if (d.copy) { const was = t.textContent; try { await navigator.clipboard.writeText(d.copy === "ai" ? ai() : code()); t.textContent = "Copied"; } catch { t.textContent = "Select it above"; } setTimeout(() => { t.textContent = was; }, 1800); }
  else if (d.save === "colors") save(`${now.k.id}.tokens.json`, tokens(), "application/json"); else if (d.save === "svg") save(`${now.k.id}.svg`, await picture(), "image/svg+xml");
});
$$(".part .ou-seg > button").forEach((b, _, all) => b.addEventListener("click", () => all.forEach(x => x.setAttribute("aria-pressed", String(x === b)))));
$$(".ou-range").forEach(r => { const go = () => r.style.setProperty("--at", `calc(32px + (100% - 64px) * ${r.value / 100})`); r.addEventListener("input", go); go(); });
document.addEventListener("keydown", e => { if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest("input,textarea,select,dialog,.strip")) return; if (e.key === "ArrowRight") step(1); else if (e.key === "ArrowLeft") step(-1); else if (e.key === "s" || e.key === "S") surprise(); });
const clock = () => { $("[data-clock]").textContent = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }).replace(/\s?[AP]M/i, ""); }; clock(); setInterval(clock, 15000);
new IntersectionObserver(e => { $("#dock").hidden = e[0].isIntersecting; }).observe($(".him"));

async function arrive() { const h = decodeURIComponent(location.hash.slice(1)).toLowerCase().split("."); if (h.length === 4 && await custom({ head: h[0], body: h[1], glasses: h[2], accessory: h[3] }, true)) return true; return house(h[0], true); }
if (!await arrive()) house(document.documentElement.dataset.first, true);
$(`.f[aria-pressed=true]`)?.scrollIntoView({ block: "nearest", inline: "center" });
if (asked) asked.scrollIntoView(); else scrollTo(0, 0);
addEventListener("hashchange", arrive);
