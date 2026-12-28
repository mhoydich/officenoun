// The plan, the repeat-purchase example and the odds reader on /exits/. Nothing typed here goes anywhere.
import { HIGH, LOW, START, amount, dollars, lossRange, money, pack, pct, receipt, round, tally, walk } from "./rules.js";

const $ = (id) => document.getElementById(id);
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const make = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
const SVG = "http://www.w3.org/2000/svg";

/* ---- the plan ---- */
const plan = $("plan"), rooms = [...plan.querySelectorAll(".room")], { rooms: doors, sample } = JSON.parse($("rooms").textContent);
const fee = (li) => doors[li.dataset.room].fee;
let cash = START, mode = "out", picked = rooms[0], stop = () => {};

/* where things are on the plan. the middle of something, and its edges */
function spot(el) { const a = el.getBoundingClientRect(), b = plan.getBoundingClientRect(), left = a.left - b.left, top = a.top - b.top; return { left, top, x: left + a.width / 2, y: top + a.height / 2 }; }
const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), length = (list) => list.slice(1).reduce((n, p, i) => n + far(p, list[i]), 0);
const path = (list) => "M" + list.map((p) => p.map((n) => n.toFixed(1)).join(" ")).join("L");
/* out of the room, through its door, along the hall and off at the exit. the line on the floor starts at the door */
function way(li) {
  const me = spot(li.querySelector(".noun")), gap = spot(li.querySelector(".way")), exit = spot($("exit")), wide = getComputedStyle($("hall")).flexDirection === "row";
  const from = [me.x, me.y], door = [gap.x, gap.y], turn = wide ? [door[0], exit.y] : [exit.x, door[1]], end = wide ? [exit.left - 12, exit.y] : [exit.x, exit.top - 10];
  const walk = [from, wide ? [door[0], from[1]] : [from[0], door[1]], door, turn, [exit.x, exit.y]].filter((p, i, all) => !i || far(p, all[i - 1]) > 1);
  const out = { walk: path(walk), length: length(walk), door: length(walk.slice(0, walk.indexOf(door) + 1)) / length(walk) }, arrow = ([x, y], dx, dy) => `M${x - dx * 11 - dy * 10} ${y - dy * 11 - dx * 10}L${x} ${y}L${x - dx * 11 + dy * 10} ${y - dy * 11 + dx * 10}`;
  if (wide ? end[0] > turn[0] + 20 : end[1] > turn[1] + 20) return { ...out, line: path([door, turn, end]), tip: wide ? arrow(end, 1, 0) : arrow(end, 0, 1) };
  if (!wide) return { ...out, line: path([door, turn]), tip: "" };
  /* the exit's right outside this door */
  const down = door[1] < exit.y ? 1 : -1, stop = [door[0], exit.y - down * ($("exit").offsetHeight / 2 + 10)];
  return { ...out, line: path([door, stop]), tip: arrow(stop, 0, down) };
}
const route = document.createElementNS(SVG, "svg"), line = document.createElementNS(SVG, "path"), tip = document.createElementNS(SVG, "path");
route.setAttribute("class", "route"); route.setAttribute("aria-hidden", "true"); tip.setAttribute("class", "tip"); route.append(line, tip);
function draw() { const w = way(picked); line.setAttribute("d", w.line); tip.setAttribute("d", w.tip); }

