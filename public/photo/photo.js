import { address, byKey, composeUrl, everybody, keyOf, match, ringPath, tweetText, whereLine } from "./rules.js";
import { drawPicture } from "./picture.js";

const $ = (id) => document.getElementById(id);
const view = $("view"), stage = $("stage"), img = $("photo"), q = $("q"), hits = $("hits");
const calm = matchMedia("(prefers-reduced-motion: reduce)");
let data = null, list = [], shown = [], on = -1, picked = null, file = null, url = "";

/* ---- the photo moves as one piece: a translate and a scale, nothing redrawn ---- */
const W = Number(img.getAttribute("width")), H = Number(img.getAttribute("height"));
let s = 1, tx = 0, ty = 0, vw = 0, vh = 0, low = 1, raf = 0, rest = 0, touched = false;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const place = (pos, room, size) => (size <= room ? (room - size) / 2 : clamp(pos, room - size, 0));
function set(ns, nx, ny) {
  s = clamp(ns, low, 2.5);
  tx = place(nx, vw, W * s); ty = place(ny, vh, H * s);
  stage.style.transform = `translate3d(${tx}px,${ty}px,0) scale(${s})`;
  stage.style.setProperty("--line", `${4.5 / s}px`); // the ring stays the same thickness on screen
  view.classList.toggle("zoomed", s > low * 1.01);
  stage.classList.add("moving");
  clearTimeout(rest);
  rest = setTimeout(() => { stage.classList.remove("moving"); stage.classList.toggle("crisp", s * devicePixelRatio >= 1); }, 160);
}
function size() {
  const whole = s <= low * 1.01, cx = (vw / 2 - tx) / s, cy = (vh / 2 - ty) / s;
  if (matchMedia("(min-width: 900px)").matches) view.style.height = `${Math.max(360, innerHeight - 128)}px`;
  else view.style.height = "";
  vw = view.clientWidth; vh = view.clientHeight; low = Math.min(vw / W, vh / H);
  if (whole || !touched) set(low, 0, 0); else set(s, vw / 2 - cx * s, vh / 2 - cy * s);
}
const stop = () => { cancelAnimationFrame(raf); raf = 0; };
/* glide so the photo point (px,py) ends up in the middle at scale ns */
function glide(ns, px, py, ms = 750) {
  stop(); touched = true;
  ns = clamp(ns, low, 2.5);
  const end = { x: place(vw / 2 - px * ns, vw, W * ns), y: place(vh / 2 - py * ns, vh, H * ns) };
  if (calm.matches) return set(ns, end.x, end.y);
  const from = { s, x: tx, y: ty }, t0 = performance.now();
  const step = (now) => {
    const t = clamp((now - t0) / ms, 0, 1), e = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
    set(from.s + (ns - from.s) * e, from.x + (end.x - from.x) * e, from.y + (end.y - from.y) * e);
    raf = t < 1 ? requestAnimationFrame(step) : 0;
  };
  raf = requestAnimationFrame(step);
}
/* zoom keeping the point under (x,y) where it is */
function zoomAt(f, x = vw / 2, y = vh / 2, smooth = false) {
  const ns = clamp(s * f, low, 2.5), px = (x - tx) / s, py = (y - ty) / s;
  if (!smooth) { stop(); touched = true; return set(ns, x - px * ns, y - py * ns); }
  glide(ns, px + (vw / 2 - x) / ns, py + (vh / 2 - y) / ns, 280);
}

