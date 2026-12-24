/* 2027, so far: the map, the number, and the midnights as they happen */
import * as R from "./rules.js";
import { nounSvg } from "../returns/art.js";
import { desk as front } from "./desk.js";

const $ = (i) => document.getElementById(i), still = matchMedia("(prefers-reduced-motion:reduce)");
const query = new URLSearchParams(location.search), pretend = query.get("pretend") === "1";
/* ?at= starts the page's clock somewhere else, to watch it. it never sends anything */
const from = Date.parse(query.get("at") || ""), started = performance.now();
const clock = () => Number.isFinite(from) ? from + performance.now() - started : Date.now();
const CREAM_FOR = 10 * R.MINUTE, SETTLES = R.MINUTE, SWEEP = 1500, FLASH = 240;
const C = { sea: "#0b1533", off: "#33488f", on: "#ffb81f", new: "#ffeecb", pick: "#fbf8f0" };
/* lines words.json hasn't got */
const EXTRA = { en: { map: "a map of the world. left and right go through the midnights in order.", join: ", ", later: "in {time}", ago: "{time} ago", utc: "all thirty-seven midnights, in utc.", under: "under 0.1",
    name_short: "whose is it? a first name does.", name_long: "that name's too long. twenty-four letters.", where_bad: "where are you? two to thirty letters.", note_bad: "two to eighty letters, please.",
    handle: "that looks like a handle, and anybody can read the map.", secret: "that looks like a secret phrase. keep it to yourself.", private: "no phone numbers or email addresses. anybody can read the map.", coin: "no coins or wallet addresses here.", link: "no links, please.", other: "that won't go on the map. try other words.",
    failed: "it didn't go. try again in a minute." },
  zh: { map: "世界地图。按左右键，按顺序看每一个午夜。", join: "、", later: "还有{time}", ago: "{time}前", utc: "三十七个午夜，UTC时间。", under: "不到0.1",
    name_short: "你是谁？写个名字就行。", name_long: "名字太长了。最多二十四个字。", where_bad: "你在哪里？两到三十个字。", note_bad: "请写两到八十个字。",
    handle: "这像是一个账号名。地图是谁都能看的。", secret: "这像是一串密语。别告诉别人。", private: "请不要写电话号码或邮箱。地图是谁都能看的。", coin: "这里不收币和钱包地址。", link: "请不要放链接。", other: "这句话上不了地图。换个说法吧。",
    failed: "没发出去。过一分钟再试试。" } };

const [world, words, lines] = await Promise.all(["world.json", "words.json", "lines.json"].map((f) => fetch(f).then((r) => r.json())));
let lang;
try { lang = localStorage.getItem("officenoun.2027.lang"); } catch { /* private window */ }
if (lang !== "en" && lang !== "zh") lang = /^zh/i.test(navigator.languages?.[0] || navigator.language || "") ? "zh" : "en";
const say = (key, fill = {}) => (words[lang][key] ?? EXTRA[lang][key]).replace(/\{(\w+)\}/g, (_, k) => fill[k]);
const places = (list, most) => list.slice(0, most).map((p) => lang === "zh" ? words.places_zh[p] : p).join(EXTRA[lang].join);

/* ---- where everybody is ---- */
const zoneName = Intl.DateTimeFormat().resolvedOptions().timeZone, mineAt = new Date(2027, 0, 1).getTime();
const me = R.spotOf(zoneName, -new Date(2027, 0, 1).getTimezoneOffset() / 60, world);
const home = R.spotOf("America/Los_Angeles", -8, world), usAt = R.midnight(home.offset, world);
const cells = world.rows.map((row) => [...row].map(R.zoneOf)), order = world.zones.map((_, i) => R.sweep(world, i));
const rows = world.rows.length;

/* the parts that need scripts */
document.querySelectorAll(".js").forEach((x) => { x.hidden = false; });
let folk = null;

