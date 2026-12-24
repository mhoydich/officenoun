/* only what's near the screen is in the page. above it there's one empty block, as tall as what's been taken out */
import { item } from "./render.js";
import { num } from "./words.js";
import { OPENS, PRESSES, percent, refusal, reading, saw, count, enough, fromHash } from "./rules.js";
import { certificate, WHO } from "./cert.js";
import { noun, stand } from "../cabinet/noun.js";

const $ = (id) => document.getElementById(id), root = document.documentElement;
const list = $("list"), above = $("above"), film = root.classList.contains("film");
const staff = window.OfficeStaffData, who = staff && noun(staff, WHO);
const GUESS = film ? 300 : 140;                     /* a generous height for a clause we haven't seen */
let first = 1, last = 0, gap = 0, read = reading(1), presses = 0, on = false, busy = false, rest = 0, wide = 0;

const li = (n) => document.getElementById("c" + n);
const space = (h) => { gap = Math.max(0, h); above.style.height = gap + "px"; };
const move = (y) => scrollBy({ top: y, behavior: "instant" });
function picture(kind) {
  const c = document.createElement("canvas");
  c.width = 92; c.height = 64;
  const g = c.getContext("2d");
  if (who) stand(g, who, 40, 64, 2, kind === "asleep" ? 7 : 0);
  if (kind === "asleep") { g.fillStyle = "#13204d"; g.font = "700 15px Jost, sans-serif"; g.fillText("z", 72, 24); g.font = "700 11px Jost, sans-serif"; g.fillText("z", 82, 12); }
  return c;
}
const dress = (from) => { for (const s of from.querySelectorAll("[data-noun]:empty")) s.append(picture(s.dataset.noun)); };
function make(from, to) {
  const t = document.createElement("template"); let html = "";
  for (let n = from; n <= to; n++) html += item(n);
  t.innerHTML = html; dress(t.content); return t.content;
}
function append(k) { list.append(make(last + 1, last + k)); last += k; }
function prepend(k) {
  const to = first - 1; first = Math.max(1, first - k);
  const before = list.offsetHeight; list.prepend(make(first, to));
  const grew = list.offsetHeight - before, over = grew - gap;
  space(gap - grew);
  if (over > 0) move(over);                         /* nothing left to take it out of */
}
function fill() {
  const vh = innerHeight;
  while (list.getBoundingClientRect().bottom < vh * 3) append(12);
  while (first > 1 && list.getBoundingClientRect().top > -vh * 1.5) prepend(10);
  if (first === 1 && gap) { const spare = gap; space(0); move(-spare); }
  for (let el = list.firstElementChild; el && el.getBoundingClientRect().bottom < -vh * 3; el = list.firstElementChild) {
    space(gap + el.offsetHeight); el.remove(); first++;
  }
  for (let el = list.lastElementChild; el && el.getBoundingClientRect().top > vh * 5; el = list.lastElementChild) { el.remove(); last--; }
}
/* straight to clause n, with its top at y on the screen */
function jump(n, y) {
  list.textContent = ""; first = Math.max(1, n - 8); last = first - 1;
  space((first - 1) * GUESS);
  append(n - first + 14);
  /* by its words, not its box: one of them has a great deal of room around it */
  const top = () => li(n).querySelector("p").getBoundingClientRect().top + scrollY - y;
  while (list.getBoundingClientRect().bottom + scrollY < top() + innerHeight * 2) append(12);
  scrollTo({ top: Math.max(0, top()), behavior: "instant" });
  fill();
}
/* the first and last clauses anybody can actually see */
function showing() {
  const floor = innerHeight - $("bar").offsetHeight; let top = 0, bottom = 0;
  for (const el of list.children) {
    const r = el.getBoundingClientRect();
    if (r.bottom <= 24) continue;
    if (r.top >= floor) break;
    top ||= el.value; if (r.top < floor - 40) bottom = el.value;
  }
  return { top: top || first, bottom: bottom || top || first };
}
function light(how) {
  on = true;
  $("agree").removeAttribute("aria-disabled"); $("bar").classList.add("on");
  $("say").textContent = how;
}
/* the number is how far in you are: the clauses that have gone off the top, and it doesn't go back down */
let furthest = 0;
function number(top) {
  furthest = Math.max(furthest, top - 1);
  $("pc").textContent = `${percent(furthest)}% read`;
  $("reader").hidden = top < 1000;
}
function tell() {
  const v = showing();
  if (scrollY > 0) read = saw(read, v.top, v.bottom);
  number(v.top);
  if (!on && enough(read)) light("that'll do.");
}
function moved() {
  if (busy) return;
  busy = true;
  requestAnimationFrame(() => {
    busy = false;
    /* dragged off into the empty part: go to roughly there */
    if (list.getBoundingClientRect().top > innerHeight * 2 && first > 1) jump(Math.max(1, Math.round(first * scrollY / Math.max(1, gap))), 40);
    else fill();
    tell();
    clearTimeout(rest);
    rest = setTimeout(() => { const t = showing().top; history.replaceState(null, "", location.pathname + location.search + (t > 1 ? "#c" + t : "")); }, 400);
  });
}
/* from a link. what's above it hasn't been read */
function open_at(n) { read = reading(n); furthest = 0; jump(n, innerHeight * .2); tell(); }
let note = 0;
function say(text) { $("copied").textContent = text; clearTimeout(note); note = setTimeout(() => ($("copied").textContent = ""), 2600); }

