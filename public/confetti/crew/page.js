/* the rack of time cards, and whoever's just come in */
import { CREW } from "./crew.js";
import { draw } from "./scenes.js";
import { grid } from "../../returns/art.js";
const $ = (id) => document.getElementById(id), ZERO = Date.UTC(2026, 11, 31, 8), still = matchMedia("(prefers-reduced-motion:reduce)").matches;
/* eleven's in the morning. everything else is after lunch */
export const when = (m) => { const [h, q] = m.at.split(":").map(Number); return ZERO + ((h === 11 ? h : h + 12) * 60 + q) * 60000; };
export const isin = (now) => CREW.filter((m) => when(m) <= now).length;
const clock = (m) => `${m.at} ${m.at.startsWith("11") ? "am" : "pm"}`; let at = 0, seen = -1; const big = $("big").getContext("2d"), rows = [];
function pick(i, push = true) { at = (i + CREW.length) % CREW.length; const m = CREW[at]; $("big").setAttribute("aria-label", `${m.h.join(" ")} A Noun with ${m.head} for a head says: ${m.s}`); rows.forEach((b, q) => b.setAttribute("aria-current", q === at)); if (push) history.replaceState(null, "", `#${at + 1}`); draw(big, at, 1.5); }
function rack(now) { const n = isin(now); if (n === seen) return; seen = n; rows.forEach((b, q) => { b.classList.toggle("late", q >= n); b.querySelector("span").textContent = q < n ? `in at ${clock(CREW[q])}` : `due at ${clock(CREW[q])}`; }); $("now").textContent = n === 0 ? `Nobody’s in yet. The first one’s due at ${clock(CREW[0])} Pacific.` : n < CREW.length ? `${n} of 25 in so far. Next up: ${CREW[n].job}, at ${clock(CREW[n])} Pacific.` : "All 25 are in."; }
addEventListener("load", async () => {
  await Promise.all([document.fonts.load("700 60px Jost"), document.fonts.load("500 60px Jost")]).catch(() => {});
  CREW.forEach((m, i) => { const li = document.createElement("li"), b = document.createElement("button"), c = document.createElement("canvas"), d = document.createElement("div"), n = document.createElement("b"), s = document.createElement("span"); b.type = "button"; c.width = c.height = 32; const x = c.getContext("2d"); grid({ body: m.body, head: m.head, glasses: m.glasses }).forEach((r, j) => r.forEach((col, q) => { if (col) { x.fillStyle = col; x.fillRect(q, j, 1, 1); } })); n.textContent = m.job; d.append(n, s); b.append(c, d); b.addEventListener("click", () => { pick(i); if (innerWidth < 900) $("big").scrollIntoView({ behavior: still ? "auto" : "smooth" }); }); li.append(b); $("rack").append(li); rows.push(b); });
  rack(Date.now()); const h = Number(location.hash.slice(1)); pick(h >= 1 && h <= CREW.length ? h - 1 : Math.max(0, isin(Date.now()) - 1), false);
  $("back").addEventListener("click", () => pick(at - 1)); $("next").addEventListener("click", () => pick(at + 1));
  $("keep").addEventListener("click", () => $("big").toBlob((f) => { const a = document.createElement("a"), u = URL.createObjectURL(f); a.href = u; a.download = `confetti-crew-${at + 1}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 4000); }));
  $("send").addEventListener("click", async () => { const u = `https://officenoun.xyz/confetti/crew/#${at + 1}`; try { if (navigator.share) { await navigator.share({ title: CREW[at].h.join(" "), url: u }); return; } await navigator.clipboard.writeText(u); $("send").textContent = "Copied"; setTimeout(() => { $("send").textContent = "Send it"; }, 1800); } catch { /* they changed their mind */ } });
  let last = 0; const go = (ms) => { if (ms - last > 66 && !document.hidden) { last = ms; draw(big, at, ms / 1000); } requestAnimationFrame(go); }; if (!still) requestAnimationFrame(go); setInterval(() => { const was = seen; rack(Date.now()); if (seen > was && was >= 0) pick(seen - 1, false); }, 5000);
});