const fingers = new Map();
let tap = { t: 0, x: 0, y: 0 }, down = null;
const local = (e) => { const r = view.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
view.addEventListener("pointerdown", (e) => {
  if (e.button > 0) return;
  stop(); try { view.setPointerCapture(e.pointerId); } catch {}
  fingers.set(e.pointerId, local(e));
  down = fingers.size === 1 ? { ...local(e), t: e.timeStamp, moved: false } : null;
});
view.addEventListener("pointermove", (e) => {
  const was = fingers.get(e.pointerId);
  if (!was) return;
  const now = local(e);
  if (down && Math.hypot(now.x - down.x, now.y - down.y) > 8) down.moved = true;
  if (fingers.size === 2) {
    const other = [...fingers].find(([id]) => id !== e.pointerId)[1];
    const d0 = Math.hypot(was.x - other.x, was.y - other.y), d1 = Math.hypot(now.x - other.x, now.y - other.y);
    const m0 = { x: (was.x + other.x) / 2, y: (was.y + other.y) / 2 }, m1 = { x: (now.x + other.x) / 2, y: (now.y + other.y) / 2 };
    const ns = clamp(s * (d0 ? d1 / d0 : 1), low, 2.5);
    touched = true;
    set(ns, m1.x - ((m0.x - tx) / s) * ns, m1.y - ((m0.y - ty) / s) * ns);
  } else if (s > low * 1.01) { touched = true; set(s, tx + now.x - was.x, ty + now.y - was.y); }
  fingers.set(e.pointerId, now);
});
const lift = (e) => {
  fingers.delete(e.pointerId);
  if (e.type !== "pointerup" || !down || down.moved || e.timeStamp - down.t > 350) return;
  const p = local(e);
  if (e.timeStamp - tap.t < 320 && Math.hypot(p.x - tap.x, p.y - tap.y) < 32) {
    tap.t = 0;
    if (s > low * 6) glide(low, W / 2, H / 2, 350); else zoomAt(2.6, p.x, p.y, true);
  } else tap = { t: e.timeStamp, ...p };
};
view.addEventListener("pointerup", lift);
view.addEventListener("pointercancel", lift);
view.addEventListener("wheel", (e) => {
  if (!e.ctrlKey && e.deltaY > 0 && s <= low * 1.001) return; // all the way out: let the page scroll
  e.preventDefault();
  const p = local(e);
  zoomAt(Math.exp(-e.deltaY * (e.ctrlKey ? 0.012 : e.deltaMode ? 0.05 : 0.0018)), p.x, p.y);
}, { passive: false });
view.addEventListener("keydown", (e) => {
  const step = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
  if (step) { stop(); touched = true; set(s, tx + step[0] * vw * 0.2, ty + step[1] * vh * 0.2); }
  else if (e.key === "+" || e.key === "=") zoomAt(1.5);
  else if (e.key === "-") zoomAt(1 / 1.5);
  else if (e.key === "0") glide(low, W / 2, H / 2, 300);
  else return;
  e.preventDefault();
});
$("zoom").addEventListener("click", (e) => {
  const z = e.target.closest("button")?.dataset.z;
  if (z === "in") zoomAt(1.8, vw / 2, vh / 2, true);
  if (z === "out") zoomAt(1 / 1.8, vw / 2, vh / 2, true);
  if (z === "all") glide(low, W / 2, H / 2, 450);
});

/* ---- finding somebody ---- */
function options() {
  hits.replaceChildren(...shown.map((p, i) => {
    const li = document.createElement("li"), a = document.createElement("span"), b = document.createElement("span");
    li.id = `hit${i}`; li.role = "option"; li.setAttribute("aria-selected", i === on);
    a.textContent = p.name; b.textContent = p.n ? `no. ${p.n}` : "on a chair";
    li.append(a, b);
    li.addEventListener("pointerdown", (e) => e.preventDefault());
    li.addEventListener("click", () => pick(p));
    return li;
  }));
  hits.hidden = !shown.length;
  q.setAttribute("aria-expanded", String(!!shown.length));
  if (on >= 0 && shown.length) { q.setAttribute("aria-activedescendant", `hit${on}`); $(`hit${on}`).scrollIntoView({ block: "nearest" }); }
  else q.removeAttribute("aria-activedescendant");
}
function close() { shown = []; on = -1; options(); }
function search() {
  shown = match(q.value, list); on = shown.length ? 0 : -1;
  options();
  const none = !!q.value.trim() && !!list.length && !shown.length;
  $("none").hidden = !none;
  $("count").textContent = shown.length ? `${shown.length} ${shown.length === 1 ? "match" : "matches"}.` : "";
}
q.addEventListener("input", search);
q.addEventListener("focus", () => {
  if (matchMedia("(pointer: coarse)").matches) $("find").scrollIntoView({ block: "start", behavior: calm.matches ? "auto" : "smooth" });
  if (q.value && picked) q.select();
});
q.addEventListener("blur", close);
q.addEventListener("keydown", (e) => {
  if (e.isComposing || e.keyCode === 229) return; // still choosing characters
  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    e.preventDefault();
    if (!shown.length) return search();
    on = (on + (e.key === "ArrowDown" ? 1 : shown.length - 1)) % shown.length;
    options();
  } else if (e.key === "Enter") { e.preventDefault(); if (shown[on]) pick(shown[on]); }
  else if (e.key === "Escape") { if (shown.length) close(); else q.value = ""; }
});