/* ---- the map ---- */
const canvas = $("world"), ctx = canvas.getContext("2d");
let u = 1, ox = 0, dpr = 1, W = 0, H = 0, shown = 0, sweeping = null, picked = -1;
function size() {
  dpr = window.devicePixelRatio || 1; W = $("map").clientWidth;
  const device = Math.round(W * dpr), whole = Math.floor(device / world.cols);
  /* a whole number of the screen's pixels to each square when that still reaches the edges; otherwise let them share */
  const fits = whole >= 3 && device - whole * world.cols <= device * .02;
  u = fits ? whole : device / world.cols; ox = fits ? Math.floor((device - whole * world.cols) / 2) : 0;
  canvas.width = device; canvas.height = Math.ceil(rows * u); H = canvas.height / dpr;
  canvas.style.width = device / dpr + "px"; canvas.style.height = H + "px";
}
const mix = (a, b, p) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - p) + parseInt(b.slice(i, i + 2), 16) * p).toString(16).padStart(2, "0")).join("");
/* cream for a few minutes after it happens, then it settles to gold */
const fresh = (t) => shown ? mix(C.new, C.on, Math.min(1, Math.max(0, (t - Date.parse(world.zones[shown - 1].at) - CREAM_FOR) / SETTLES))) : C.new;
const side = () => Number.isInteger(u) ? Math.max(1, Math.round(u * .8)) : u * .82;
function square(x, y, colour, grow = 0) { const s = side(); ctx.fillStyle = colour; ctx.fillRect(ox + x * u - grow, y * u - grow, s + grow * 2, s + grow * 2); }
function paint(t = clock()) {
  ctx.fillStyle = C.sea; ctx.fillRect(0, 0, canvas.width, canvas.height);
  const newest = shown - 1, cream = fresh(t);
  for (let y = 0; y < rows; y++) for (let x = 0; x < world.cols; x++) {
    const z = cells[y][x]; if (z < 0) continue;
    square(x, y, z === picked ? C.pick : sweeping && z === newest ? C.off : z === newest ? cream : z < newest ? C.on : C.off);
  }
  if (!sweeping) return dots();
  const list = order[newest], p = performance.now() - sweeping.start;
  list.forEach(([x, y], i) => {
    const since = p - i / list.length * SWEEP;
    if (since >= 0) square(x, y, since < FLASH ? mix("#ffffff", C.new, since / FLASH) : C.new, since < FLASH ? u * .25 * (1 - since / FLASH) : 0);
  });
  /* a few little islands would be easy to miss */
  if (list.length < 60) for (const at of [0, 280, 560]) {
    const q = (p - at) / 900; if (q < 0 || q > 1) continue;
    ctx.strokeStyle = C.new; ctx.globalAlpha = 1 - q; ctx.lineWidth = 2 * dpr;
    for (const [x, y] of [list[0], list[list.length - 1]]) { const r = (3 + q * 22) * dpr; ctx.strokeRect(ox + x * u + u / 2 - r, y * u + u / 2 - r, r * 2, r * 2); }
    ctx.globalAlpha = 1;
  }
  dots();
}
/* everybody who's left a name: a pink square where they are, mint if it's you */
function dots() {
  if (!folk) return;
  const d = Math.max(Math.round(3 * dpr), Math.round(u));
  for (const p of folk.spots()) { ctx.fillStyle = p.mine ? "#79d3bd" : "#ff9fb0"; ctx.fillRect(Math.round(ox + (p.column + .5) * u - d / 2), Math.round((p.row + .5) * u - d / 2), d, d); }
}

/* ---- the owl, the mint square and their labels ---- */
const css = (col) => (ox + col * u) / dpr, snap = (v) => Math.round(v * dpr) / dpr;
let owlBox = { x: 0, y: 0, w: 0, h: 0 };
function stand() {
  const D = window.OfficeStaffData, k = Math.max(1, Math.round(dpr * (W < 600 ? 1 : W < 1100 ? 2 : 3))), s = 32 * k / dpr;
  const x = snap(Math.max(2, css(home.column) - s * 1.55)), y = snap(Math.max(0, css(home.row) + css(4) - css(0) - s));
  owlBox = { x, y, w: s, h: s };
  const owl = $("owl"); Object.assign(owl.style, { left: x + "px", top: y + "px", width: s + "px", height: s + "px" });
  if (D && !owl.firstChild) owl.innerHTML = nounSvg({ head: "owl", body: "computerblue", accessory: "none", glasses: "square red" });
  const dot = Math.max(8, snap(u / dpr * 1.6)), here = $("here");
  here.hidden = false;
  Object.assign(here.style, { width: dot + "px", height: dot + "px", left: snap(css(me.column + .5) - dot / 2) + "px", top: snap(css(me.row + .5) - css(0) - dot / 2) + "px" });
}
const hits = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
function place(el, x, y) { el.style.left = snap(x) + "px"; el.style.top = snap(y) + "px"; return { x, y, w: el.offsetWidth, h: el.offsetHeight }; }
function labels(t) {
  const together = mineAt === usAt, us = $("us"), you = $("you");
  const text = (el, waiting, done, at) => { const later = at > t; el.textContent = say(later ? waiting : done, { time: R.howLong(at - t, lang) }); el.classList.toggle("in", !later); el.hidden = false; };
  text(us, together ? "both" : "us", together ? "bothin" : "usin", usAt);
  const clampX = (x, w) => Math.min(Math.max(2, x), W - w - 2);
  const usBox = place(us, clampX(owlBox.x + owlBox.w / 2 - us.offsetWidth / 2, us.offsetWidth), owlBox.y + owlBox.h + 2);
  if (together) { you.hidden = true; return; }
  text(you, "you", "youin", mineAt);
  const w = you.offsetWidth, h = you.offsetHeight, x = css(me.column + .5), y = css(me.row + .5) - css(0);
  const dot = { x: x - 7, y: y - 7, w: 14, h: 14 };
  const spots = [[x + 10, y - h / 2], [x - 10 - w, y - h / 2], [x - w / 2, y - 10 - h], [x - w / 2, y + 10]];
  for (let d = 1; d < 6; d++) spots.push([x - w / 2, y + 10 + d * (h + 2)], [x - w / 2, y - 10 - h - d * (h + 2)]);
  const free = spots.map(([a, b]) => ({ x: clampX(a, w), y: Math.max(0, b), w, h })).find((r) => ![owlBox, usBox, dot].some((o) => hits(r, o))) || { x: clampX(x, w), y: usBox.y + usBox.h + 4 };
  place(you, free.x, free.y);
}

