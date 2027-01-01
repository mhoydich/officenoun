import { GH, GW, S, draw, forget } from "./scene.js";
import { FIRST, LAST, OTHERS, TWICE, ask, coming, num, today } from "./days.js";
import { turn, wake } from "./sound.js";
const $ = (id) => document.getElementById(id), still = matchMedia("(prefers-reduced-motion: reduce)").matches, view = $("view"), c = view.getContext("2d"), TAKES = 460;
view.width = GW * S; view.height = GH * S;
const held = () => { const m = /^#(\d\d?)-(\d\d?)$/.exec(location.hash), n = m ? num(2027, +m[1], +m[2]) : 0; return n > FIRST && n < LAST ? n : 0; };
let now = today(), at = Math.max(FIRST, Math.min(LAST + 1, held() || now)), up = ask(at), was = up, t0 = 0, twice = false, fool = 0;
const words = (a) => a.word.replace("\n", " ");
function look() { const k = t0 ? Math.min(1, (performance.now() - t0) / TAKES) : 1; draw(c, { a: was, b: up, k }); if (k < 1) requestAnimationFrame(look); else t0 = 0; }
function show(a, quiet) {
  was = up; up = a; if (!still) t0 = performance.now(); if (!quiet) turn(a.tone, still ? 0 : TAKES / 1000 * .9); $("day").textContent = `${at === now ? "Today" : a.full}: ${words(a)}${/[!?.]$/.test(a.word) ? "" : "."}`; $("say").textContent = a.say; $("next").textContent = a.twice ? "" : coming(a); view.setAttribute("aria-label", `A sign over the front desk. It says: ${a.strip}, ${words(a)}`);
  $("before").disabled = at <= FIRST; $("after").disabled = at >= LAST; $("today").hidden = at === now; $("twice").textContent = twice ? "It’s somebody else" : "I’ve already said it to them"; $("twice").setAttribute("aria-pressed", String(twice)); look();
  clearTimeout(fool); if (a.then) fool = setTimeout(() => { const b = { ...a, word: a.then, tone: "n", then: null }; show(b); }, 1500);
}
const go = (n) => { const to = Math.max(FIRST, Math.min(LAST, n)); if (to === at && !twice) return; at = to; twice = false; show(ask(at)); };
$("after").addEventListener("click", () => { wake(); go(at + 1); }); $("before").addEventListener("click", () => { wake(); go(at - 1); }); $("today").addEventListener("click", () => { wake(); at = -1; go(now); });
$("twice").addEventListener("click", () => { wake(); twice = !twice; const a = ask(at); show(twice ? { ...a, ...TWICE, twice: true, then: null } : a); });
/* turn it with your thumb. a tap's the next day */
let from = null; view.addEventListener("pointerdown", (e) => { from = [e.clientX, e.clientY]; }); view.addEventListener("pointercancel", () => { from = null; });
view.addEventListener("pointerup", (e) => { if (!from) return; const dx = e.clientX - from[0], dy = e.clientY - from[1]; from = null; if (Math.abs(dy) > 40 && Math.abs(dy) > Math.abs(dx)) return; wake(); go(dx > 24 ? at - 1 : at + 1); });
addEventListener("keydown", (e) => { if (e.altKey || e.ctrlKey || e.metaKey) return; if (e.key === "ArrowRight") { wake(); go(at + 1); } else if (e.key === "ArrowLeft") { wake(); go(at - 1); } });
for (const o of OTHERS) { const li = document.createElement("li"), b = document.createElement("button"), d = document.createElement("b"), n = document.createElement("span"), w = document.createElement("span"), a = ask(o.n); b.type = "button"; d.textContent = a.strip.slice(4); n.textContent = o.name; n.className = "name"; w.textContent = o.who; w.className = "who"; b.append(d, n, w); b.addEventListener("click", () => { wake(); go(o.n); view.scrollIntoView({ block: "start", behavior: still ? "auto" : "smooth" }); }); li.append(b); $("others").append(li); }
addEventListener("hashchange", () => { const n = held(); if (n) go(n); });
/* it's midnight somewhere, and sometimes it's here */ setInterval(() => { const n = today(); if (n === now) return; const on = at === now; now = n; if (on) { at = -1; go(Math.max(FIRST, Math.min(LAST, n))); } else $("today").hidden = at === now; }, 20000);
show(up, true); t0 = 0; look(); document.fonts.load("700 40px Jost").then(() => { forget(); look(); });
