import { N, icon } from "./icons.js";
import { CRAIG } from "./things.js";
const all = [...document.querySelectorAll("canvas[data-thing]")], craig = document.getElementById("craig"), said = document.getElementById("said");
let up = false, n = 0, nap = 0;
const paint = () => all.forEach((k) => { const c = k.getContext("2d"); c.clearRect(0, 0, k.width, k.height); icon(c, k.dataset.thing, k.width / N, { up: up && k.dataset.thing === "craig" }); });
craig.addEventListener("click", () => { up = true; said.textContent = `“${CRAIG.says[n++ % CRAIG.says.length]}”`; paint(); clearTimeout(nap); nap = setTimeout(() => { up = false; said.textContent = "He’s gone back to sleep."; paint(); }, 4200); });
document.fonts.load("700 40px Jost").finally(paint);
