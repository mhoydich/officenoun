// One stall, three nails. It's all in the link, and nothing's kept here.
import { NAILS, BLANKETS, blanket, address, write, read, piece, ASK, only } from "./rules.js";
const $ = (id) => document.getElementById(id), HORSES = window.HORSES, POSE = window.HORSE_MAPS.stand[0], names = HORSES.map((h) => h.name);
const canvas = $("stall"), c = canvas.getContext("2d"), S = 6, SITE = "https://data.objkt.com/v3/graphql";
// Floga's, with three of the pieces we own on the wall. they're all by the person who named her
const FIRST = "#floga~greek-key~KT1XaCf6gkjFnKg3QmPfn6gep53moMvjkj1E:51838~KT1XaCf6gkjFnKg3QmPfn6gep53moMvjkj1E:51085~KT1XaCf6gkjFnKg3QmPfn6gep53moMvjkj1E:51084";
let now = { horse: names.indexOf("floga"), blanket: "greek key", walls: [] }, turn = 0;
const seen = new Map(), same = (a, b) => a.fa === b.fa && a.id === b.id, up = (p) => now.walls.findIndex((w) => same(w, p));

const sd = (n) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
const R = (x, y, w, h, f) => { c.fillStyle = f; c.fillRect(x * S, y * S, w * S, h * S); };
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, k) => { const A = hex(a), B = hex(b); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, "0")).join(""); };
const font = (px, w = 700) => `${w} ${px}px Jost, Futura, sans-serif`;
const fit = (t, px, most, w = 700) => { c.font = font(px, w); let s = t; while (s.length > 3 && c.measureText(s).width > most) s = s.slice(0, s.endsWith("…") ? -2 : -1).trimEnd() + "…"; return s; };
function lines(t, px, most, w = 700) {
  c.font = font(px, w); const words = t.split(" "); let one = ""; while (words.length && c.measureText((one + " " + words[0]).trim()).width <= most) one = (one + " " + words.shift()).trim();
  return !one ? [fit(t, px, most, w)] : words.length ? [one, fit(words.join(" "), px, most, w)] : [one];
}
const sheet = new Image(); sheet.src = "/track/nouns.png";

// a picture off ipfs. if one door's shut it tries the other
function load(p) {
  if (seen.has(p.src[0])) return seen.get(p.src[0]);
  const wait = p.src.reduce((before, src) => before.catch(() => new Promise((yes, no) => { const i = new Image(), t = setTimeout(() => no(new Error("slow")), 20000); i.crossOrigin = "anonymous"; i.onload = () => { clearTimeout(t); yes(i); }; i.onerror = () => { clearTimeout(t); no(new Error("gone")); }; i.src = src; })), Promise.reject(new Error("start")));
  seen.set(p.src[0], wait); wait.catch(() => seen.delete(p.src[0])); return wait;
}