/* ---- the words and the number ---- */
const percent = R.percent;
const set = (el, text) => { if (el.textContent !== text) { el.textContent = text; return true; } return false; };
function fit(el, most, width) {
  el.style.fontSize = "100px";
  const wide = el === $("title") ? Math.max($("t1").offsetWidth, $("t2").offsetWidth) : el.scrollWidth;
  el.style.fontSize = Math.min(most, Math.floor(100 * width / wide)) + "px";
}
const desk = () => matchMedia("(min-width:900px)").matches;
const room = (el) => el.clientWidth - parseFloat(getComputedStyle(el).paddingLeft) - parseFloat(getComputedStyle(el).paddingRight);
let fitted = "";
function number(t) {
  const state = R.now(t, world), word = R.big(state);
  let text = word.word ? say(word.word) : percent(word.percent);
  /* while the squares are lighting, the number rolls up with them */
  if (sweeping && !word.word) { const p = Math.min(1, (performance.now() - sweeping.start) / SWEEP), was = shown > 1 ? world.zones[shown - 2].sofar : 0; if (p < 1) text = percent(was + (state.share - was) * (1 - (1 - p) ** 3)); }
  const el = $("big"); set(el, text); el.classList.toggle("none", state.nobody);
  const shape = word.word ? text : lang + "%";
  if (shape !== fitted) { fitted = shape; fit(el, desk() ? Math.min(160, innerHeight * .19) : 116, room($("count"))); }
  const just = state.last && say("justin", { places: places(state.last.places, 4) });
  set($("beside"), state.nobody ? say("first", { place: places(state.next.places, 1), time: R.howLong(Date.parse(state.next.at) - t, lang) })
    : state.everybody ? say("last") : word.word === "afew" ? just : say("of") + (lang === "zh" ? "" : " ") + just);
  set($("aside"), R.aside(t, lines, lang, world)); $("aside").hidden = !$("aside").textContent;
  $("next").hidden = state.nobody || state.everybody;
  if (!$("next").hidden) set($("next"), say("next", { places: places(state.next.places, 1), time: R.howLong(Date.parse(state.next.at) - t, lang) }));
}

/* ---- a midnight, while you're looking ---- */
function frame() {
  if (!sweeping) return;
  if (performance.now() - sweeping.start > SWEEP + FLASH + 700) { sweeping = null; paint(); number(clock()); return; }
  paint(); number(clock()); requestAnimationFrame(frame);
}
let cream = "";
function tick() {
  const t = clock(), n = R.now(t, world).happened;
  if (n !== shown) {
    const one = n === shown + 1 && !document.hidden;
    shown = n; picked = -1; $("tip").hidden = true;
    if (one) {
      const z = world.zones[n - 1];
      $("said").textContent = say("justin", { places: places(z.places, 8) });
      if (!still.matches) { sweeping = { start: performance.now() }; $("big").classList.remove("pop"); void $("big").offsetWidth; $("big").classList.add("pop"); requestAnimationFrame(frame); }
    }
    if (!sweeping) paint(t);
    cream = fresh(t);
  } else if (!sweeping && fresh(t) !== cream) { cream = fresh(t); paint(t); }
  if (!sweeping) number(t);
  labels(t); folk.tick(t);
}