list.addEventListener("click", async (e) => {
  const b = e.target.closest(".num");
  if (!b) return;
  const url = `${location.origin}${location.pathname}#c${b.dataset.n}`;
  try { await navigator.clipboard.writeText(url); say(`link to ${num(+b.dataset.n)} copied.`); }
  catch { history.replaceState(null, "", "#c" + b.dataset.n); say("the link's in the address bar."); }
});
$("agree").addEventListener("click", () => {
  if (on) return thanks();
  presses++;
  $("say").textContent = refusal(presses, count(read));
  if (presses >= PRESSES) light("fine.");
});
function thanks() {
  $("say").textContent = "thank you. nobody's ever got this far.";
  const date = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }).toLowerCase();
  certificate($("cert"), { read: count(read), last: read.hi, honest: enough(read), date }, staff);
  $("cert").setAttribute("aria-label", `a certificate: somebody read ${count(read)} clauses of our terms and conditions and agreed anyway.`);
  $("thanks").textContent = "thank you. nobody's ever got this far.";
  $("done").showModal();
}
$("back").addEventListener("click", () => $("done").close());
$("keep").addEventListener("click", () => {
  $("cert").toBlob(async (blob) => {
    const file = new File([blob], "agreed.png", { type: "image/png" });
    if (navigator.canShare?.({ files: [file] }) && matchMedia("(pointer: coarse)").matches) {
      try { return await navigator.share({ files: [file] }); } catch (e) { if (e.name === "AbortError") return; }
    }
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }, "image/png");
});

/* for filming: clause n (fractions allowed) a third of the way down, at once */
window.agree = {
  at(n) {
    const k = Math.max(1, Math.floor(n)), part = Math.max(0, n - k);
    jump(k, innerHeight / 3);
    move(part * li(k).offsetHeight); fill();
    read = { ...saw(reading(1), 1, k), honest: false };
    furthest = 0; number(k);
  }
};

async function open() {
  history.scrollRestoration = "manual";
  try { await Promise.all([document.fonts.load("500 18px Jost"), document.fonts.load("700 18px Jost")]); } catch {}
  if (who) $("reader").append(picture("awake"));
  const n = fromHash(location.hash);
  if (n > 1) open_at(n); else { list.textContent = ""; first = 1; last = 0; space(0); scrollTo(0, 0); fill(); tell(); }
  wide = innerWidth;
  addEventListener("scroll", moved, { passive: true });
  addEventListener("resize", () => {
    if (innerWidth === wide) return moved();
    wide = innerWidth;
    jump(kept, 24); tell();                           /* the phone's been turned: same clause, same place */
  });
  addEventListener("scroll", () => { if (innerWidth === wide) kept = showing().top; }, { passive: true });
  addEventListener("hashchange", () => { const m = fromHash(location.hash); if (m) open_at(m); });
}
let kept = 1;
if (!root.classList.contains("early")) open();
else if (OPENS - Date.now() < 864e5) setTimeout(() => { root.classList.remove("early"); open(); }, OPENS - Date.now());