function room() {
  const board = ["#7d4f2c", "#875632", "#74482a", "#8f5d36"];
  for (let i = 0; i < 12; i++) { R(i * 15, 0, 15, 160, board[Math.floor(sd(i * 3.3) * 4)]); for (let q = 0; q < 16; q++) R(i * 15 + 2 + Math.floor(sd(i * 7 + q) * 11), Math.floor(sd(i * 13 + q * 3) * 150), 1, 5 + Math.floor(sd(q + i) * 12), q % 2 ? "#6b4226" : "#986640"); R(i * 15, 0, 1, 160, "#4f301b"); }
  const g = c.createRadialGradient(540, 250, 60, 540, 330, 760); g.addColorStop(0, "rgba(255,206,120,.34)"); g.addColorStop(.55, "rgba(255,190,90,.06)"); g.addColorStop(1, "rgba(12,8,24,.62)"); c.fillStyle = g; c.fillRect(0, 0, 1080, 1080);
  R(0, 0, 180, 13, "#4f301b"); R(0, 13, 180, 1, "#2f1c10"); R(0, 0, 7, 180, "#4f301b"); R(173, 0, 7, 180, "#4f301b"); R(7, 13, 1, 150, "#2f1c10"); R(172, 13, 1, 150, "#2f1c10");
  for (let x = 0; x < 180; x++) { const t = 150 + Math.floor(sd(x * 1.7) * 5); R(x, t, 1, 180 - t, "#c2923a"); }
  for (let i = 0; i < 520; i++) { const x = Math.floor(sd(i * 2.3) * 176), y = 153 + Math.floor(sd(i * 5.9) * 27); R(x, y, 2 + Math.floor(sd(i) * 4), 1, ["#e3bd5c", "#a87a2a", "#f0d27a", "#93681f"][i % 4]); }
}
function lamp(x) { R(x + 4, 13, 1, 8, "#241c1a"); R(x, 21, 9, 2, "#241c1a"); R(x + 1, 23, 7, 11, "#ffe9a8"); R(x + 3, 26, 3, 6, "#ffb81f"); R(x, 34, 9, 2, "#241c1a"); R(x + 1, 23, 1, 11, "#6b5a3a"); R(x + 7, 23, 1, 11, "#6b5a3a"); }
function frame(i, p, img) {
  const cx = 198 + i * 342, cy = 286; c.fillStyle = "#17121a"; c.fillRect(cx - 5, 118, 10, 10); c.fillStyle = "#c3cbe0"; c.fillRect(cx - 3, 118, 6, 5); if (!p) return;
  const k = img ? Math.min(248 / img.naturalWidth, 248 / img.naturalHeight) : 1, w = img ? Math.max(40, Math.round(img.naturalWidth * k)) : 230, h = img ? Math.max(40, Math.round(img.naturalHeight * k)) : 230, x = Math.round(cx - w / 2), y = Math.round(cy - h / 2);
  c.strokeStyle = "#241c1a"; c.lineWidth = 3; c.beginPath(); c.moveTo(x + 6, y - 12); c.lineTo(cx, 124); c.lineTo(x + w - 6, y - 12); c.stroke();
  c.fillStyle = "rgba(20,10,10,.4)"; c.fillRect(x - 6, y, w + 24, h + 24); c.fillStyle = "#ffb81f"; c.fillRect(x - 14, y - 14, w + 28, h + 28); c.fillStyle = "#c9861a"; c.fillRect(x - 14, y + h + 8, w + 28, 6); c.fillStyle = "#17121a"; c.fillRect(x - 4, y - 4, w + 8, h + 8);
  if (img) { c.imageSmoothingEnabled = Math.max(img.naturalWidth, img.naturalHeight) > 200; c.imageSmoothingQuality = "high"; c.drawImage(img, x, y, w, h); } else { c.fillStyle = "#43304c"; c.fillRect(x, y, w, h); c.fillStyle = "#cdb795"; c.font = font(24, 500); c.textAlign = "center"; c.textBaseline = "alphabetic"; c.fillText("on its way", cx, cy + 8); }
  // the label: up to two lines for the piece and two for whoever made it
  const L = [...lines(p.name, 24, 276).map((t) => [t, 24, 700, "#1a1220"]), ...lines(p.by, 19, 276, 500).map((t) => [t, 19, 500, "#5a4a5e"])], tall = 18 + L.reduce((n, [, z]) => n + z + 4, 0); c.fillStyle = "#fbf8f0"; c.fillRect(cx - 150, 446, 300, tall); c.fillStyle = "#d9cfb6"; c.fillRect(cx - 150, 442 + tall, 300, 4);
  c.textAlign = "center"; c.textBaseline = "alphabetic"; let ty = 450; for (const [t, z, w2, f] of L) { ty += z + 4; c.font = font(z, w2); c.fillStyle = f; c.fillText(t, cx, ty); }
}
function horse() {
  const h = HORSES[now.horse], z = 12, x0 = 336, y0 = 1014 - 34 * z, [bx, by] = POSE.back, own = h.markings && h.markings.name !== "blanket" ? h.markings : null, paint = { b: h.body, d: h.dark, s: mix(h.body, h.dark, .5), m: mix(h.body, h.dark, .35), h: "#241c1a", e: "#14141a" };
  c.fillStyle = "rgba(60,34,8,.34)"; c.fillRect(x0 + 40, 1002, 560, 24); c.fillRect(x0 + 80, 1026, 460, 8);
  POSE.map.split("\n").slice(1).forEach((r, y) => [...r].forEach((k, x) => { if (k !== ".") { c.fillStyle = blanket(now.blanket, x - bx, y - by, k) || (own && own(POSE, x, y, k)) || paint[k]; c.fillRect(x0 + x * z, y0 + y * z, z, z); } }));
  const n = h.rider ?? now.horse; if (sheet.naturalWidth) { c.fillStyle = "rgba(60,34,8,.34)"; c.fillRect(96, 1008, 190, 14); c.imageSmoothingEnabled = false; c.drawImage(sheet, n % 16 * 32, Math.floor(n / 16) * 32, 32, 32, 58, 1014 - 256, 256, 256); }
}
function draw(pics) {
  room(); lamp(57); lamp(114); for (let i = 0; i < NAILS; i++) frame(i, now.walls[i], pics[i]); horse();
  R(163, 158, 11, 2, "#c3cbe0"); R(164, 160, 9, 9, "#8d94b5"); R(164, 163, 9, 1, "#6a7093"); R(165, 158, 7, 1, "#6fa8dc");
  const t = names[now.horse]; c.font = font(44); const w = Math.max(200, c.measureText(t).width + 70); c.fillStyle = "#e5ac3a"; c.fillRect(540 - w / 2, 12, w, 60); c.fillStyle = "#f6cf74"; c.fillRect(540 - w / 2, 12, w, 5); c.fillStyle = "#a9771c"; c.fillRect(540 - w / 2, 67, w, 5); c.fillRect(540 - w / 2 + 12, 38, 8, 8); c.fillRect(540 + w / 2 - 20, 38, 8, 8); c.fillStyle = "#3a2416"; c.textAlign = "center"; c.textBaseline = "alphabetic"; c.fillText(t, 540, 56);
  c.font = font(24); c.textAlign = "right"; c.fillStyle = "#5a3a0c"; c.fillText("officenoun.xyz/stall", 1030, 1062);
}
async function show(keep = true) {
  const me = ++turn; if (keep) history.replaceState(null, "", write(now, names));
  canvas.setAttribute("aria-label", `${names[now.horse]} in the stall at night, ${now.blanket === "none" ? "with no blanket on" : `in a ${now.blanket} blanket`}. ${now.walls.length ? "On the wall: " + now.walls.map((p) => `${p.name}, by ${p.by}`).join("; ") + "." : "There's nothing on the wall yet."}`);
  labels(); const pics = []; draw(pics);
  await Promise.all(now.walls.map((p, i) => load(p).then((img) => { pics[i] = img; if (me === turn) draw(pics); }, () => { if (me === turn) $("news").textContent = `${p.name} is taking its time. It might turn up if you try again.`; })));
}
function labels() {
  $("labels").replaceChildren(...now.walls.map((p) => { const li = document.createElement("li"), s = document.createElement("span"), a = document.createElement("a"), b = document.createElement("button"); a.href = p.url; a.rel = "noopener"; a.textContent = p.name; s.append(a, `, by ${p.by}`); b.type = "button"; b.textContent = "Take down"; b.setAttribute("aria-label", `Take down ${p.name}`); b.addEventListener("click", () => hang(p)); li.append(s, b); return li; }));
  for (const b of $("shelf").children) b.setAttribute("aria-pressed", String(up(b.piece) >= 0));
  for (const i of $("blankets").querySelectorAll("input")) i.checked = i.value === now.blanket; $("horse").value = String(now.horse);
}
function hang(p) { const i = up(p); if (i >= 0) now.walls.splice(i, 1); else { if (now.walls.length >= NAILS) now.walls.shift(); now.walls.push(p); } $("done").textContent = ""; show(); }

