import { SEEDS, hashOf, isEve, minutes, nightOf, read } from "./minutes.js";
import { noun, paint } from "./sheet.js";
const $ = (id) => document.getElementById(id), made = nightOf(new Date()), eve = isEve(made), day = made.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
let at = read(location.hash), theirs = !!at; at ??= { mode: "out", seed: Math.floor(Math.random() * SEEDS), eve };
const line = (tag, text, cls) => { const e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; return e; };
/* somebody else's new year's eve is still new year's eve on the 3rd of january */
const night = () => at.eve && !eve ? "New Year’s Eve" : day;
function show() {
  const m = minutes(at.mode, at.seed, at.eve); $("night").textContent = `${night()}, until ${at.mode === "in" ? "bedtime" : "late"}`; for (const k of ["there", "sorry", "other", "next"]) $(k).textContent = m[k];
  $("items").replaceChildren(...m.items.map((i) => { const li = document.createElement("li"); li.append(line("span", i.what)); if (i.who) li.append(line("b", `Action: ${i.who}`)); return li; }));
  for (const k of ["out", "in"]) $(k).setAttribute("aria-pressed", String(at.mode === k)); $("said").textContent = ""; $("why").textContent = theirs ? "Somebody’s sent you these. It’s in the minutes, so it must have happened." : "Somebody had to take them. The pencil was there the whole time."; $("again").textContent = theirs ? "Show me mine" : "That can’t be right";
}
const turn = (o) => { at = { mode: at.mode, seed: Math.floor(Math.random() * SEEDS), eve, ...o }; theirs = false; history.replaceState(null, "", location.pathname); show(); };
$("out").addEventListener("click", () => turn({ mode: "out" })); $("in").addEventListener("click", () => turn({ mode: "in" })); $("again").addEventListener("click", () => { turn(); $("sheet").scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); });
async function picture() { await document.fonts.load("700 40px Jost"); const v = document.createElement("canvas"); v.width = 1080; v.height = 1350; paint(v.getContext("2d"), { mins: minutes(at.mode, at.seed, at.eve), night: night() }); return new Promise((done) => v.toBlob(done, "image/png")); }
$("send").addEventListener("click", async () => {
  const url = `https://officenoun.xyz/last-night/${hashOf(at)}`, text = "the minutes of last night. there are some actions on you.";
  try { if (navigator.share && matchMedia("(pointer: coarse)").matches) { await navigator.share({ text, url }); $("said").textContent = "They’ve gone round."; return; } } catch (x) { if (x.name === "AbortError") return; }
  try { await navigator.clipboard.writeText(`${text} ${url}`); $("said").textContent = "Copied. Paste them in the group chat."; } catch { $("said").textContent = url; }
});
$("save").addEventListener("click", async () => { const b = await picture(), a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = "the-minutes-of-last-night.png"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); $("said").textContent = "It’s in your downloads."; });
addEventListener("hashchange", () => { const r = read(location.hash); if (r) { at = r; theirs = true; show(); } });
{ const v = $("pencil"); v.width = v.height = 256; noun(v.getContext("2d"), 0, 0, 8); } show();