function ring(p) {
  const NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg"), path = document.createElementNS(NS, "path");
  svg.setAttribute("width", W); svg.setAttribute("height", H); svg.setAttribute("aria-hidden", "true");
  path.setAttribute("d", ringPath(p, data.size)); path.setAttribute("pathLength", "1"); path.classList.add("draw");
  path.addEventListener("animationend", () => path.classList.remove("draw"));
  svg.append(path);
  stage.querySelector("svg")?.remove();
  stage.append(svg);
}

function pick(p, write = true) {
  picked = p;
  q.value = p.name; $("none").hidden = true; close();
  if (matchMedia("(pointer: coarse)").matches) q.blur();
  if (write) history.replaceState(null, "", `#${encodeURIComponent(keyOf(p))}`);
  ring(p);
  // about four or five people across on a phone, six or seven on a desk
  glide(Math.max(vw / (vw < 560 ? 720 : 1100), low), p.x, p.y - (p.big ? 30 : 60));
  $("where").textContent = whereLine(p, data);
  if (write && matchMedia("(max-width: 899px)").matches) $("find").scrollIntoView({ block: "start", behavior: calm.matches ? "auto" : "smooth" });
  picture(p);
}

/* ---- their own picture ---- */
async function picture(p) {
  $("yours").hidden = true; $("saved").textContent = ""; file = null;
  try {
    await Promise.all([img.decode(), document.fonts.load("700 100px Jost"), document.fonts.load("500 30px Jost")]).catch(() => {});
    if (!img.naturalWidth) throw new Error("no photo");
    const canvas = document.createElement("canvas");
    drawPicture(canvas, img, data, p);
    const blob = await new Promise((done) => canvas.toBlob(done, "image/png"));
    if (picked !== p) return;
    const name = `team-photo-${p.n || keyOf(p)}.png`;
    file = new File([blob], name, { type: "image/png" });
    URL.revokeObjectURL(url); url = URL.createObjectURL(blob);
    const mine = $("mine");
    mine.src = url;
    mine.alt = `Your picture. It says: i'm in the team photo. ${whereLine(p, data)} A ring is drawn round you, and a small copy of the whole photo has a dot where you are.`;
    $("tell").href = composeUrl(p);
    $("tell").title = `${tweetText(p)} ${address(p)}`;
    $("yours").hidden = false;
  } catch {
    if (picked === p) $("where").textContent = `${whereLine(p, data)} your picture didn't draw. try again in a minute.`;
  }
}
function download() {
  const a = document.createElement("a");
  a.href = url; a.download = file.name;
  document.body.append(a); a.click(); a.remove();
  $("saved").textContent = "saved. attach it when you tell somebody.";
}
$("save").addEventListener("click", async () => {
  if (!file) return;
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], text: `${tweetText(picked)} ${address(picked)}` }); return; }
    catch (e) { if (e.name === "AbortError") return; }
  }
  download();
});

/* ---- start ---- */
function fromHash() {
  const key = location.hash.slice(1);
  if (!key || !data) return;
  const p = byKey(list, key);
  if (p && p !== picked) pick(p, false);
}
document.documentElement.classList.add("live");
stage.style.width = `${W}px`; stage.style.height = `${H}px`;
view.tabIndex = 0;
view.role = "group";
view.setAttribute("aria-label", "the photo. arrow keys move it, plus and minus zoom, zero shows all of it.");
$("zoom").hidden = false;
size();
addEventListener("resize", size);
addEventListener("hashchange", fromHash);
fetch(`photo.json${new URL(img.src).search}`).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((json) => {
  list = everybody(json); data = json;
  $("find").hidden = false;
  fromHash();
}).catch(() => { $("where").textContent = "the list didn't load. everybody's name is further down."; });
