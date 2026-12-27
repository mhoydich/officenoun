import { readyFonts, fontBytes } from "./export.js";
import { W, H, STOCKS, card, make, titleFor, extFor, keyOf, parse, nounFor, clean } from "./cards.js";
const $ = (i) => document.getElementById(i), still = matchMedia("(prefers-reduced-motion:reduce)").matches, D = window.OfficeStaffData, KINDS = [D.images.bodies, D.images.accessories, D.images.heads, D.images.glasses];
const EX = { name: "Office Noun", title: "another day at the office", line: "officenoun.xyz", stock: "monday" }, arts = {};
let turn = 0, own = false, done = null, art = "", ac = null;
const noun = (n) => arts[n] || (arts[n] = nounFor(KINDS, D.palette, n));
const picked = () => (document.querySelector("#stocks input:checked") || { value: "monday" }).value;
/* what's on the form right now, with our guesses filled in */
const now = () => make({ name: $("name").value || EX.name, title: $("title").value, line: $("line").value, stock: picked() });

STOCKS.forEach(([id, what], i) => { const l = document.createElement("label"), r = document.createElement("input"); r.type = "radio"; r.name = "stock"; r.value = id; r.checked = !i; r.setAttribute("aria-label", id + ": " + what); l.append(r); $("stocks").append(l); r.onchange = say; });
function say() { const s = STOCKS.find((x) => x[0] === picked()); $("note").textContent = s[0] + ", " + s[1]; }
async function swatches() { const c = now(), a = await noun(c.name); if (now().name !== c.name) return; document.querySelectorAll("#stocks label").forEach((l) => { const old = l.querySelector("svg"); if (old) old.remove(); l.insertAdjacentHTML("beforeend", card({ ...now(), stock: l.querySelector("input").value }, a)); l.querySelector("svg").setAttribute("aria-hidden", "true"); }); }
let wait; const soon = () => { clearTimeout(wait); wait = setTimeout(swatches, 90); };
$("name").addEventListener("input", () => { if (!own) $("title").value = $("name").value.trim() ? titleFor(clean($("name").value, 34), turn) : ""; $("line").placeholder = $("name").value.trim() ? "or leave it, and you're " + extFor(clean($("name").value, 34)) : "a site, a handle, or leave it"; soon(); });
$("title").addEventListener("input", () => { own = !!$("title").value.trim(); soon(); }); $("line").addEventListener("input", soon);
$("again").onclick = () => { own = false; $("title").value = titleFor(clean($("name").value, 34) || EX.name, ++turn); soon(); };

/* a small machine, heard through a wall: fifteen pulls of the paper, then a bell */
function noise() {
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); const t0 = ac.currentTime + .02, n = ac.sampleRate * .07 | 0, buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
    for (let i = 0; i < 15; i++) { const t = t0 + i * .1167, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = buf; f.type = "bandpass"; f.frequency.value = i % 2 ? 1500 : 980; f.Q.value = 1.1; g.gain.value = .3; s.connect(f).connect(g).connect(ac.destination); s.start(t); const o = ac.createOscillator(), h = ac.createGain(); o.type = "square"; o.frequency.value = i % 2 ? 92 : 78; h.gain.setValueAtTime(.05, t); h.gain.exponentialRampToValueAtTime(.001, t + .08); o.connect(h).connect(ac.destination); o.start(t); o.stop(t + .09); }
    [1568, 3136, 4704].forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(), t = t0 + 1.8; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.16 / (i * 2 + 1), t + .005); g.gain.exponentialRampToValueAtTime(.0001, t + 1.1 - i * .25); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 1.2); });
  } catch { /* no sound is fine */ }
}
async function run(c, loud) {
  done = c; art = await noun(c.name); await readyFonts(document.fonts);
  const m = $("machine"); m.classList.remove("feeding"); $("paper").innerHTML = card(c, art); $("paper").querySelector("svg").setAttribute("role", "img"); $("paper").querySelector("svg").setAttribute("aria-label", "A business card: " + c.name + ", " + c.title + ", " + c.line); void m.offsetWidth; if (!still) m.classList.add("feeding"); if (loud) noise();
  $("whose").textContent = ""; await new Promise((r) => setTimeout(r, still ? 0 : 1800)); m.classList.remove("feeding");
}
$("f").addEventListener("submit", async (e) => {
  e.preventDefault(); if (!$("name").value.trim()) { $("msg").textContent = "It needs a name. Any name you like."; $("name").focus(); return; } $("msg").textContent = ""; $("said").textContent = ""; const b = $("go"), c = now(); b.disabled = true; b.textContent = "printing"; $("after").hidden = true;
  if ($("machine").getBoundingClientRect().bottom > innerHeight || $("machine").getBoundingClientRect().top < 0) $("machine").scrollIntoView({ block: "start", behavior: still ? "auto" : "smooth" });
  try { await run(c, true); $("whose").textContent = "That's you, " + c.name.replace(/^@/, "").replace(/\.$/, "") + ". " + (c.stock === "plain" ? "It's off-white." : "Mind the ink."); $("after").hidden = false; b.disabled = false; b.textContent = "print another"; history.replaceState(null, "", "#" + keyOf(c)); } catch { $("msg").textContent = "That didn’t work. Please try again."; } finally { b.disabled = false; b.textContent = "print another"; }
});