function figures() {
  for (const li of rooms) {
    const f = fee(li); if (!f) continue;
    const { out, share } = walk(f, cash);
    const card = $(li.dataset.room);
    li.querySelector(".out").textContent = card.querySelector(".tag").textContent = dollars(out);
    card.querySelector(".gone strong").textContent = money(out);
    card.querySelector(".budget").textContent = money(cash);
    li.querySelector(".stays").setAttribute("d", `M-50 0h${((1 - share) * 100).toFixed(2)}`);
  }
}
function mat() {
  const f = fee(picked), room = doors[picked.dataset.room], name = $("name"), left = $("left");
  name.replaceChildren(room.name, make("span", room.where));
  const slug = picked.dataset.room;
  const link = make("a", "Room details");
  link.href = `#${slug}`;
  const detail = mode === "out" ? room.say : room[mode];
  $("said").replaceChildren(detail + " ", link);
  if (slug === "rips" && mode === "out") {
    const reader = make("a", "Check a pack");
    reader.href = "#reader";
    $("said").append(" · ", reader);
  }
  if (mode === "out" && f) {
    left.replaceChildren(money(walk(f, cash).out), make("small", `of your ${money(cash)}`));
  } else {
    left.replaceChildren();
  }
  $("mat").classList.toggle("compact", !left.hasChildNodes());
}
function leave() {
  stop();
  const f = fee(picked);
  if (calm.matches || mode !== "out" || !f || !CSS.supports("offset-path", 'path("M0 0L1 1")')) return;
  const w = way(picked), walker = make("div", null, "walker"), tag = make("span", dollars(cash)), took = 700 + w.length * 2.4, began = performance.now();
  walker.setAttribute("aria-hidden", "true"); walker.append(tag, picked.querySelector(".noun").cloneNode(true)); walker.style.offsetPath = `path("${w.walk}")`; plan.append(walker);
  let frame = 0, late = 0, paid = false;
  const step = (now) => {
    const t = Math.min(1, (now - began) / took);
    walker.style.offsetDistance = `${t * 100}%`;
    if (!paid && t > w.door) { paid = true; tag.textContent = dollars(walk(f, cash).out); tag.className = "less"; }
    if (t < 1) frame = requestAnimationFrame(step); else late = setTimeout(stop, 900);
  };
  stop = () => { cancelAnimationFrame(frame); clearTimeout(late); walker.remove(); stop = () => {}; };
  frame = requestAnimationFrame(step);
}
function pick(li, go) {
  for (const r of rooms) { r.classList.toggle("on", r === li); r.firstElementChild.setAttribute("aria-current", String(r === li)); }
  picked = li; draw(); mat(); if (go) leave(); else stop();
}
plan.append(route);
plan.addEventListener("click", (e) => {
  const a = e.target.closest(".room > a");
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault();
  plan.closest(".sign").classList.add("picked");
  pick(a.parentElement, true);
  const panel = $("mat");
  if (getComputedStyle(panel).position === "static" && panel.getBoundingClientRect().bottom > innerHeight) {
    panel.scrollIntoView({ block: "nearest" });
  }
});
const cashField = $("cash");
cashField.addEventListener("focus", () => cashField.select());
cashField.addEventListener("input", () => {
  const n = amount(cashField.value), ok = n !== null && n >= LOW && n <= HIGH;
  cashField.setAttribute("aria-invalid", String(!ok));
  $("limit").className = ok ? "sr" : "error";
  $("limit").textContent = ok ? "Enter $10 to $5,000." : `Enter $10 to $5,000. Still showing ${money(cash)}.`;
  stop();
  if (ok) { cash = n; figures(); mat(); }
});
cashField.addEventListener("change", () => {
  if (cashField.getAttribute("aria-invalid") !== "true") { cashField.value = money(cash); leave(); }
});
cashField.addEventListener("keydown", e => { if (e.key === "Enter") cashField.blur(); });
$("show").addEventListener("click", (e) => {
  const b = e.target.closest("button"); if (!b) return;
  mode = b.dataset.show;
  for (const o of $("show").children) o.setAttribute("aria-pressed", String(o === b));
  for (const li of rooms) for (const s of li.querySelectorAll("a > span")) s.hidden = !s.classList.contains(mode);
  pick(picked, false);
});
$("tools").hidden = false; $("cash").value = money(cash);
figures(); pick(picked, false);
new ResizeObserver(() => { draw(); stop(); }).observe(plan);
// Leave space for the result when tabbing through rooms with the sticky panel open.
new ResizeObserver(() => {
  plan.style.setProperty("--mat", $("mat").offsetHeight + "px");
}).observe($("mat"));
document.fonts?.ready.then(draw);
calm.addEventListener("change", () => stop());

/* ---- the rooms, one at a time ---- */
/* on a phone they start shut, or it's a very long way to the end. going to one opens it */
const cards = [...document.querySelectorAll(".card")], phone = matchMedia("(max-width: 699px)");
const visit = () => { const card = cards.find((c) => c.id === location.hash.slice(1)); if (card && !card.open) { card.open = true; card.scrollIntoView(); } };
if (phone.matches) for (const c of cards) c.open = false;
phone.addEventListener("change", (e) => { if (!e.matches) for (const c of cards) c.open = true; });
addEventListener("hashchange", visit); visit();
let closedBeforePrint = [];
addEventListener("beforeprint", () => {
  closedBeforePrint = cards.filter(c => !c.open);
  for (const c of closedBeforePrint) c.open = true;
});
addEventListener("afterprint", () => { for (const c of closedBeforePrint) c.open = false; });
/* pressing the same link twice doesn't change the address, so the card has to be opened by hand */
document.addEventListener("click", (e) => { const a = e.target.closest('.mat a[href^="#"]'); if (a && a.hash === location.hash) visit(); });

/* ---- A repeat-purchase illustration, no random draws ---- */
const turns = $("turns"), bars = [...$("trips").children];
const rounds = round(Number($("go").dataset.back), START, bars.length - 1);
function showTurns(count) {
  turns.value = String(count);
  $("trip-count").value = String(count);
  const rows = rounds.slice(0, count), last = rows.at(-1);
  bars.forEach((bar, i) => {
    bar.classList.toggle("done", i <= count);
    bar.classList.toggle("now", i === count);
  });
  $("tape").replaceChildren(...receipt(rows).map(([label, amount]) => {
    const li = make("li");
    li.append(make("span", label), make("span", amount));
    return li;
  }));
  $("rung").textContent = money(last?.spent ?? 0);
  $("tally").textContent = tally(last);
  $("again").disabled = count >= rounds.length;
  $("over").disabled = count === 0;
}
turns.addEventListener("input", () => showTurns(turns.valueAsNumber));
$("again").addEventListener("click", () => showTurns(turns.valueAsNumber + 1));
$("over").addEventListener("click", () => { showTurns(0); turns.focus(); });
$("trips").addEventListener("click", e => {
  const index = bars.indexOf(e.target.closest("li"));
  if (index >= 0) showTurns(index);
});
$("press").hidden = false;
showTurns(10);

