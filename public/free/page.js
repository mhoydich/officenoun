import { scene } from "./scene.js";
import { LINES, inside } from "./box.js";
import { icon } from "./icons.js";
const $ = (id) => document.getElementById(id), c = $("curb").getContext("2d");
let n = 0; const paint = () => scene(c, { line: LINES[n] });
/* put out what belongs in it today */
const pack = () => { const now = new Set(inside()); for (const li of document.querySelectorAll("li[data-id]")) li.hidden = !now.has(li.dataset.id); for (const s of document.querySelectorAll("section")) s.hidden = !s.querySelector("li:not([hidden])"); };
for (const li of document.querySelectorAll("li[data-id]")) icon(li.querySelector("canvas").getContext("2d"), li.dataset.id);
$("couch").addEventListener("click", () => { n = (n + 1) % LINES.length; paint(); $("said").textContent = `The couch says: ${LINES[n]}`; });
const share = { title: "It’s all free", url: "https://officenoun.xyz/free/" }; if (navigator.share) { $("send").hidden = false; $("send").addEventListener("click", () => navigator.share(share).catch(() => {})); }
pack(); setInterval(pack, 30000);
await Promise.allSettled([document.fonts.load("700 60px Jost")]); paint(); $("couch").hidden = false; document.documentElement.dataset.ready = "1";
