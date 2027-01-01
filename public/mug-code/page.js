/* it does what it looks like */
import { runs, tell } from "./shape.js";
const $ = (id) => document.getElementById(id), src = await (await import("./source.js")).source(), code = $("code"), steam = $("steam");
code.replaceChildren(...tell(src).flatMap((line, i) => [...(i ? ["\n"] : []), ...runs(line).map(([t, k]) => { const s = document.createElement("span"); s.className = k; s.textContent = t; return s; })]));
let worker = null, prints = 0; const BLANK = "\n".repeat(5), say = (t) => { $("now").textContent = t; };
function stop() { if (worker) worker.terminate(); worker = null; $("run").textContent = "Run it"; $("run").classList.remove("on"); }
function start() { prints = 0; try { worker = new Worker("run.js"); } catch { say("Your browser won’t let it run on its own, sorry."); return; } $("run").textContent = "Stop"; $("run").classList.add("on"); worker.onerror = () => { stop(); say("It didn’t start. That’s on us."); }; worker.onmessage = (e) => { steam.textContent = e.data.split("\n").slice(0, 6).join("\n"); if (!prints++) say(e.data.endsWith(src) ? "That’s it printing itself, over and over. Every letter’s the same." : "It printed something else. That’s odd."); }; }
$("run").onclick = () => { if (worker) { stop(); steam.textContent = BLANK; say("It’s gone cold."); } else start(); };
$("copy").onclick = async () => { try { await navigator.clipboard.writeText(src); $("copy").textContent = "Copied"; setTimeout(() => { $("copy").textContent = "Copy the code"; }, 1800); } catch { const r = document.createRange(); r.selectNodeContents(code); const s = getSelection(); s.removeAllRanges(); s.addRange(r); say("It’s selected. Copy it from there."); } };
window.mug = { get prints() { return prints; }, get on() { return !!worker; }, src };