/* ---- Read the label. Unknowns stay unknown. ---- */
const odds = $("odds"), lines = $("lines"), out = $("reads");
function labelRows() {
  [...lines.children].forEach((li, i) => {
    const labels = ["chance in percent", "card value or minimum in dollars", "maximum in dollars, optional"];
    li.querySelectorAll("input").forEach((input, j) => input.setAttribute("aria-label", `Row ${i + 1}, ${labels[j]}`));
    const remove = li.querySelector("button");
    remove.setAttribute("aria-label", `Remove row ${i + 1}`);
    remove.disabled = lines.children.length < 2;
  });
}
function row({ chance = "", worth = "", high = "" } = {}) {
  const li = make("li");
  for (const value of [chance, worth, high]) {
    const field = make("input");
    field.type = "text";
    field.inputMode = "decimal";
    field.maxLength = 14;
    field.value = String(value);
    li.append(field);
  }
  const remove = make("button", "×");
  remove.type = "button";
  li.append(remove);
  return li;
}
function read() {
  const field = (input, options) => {
    const n = amount(input.value, options);
    input.setAttribute("aria-invalid", String(n === null));
    return n;
  };
  const price = field($("price")), buyback = field($("buyback"), { percent: true, zero: true });
  const values = [...lines.children].map(li => {
    const [a, b, c] = li.querySelectorAll("input");
    const chance = field(a, { percent: true, zero: true }), worth = field(b, { zero: true });
    const high = c.value.trim() ? field(c, { zero: true }) : worth;
    c.setAttribute("aria-invalid", String(high === null || high < worth));
    return { chance, worth, high };
  });
  const error = msg => { out.replaceChildren(make("p", msg)); };
  if (price === null) return error("Enter a positive pack price with up to two decimal places.");
  if (buyback === null) return error("Use a buyback rate from 0% to 100%.");
  if (values.some(v => v.chance === null)) return error("Each chance must be between 0% and 100%.");
  if (values.some(v => v.worth === null || v.high === null)) return error("Enter each card’s value in dollars, with up to two decimals. Leave the last box blank for an exact value.");
  if (values.some(v => v.high < v.worth)) return error("The top of a range must be at least its starting value.");
  const sum = values.reduce((n, r) => n + Math.round(r.chance * 1e6), 0);
  if (sum !== 100e6) return error(`The odds add up to ${pct(sum / 100e6)}. They need to add up to 100% before we can calculate a result.`);
  const original = price === sample.price && buyback === sample.buyback && JSON.stringify(values) === JSON.stringify(sample.lines);
  const result = pack({ price, buyback, lines: values, mean: original ? sample.mean : null });
  if (!result) return error("Check the values and percentages before continuing.");
  const average = result.dollars === null
    ? `The average could be anywhere from ${money(result.min)} to ${money(result.max)}. We’d need the values within each range to narrow it down.`
    : original ? `The seller’s reported average gives an estimated offer of ${money(result.dollars).slice(1)} USDC. The actual offer depends on the card.`
      : `Average offer ${money(result.dollars)} on a ${money(price)} pack, before other charges.`;
  const gap = result.dollars === null ? null : result.dollars - price;
  let difference = "";
  if (gap !== null && Math.abs(gap) >= 1e-8) {
    const amount = Math.abs(gap) < 0.005 ? "less than 1¢" : money(Math.abs(gap));
    difference = ` That’s ${amount} ${gap < 0 ? "below" : "above"} the price on average.`;
  }
  const threshold = result.threshold === null ? "A 0% buyback pays nothing." : `To break even, the card must be valued at ${money(result.threshold)} or more.`;
  out.replaceChildren(make("b", lossRange(result)), make("p", "chance of getting less than you paid."), make("p", average + difference), make("p", threshold));
}
function preset(single = false) {
  $("price").value = String(sample.price);
  $("buyback").value = String(sample.buyback);
  lines.replaceChildren(...(single ? [row({ chance: 100, worth: 60 })] : sample.lines.map(row)));
  labelRows();
  read();
}
$("add-line").addEventListener("click", () => {
  const li = row();
  lines.append(li);
  labelRows();
  read();
  li.querySelector("input").focus();
});
$("reset").addEventListener("click", () => preset());
$("single").addEventListener("click", () => { preset(true); lines.querySelectorAll("input")[1].select(); });
lines.addEventListener("click", e => {
  const li = e.target.closest("button")?.parentElement;
  if (!li || lines.children.length <= 1) return;
  const target = li.nextElementSibling ?? li.previousElementSibling;
  li.remove();
  labelRows();
  read();
  target.querySelector("input").focus();
});
odds.addEventListener("input", read);
odds.addEventListener("submit", e => e.preventDefault());
preset();
odds.hidden = false;