/* ---- touching the map ---- */
function about(i, x, y) {
  const z = world.zones[i], at = Date.parse(z.at), t = clock(), tip = $("tip");
  tip.textContent = say(at > t ? "spotwait" : "spotin", { places: places(z.places, 3), time: R.howLong(Math.abs(at - t), lang) });
  tip.hidden = false;
  place(tip, Math.min(Math.max(4, x - tip.offsetWidth / 2), W - tip.offsetWidth - 4), y > tip.offsetHeight + 20 ? y - tip.offsetHeight - 14 : y + 18);
  return tip.textContent;
}
const hush = () => { $("tip").hidden = true; if (picked >= 0) { picked = -1; paint(); } };
/* who's on the squares within a finger of here */
const who = (x, y) => folk.spots().filter((p) => Math.hypot(css(p.column + .5) - x, (p.row + .5) * u / dpr - y) < 9).map((p) => p.label);
function touch(e) {
  const h = under(e), names = who(h.x, h.y);
  if (names.length) { const tip = $("tip"); tip.textContent = names.slice(0, 4).join("\n"); tip.hidden = false; place(tip, Math.min(Math.max(4, h.x - tip.offsetWidth / 2), W - tip.offsetWidth - 4), h.y > tip.offsetHeight + 20 ? h.y - tip.offsetHeight - 14 : h.y + 18); return tip.textContent; }
  if (h.best < 0) { hush(); return ""; }
  return about(h.best, h.x, h.y);
}
function under(e) {
  const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, col = Math.floor((x * dpr - ox) / u), row = Math.floor(y * dpr / u);
  let best = -1, near = 17;
  for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const z = cells[row + dy]?.[col + dx], d = dx * dx + dy * dy; if (z >= 0 && d < near) { near = d; best = z; } }
  return { best, x, y };
}
canvas.addEventListener("pointermove", touch);
canvas.addEventListener("pointerdown", (e) => { $("said").textContent = touch(e); });
canvas.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") hush(); });
$("map").addEventListener("keydown", (e) => {
  if (e.key === "Escape") return hush();
  const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (!step) return;
  e.preventDefault();
  picked = picked < 0 ? Math.max(0, shown - 1) : (picked + step + world.zones.length) % world.zones.length;
  paint();
  const [x, y] = order[picked][order[picked].length >> 1];
  $("said").textContent = about(picked, css(x), y * u / dpr);
});
$("map").addEventListener("blur", hush);

/* ---- all of it ---- */
function draw() {
  document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
  document.title = `${say("title")} · Office Noun`;
  $("t1").textContent = say("title1"); $("t2").textContent = say("title2");
  $("lang").hidden = false; $("lang").textContent = say("switch"); $("lang").lang = lang === "zh" ? "en" : "zh-CN";
  $("map").setAttribute("aria-label", say("map"));
  $("mode").hidden = !pretend && !Number.isFinite(from); $("mode").textContent = say(pretend ? "pretend" : "looking");
  fit($("title"), desk() ? innerHeight * .17 : 200, desk() ? room($("title")) : room($("title")) - 2);
  $("toorder").textContent = say("order"); $("order-sub").textContent = say("ownclock");
  size(); stand(); fitted = ""; hush(); folk.draw(); paint(); number(clock()); labels(clock());
}
$("lang").onclick = () => { lang = lang === "zh" ? "en" : "zh"; try { localStorage.setItem("officenoun.2027.lang", lang); } catch { /* fine */ } draw(); };
folk = front({ $, world, lines, say, places, clock, me, mineAt, pretend, sends: !pretend && !Number.isFinite(from), lang: () => lang, zoneName, canvas: { cells, order }, repaint: () => { if (!sweeping) paint(); } });
shown = R.now(clock(), world).happened; cream = fresh(clock());
draw();
folk.pull();
let wide = `${$("map").clientWidth}x${devicePixelRatio}`;
new ResizeObserver(() => { const w = `${$("map").clientWidth}x${devicePixelRatio}`; if (w !== wide) { wide = w; draw(); } }).observe($("map"));
document.fonts.ready.then(draw);
setInterval(tick, 200);
document.addEventListener("visibilitychange", () => { if (!document.hidden) tick(); });
