import { choose, pattern, link, step, plain, PARTS } from "./pattern.js";
import { slots } from "./render.js";
import { film } from "./cloth.js";

const staff = window.OfficeStaffData, $ = (id) => document.getElementById(id), q = new URLSearchParams(location.search), filming = q.get("film") === "1";
let who = choose(staff, Object.fromEntries(q)), p, sewn = null;
$("join").checked = q.get("join") === "1";
const gauge = () => { const s = +$("kst").value, r = +$("krw").value; return s > 0 && r > 0 ? [s, r] : null; };

function draw() {
  const joined = $("join").checked;
  p = pattern(staff, who, { join: joined });
  const s = slots(p, { joined, gauge: gauge() });
  for (const [id, html] of Object.entries(s)) if (id !== "title") $(id).innerHTML = html;
  document.querySelectorAll("[data-title]").forEach((e) => { e.textContent = s.title; });
  for (const [part] of PARTS) $("n-" + part).textContent = plain(part, who[part]);
  $("joinrow").hidden = !joined && !p.near.length;
  $("link").href = link(who) + (joined ? "&join=1" : "");
  if (sewn !== null) film($("cloth"), p, sewn);
}
function change(next) {
  who = next; sewn = null; $("cloth").hidden = true; $("big").hidden = false;
  draw();
  const u = new URL(location.href);
  for (const [part] of PARTS) u.searchParams.set(part, new URL(link(who)).searchParams.get(part));
  if ($("join").checked) u.searchParams.set("join", "1"); else u.searchParams.delete("join");
  history.replaceState(null, "", u);
  $("said").textContent = "now: " + $("big").firstElementChild.getAttribute("aria-label").replace("him: ", "") + ". " + p.total + " stitches.";
}

document.documentElement.classList.add("js");
document.querySelectorAll("[data-step]").forEach((b) => b.addEventListener("click", () => change(step(staff, who, b.dataset.part, +b.dataset.step))));
$("surprise").addEventListener("click", () => change(Object.fromEntries(PARTS.map(([part, list]) => [part, staff.images[list][Math.floor(Math.random() * staff.images[list].length)][0]]))));
$("join").addEventListener("change", () => change(who));
for (const id of ["kst", "krw"]) $(id).addEventListener("input", draw);
$("print").addEventListener("click", () => window.print());
draw();

/* for filming: the first n stitches, as thread */
window.stitch = {
  at(n) { sewn = Math.max(0, Math.min(p.total, Math.floor(n) || 0)); film($("cloth"), p, sewn); $("cloth").hidden = false; $("big").hidden = true; return sewn; },
  get total() { return p.total; }
};
if (filming) { document.documentElement.classList.add("film"); window.stitch.at(q.has("n") ? +q.get("n") : p.total); }