/* pointcast.xyz draws this one card for the link's picture, then sends people back here */
const link = () => "https://pointcast.xyz/printer/" + keyOf(done);
$("x").onclick = () => open("https://x.com/intent/post?text=" + encodeURIComponent("i have a card now.\n\n" + done.title + ", " + done.line + ".\n\n" + link()), "_blank", "noopener");
$("bowl").onclick = () => { location.href = "../fishbowl/#" + keyOf(done); };
$("link").onclick = async () => { try { await navigator.clipboard.writeText(link()); $("said").textContent = "Copied. Send it to somebody."; } catch { $("said").textContent = link(); } };
$("sheet").onclick = async () => { try { await readyFonts(document.fonts); const a = card(done, art), b = card(done, art, "back"), page = (s) => `<div class="page">${s.repeat(10)}</div>`; $("ten").innerHTML = page(a) + page(b); print(); } catch { $("said").textContent = "The lettering could not load. Please try again."; } };

/* a picture has to carry its own letters */
const FILES = { Jost: [["../lights/jost-latin-700-normal.woff2", 700], ["../lights/jost-latin-500-normal.woff2", 500]], "IBM Plex Mono": [["../certificates/plex-mono.woff2", 600]], Limelight: [["type/limelight.woff2", 400]], Yellowtail: [["type/yellowtail.woff2", 400]], "Abril Fatface": [["type/abril-fatface.woff2", 400]], Monoton: [["type/monoton.woff2", 400]], "Bodoni Moda": [["type/bodoni-moda-700.woff2", 700], ["type/bodoni-moda-500-italic.woff2", 500, "italic"]], "Poiret One": [["type/poiret-one.woff2", 400]] };
const b64 = u => fontBytes(u);
async function picture(svg, w) {
  await readyFonts(document.fonts);
  const css = []; for (const [fam, files] of Object.entries(FILES)) if (svg.includes(`font-family="${fam}"`)) for (const [u, wt, st] of files) css.push(`@font-face{font-family:"${fam}";font-weight:${wt};font-style:${st || "normal"};src:url(data:font/woff2;base64,${await b64(u)})}`);
  const im = new Image(), h = Math.round(w * H / W), cv = document.createElement("canvas"); cv.width = w; cv.height = h; im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg.replace(">", "><style>" + css.join("") + "</style>").replace(/width="1050" height="600"/, `width="${w}" height="${h}"`)); await im.decode();
  for (let i = 0; i < 3; i++) { cv.getContext("2d").drawImage(im, 0, 0, w, h); await new Promise((r) => setTimeout(r, 60)); } return new Promise((resolve, reject) => cv.toBlob(b => b ? resolve(b) : reject(Error("No picture")), "image/png"));
}
async function save(side) { $("said").textContent = "One second."; try { const b = await picture(card(done, art, side), 2100), a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = "card " + clean(done.name, 34).replace(/[^\p{L}\p{N} _-]/gu, "") + (side === "back" ? " back" : "") + ".png"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); $("said").textContent = "Saved. It's 2,100 dots wide, so any print shop can use it."; } catch { $("said").textContent = "That didn't work. Try print ten on a sheet, and save it as a PDF."; } }
$("png").onclick = () => save("front"); $("pngb").onclick = () => save("back");
window.CardPrinter = { picture, card, make, noun };

/* somebody's card, if the link has one on it */
const told = parse(location.hash); say(); swatches();
if (told) { const c = make(told); $("name").value=c.name; $("title").value=c.title; $("line").value=c.line; own=true; document.querySelector(`#stocks input[value="${c.stock}"]`).checked=true; say(); swatches(); run(c, false).then(() => { $("whose").textContent = "This is " + c.name.replace(/^@/, "") + "'s card. What's yours?"; $("after").hidden=false; }).catch(() => { $("msg").textContent="The lettering could not load. Please try again."; }); } else run(make(EX), false).then(() => { $("whose").textContent = "This one's ours. What's yours?"; }).catch(() => { $("msg").textContent="The lettering could not load. Please try again."; });