async function ask(query, variables) {
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), 15000);
  try { const r = await fetch(SITE, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query, variables }), signal: stop.signal }); if (!r.ok) throw new Error(String(r.status)); const j = await r.json(); if (!j.data) throw new Error("no answer"); return j.data; } finally { clearTimeout(t); }
}
async function open(hash, guest) {
  const got = read(hash, names); if (!got) return false; now = { ...got, walls: [] };
  if (guest) $("lead").textContent = `This is ${names[got.horse]}’s stall. Somebody’s been decorating. Change anything you like, it’s only a copy.`;
  show(false); if (!got.walls.length) return true;
  try { const all = (await ask(ASK.these, { w: only(got.walls) })).token.map(piece).filter(Boolean); if (now.walls.length) return true; now.walls = got.walls.map((w) => all.find((p) => same(p, w))).filter(Boolean); show(false); }
  catch { $("news").textContent = "We couldn’t reach objkt just now, so the wall’s bare. Try again in a minute."; }
  return true;
}
$("look").addEventListener("submit", async (e) => {
  e.preventDefault(); const a = address($("who").value), say = $("news"), shelf = $("shelf"), go = $("look").querySelector("button[type=submit]"); if (!a) { say.textContent = "That doesn’t look like a Tezos address or a .tez name."; $("who").focus(); return; }
  go.disabled = true; say.textContent = "Having a look…"; shelf.hidden = true;
  try {
    const h = (await ask(ASK.who, { a })).holder[0], had = new Set(), all = h ? [...h.made, ...h.kept].map((x) => piece(x.token)).filter((p) => p && !had.has(p.fa + p.id) && had.add(p.fa + p.id)) : [];
    if (!h) say.textContent = "We couldn’t find anybody by that name."; else if (!all.length) say.textContent = "There’s nothing in there we can hang."; else {
      say.textContent = `${all.length} to choose from. Tap up to three.`; shelf.replaceChildren(...all.map((p) => { const b = document.createElement("button"), i = document.createElement("img"); b.type = "button"; b.piece = p; b.setAttribute("aria-pressed", String(up(p) >= 0)); i.loading = "lazy"; i.alt = `${p.name}, by ${p.by}`; let n = 0; i.addEventListener("error", () => { if (++n < p.src.length) i.src = p.src[n]; else b.remove(); }); i.src = p.src[0]; b.append(i); b.addEventListener("click", () => hang(p)); return b; })); shelf.scrollTop = 0; shelf.hidden = false;
    }
  } catch { say.textContent = "objkt isn’t answering just now. Try again in a minute."; } finally { go.disabled = false; }
});
{
  const box = document.createElement("div"); box.className = "swatches";
  for (const b of BLANKETS) { const l = document.createElement("label"), i = document.createElement("input"), k = document.createElement("canvas"), g = k.getContext("2d"); i.type = "radio"; i.name = "blanket"; i.value = b; k.width = 19; k.height = 13; k.setAttribute("aria-hidden", "true"); g.fillStyle = "#43304c"; g.fillRect(0, 0, 19, 13); for (let y = 0; y < 13; y++) for (let x = 0; x < 19; x++) { const f = blanket(b, x - 13, y - 3, "b"); if (f) { g.fillStyle = f; g.fillRect(x, y, 1, 1); } } i.addEventListener("change", () => { now.blanket = b; $("done").textContent = ""; show(); }); l.append(i, k, b); box.append(l); }
  $("blankets").append(box); $("horse").append(...names.map((n, i) => new Option(n, String(i)))); $("horse").addEventListener("change", () => { now.horse = Number($("horse").value); $("done").textContent = ""; show(); });
}
$("copy").addEventListener("click", async () => { const link = new URL(write(now, names), "https://officenoun.xyz/stall/").href; try { await navigator.clipboard.writeText(link); $("done").textContent = "Copied. Whoever opens it sees this stall."; } catch { history.replaceState(null, "", write(now, names)); $("done").textContent = "It wouldn’t copy, but the link’s in your address bar."; } });
$("save").addEventListener("click", () => {
  try { canvas.toBlob(async (blob) => {
    if (!blob) { $("done").textContent = "That one wouldn’t save. A screenshot works."; return; } const file = new File([blob], `${names[now.horse].replace(/[^\p{L}\p{N}]+/gu, "-")}-stall.png`, { type: "image/png" });
    if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); } catch (e) { if (e.name !== "AbortError") $("done").textContent = "That one wouldn’t save. A screenshot works."; } return; }
    const a = document.createElement("a"), u = URL.createObjectURL(file); a.href = u; a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 30000); $("done").textContent = "Saved.";
  }, "image/png"); } catch { $("done").textContent = "That one wouldn’t save. A screenshot works."; }
});
addEventListener("hashchange", () => open(location.hash, true));
await Promise.allSettled([document.fonts.load("700 40px Jost"), document.fonts.load("500 20px Jost"), sheet.decode()]);
if (!(await open(location.hash, true))) await open(FIRST, false);
document.documentElement.dataset.ready = "1";
