/* somebody holds a thing up, and you decide who to believe */
import { grid } from "/returns/art.js";
import { N, SITE, THINGS, WHO, score, tell, verdict } from "./rules.js";
import * as s from "./sound.js";
const $ = (id) => document.getElementById(id), calm = matchMedia("(prefers-reduced-motion: reduce)").matches, INK = "#13204d", PAPER = "#fffaf0", nap = (ms) => new Promise((ok) => setTimeout(ok, ms));
const PEOPLE = { owl: { body: "slimegreen", head: "owl", glasses: "square yellow saturated" }, pencil: { body: "blue sky", head: "pencil tip", glasses: "square red" }, couch: { body: "blue sky", head: "couch", glasses: "square red" } };
const person = (c, who, x, y, S) => grid(PEOPLE[who]).forEach((r, j) => r.forEach((q, i) => { if (q) { c.fillStyle = q; c.fillRect(x + i * S, y + j * S, S, S); } }));
let at = 0, picks = [], run = 0; const pics = new Map();
const load = (id) => { if (!pics.has(id)) { const i = new Image(); i.src = `art/${id}.webp`; pics.set(id, i); } return pics.get(id).decode().catch(() => {}); };
const buttons = new Map(WHO.map((w) => { const b = document.createElement("button"), c = document.createElement("canvas"), t = document.createElement("span"); b.type = "button"; c.width = c.height = 128; c.setAttribute("aria-hidden", "true"); b.append(c, t); b.onclick = () => pick(w); $("say").append(b); return [w, { b, t, c }]; }));
function show() {
  const t = THINGS[at]; run++; document.body.style.backgroundColor = t.color; $("n").textContent = `${at + 1} of ${N}`; $("label").hidden = true; $("thing").classList.remove("told"); $("next").hidden = true; $("by").textContent = ""; const i = $("pic"); i.src = `art/${t.id}.webp`; i.alt = `A painting of a strange old thing. It’s number ${at + 1}.`; if (!calm) { i.classList.remove("in"); void i.offsetWidth; i.classList.add("in"); }
  for (const w of WHO) { const { b, t: line } = buttons.get(w); b.className = ""; b.disabled = false; line.textContent = t.lines[w]; b.setAttribute("aria-label", `The ${w} says: ${t.lines[w]}`); } if (THINGS[at + 1]) load(THINGS[at + 1].id);
}
async function pick(w) {
  const t = THINGS[at], me = run, ok = w === t.right; if (picks[at]) return; picks[at] = w; for (const k of WHO) { const { b } = buttons.get(k); b.disabled = true; b.classList.add(k === t.right ? "right" : k === w ? "wrong" : "quiet"); }
  $("name").textContent = `${t.name}. `; $("what").textContent = t.what; $("label").hidden = false; $("thing").classList.add("told"); $("by").textContent = `Painted by ${t.artist}, ${t.year}.`; $("next").textContent = at < N - 1 ? "Next one" : "How did I do?"; $("next").hidden = false; $("next").focus({ preventScroll: true }); ok ? s.yes() : s.no(); navigator.vibrate?.(ok ? 18 : [10, 60, 10]);
  /* and then the couch has a think about it */ await nap(calm ? 0 : 900); if (me !== run) return; const c = buttons.get("couch"); c.t.textContent = t.after; c.b.classList.add("speaks"); c.b.setAttribute("aria-label", `The couch says: ${t.after}`); s.couch(at);
}
$("next").onclick = () => { if (at < N - 1) { at++; show(); buttons.get("owl").b.focus({ preventScroll: true }); if (scrollY > 40) scrollTo(0, 0); } else done(); };
/* everything that came past, green if you got it, pink if you didn't, and one square for the couch */
function sheet(c, n) {
  const W = 1080, H = 1350; c.fillStyle = "#ffeecb"; c.fillRect(0, 0, W, H); c.fillStyle = INK; c.textAlign = "left"; c.textBaseline = "alphabetic"; c.font = "700 150px Jost"; c.fillText(`${n} of ${N}`, 44, 168); c.font = "700 46px Jost"; c.textAlign = "right"; c.fillText("what’s this for?", 1036, 166);
  const w = 320, h = 256, g = 16, x0 = 44, y0 = 212; for (let i = 0; i < 12; i++) {
    const x = x0 + (i % 3) * (w + g), y = y0 + Math.floor(i / 3) * (h + g), t = THINGS[i]; c.fillStyle = t ? (picks[i] === t.right ? "#79d3bd" : "#ff9fb0") : "#ffb81f"; c.fillRect(x, y, w, h);
    if (!t) { person(c, "couch", x + 14, y + 32, 7); c.fillStyle = INK; c.font = "700 64px Jost"; c.textAlign = "center"; c.fillText("1", x + 272, y + 122); c.font = "700 30px Jost"; c.fillText(`of ${N}`, x + 272, y + 162); continue; }
    const p = pics.get(t.id); if (!p?.naturalWidth) continue; const k = Math.min((w - 44) / p.naturalWidth, (h - 40) / p.naturalHeight), a = p.naturalWidth * k, b = p.naturalHeight * k; c.save(); c.shadowColor = "rgba(19,32,77,.38)"; c.shadowBlur = 10; c.shadowOffsetX = 3; c.shadowOffsetY = 6; c.drawImage(p, x + (w - a) / 2, y + (h - b) / 2, a, b); c.restore();
  }
  c.fillStyle = INK; c.font = "500 28px Jost"; c.textAlign = "left"; c.fillText("officenoun.xyz/whats-this-for", 44, 1326);
}
async function done() {
  const n = score(picks), last = picks[N - 1] === "couch"; run++; $("game").hidden = true; $("end").hidden = false; $("h").textContent = verdict(n, last); $("h").classList.add("long"); $("n").textContent = ""; document.body.style.backgroundColor = "#ffeecb"; $("by").textContent = ""; $("verdict").textContent = `${n} of ${N}. ${verdict(n, last)}`; await Promise.all(THINGS.map((t) => load(t.id))); sheet($("sheet").getContext("2d"), n); $("sheet").setAttribute("aria-label", `${n} of ${N}. All eleven things in squares. ${THINGS.filter((t, i) => picks[i] === t.right).map((t) => t.name.toLowerCase()).join(", ") || "None of them"} in green.`); scrollTo(0, 0); $("send").focus({ preventScroll: true }); s.end(n);
}
const file = async () => new File([await new Promise((ok) => $("sheet").toBlob(ok, "image/png"))], "whats-this-for.png", { type: "image/png" }), phone = () => navigator.share && !matchMedia("(pointer: fine)").matches;
/* a phone asks who. a laptop copies it */
$("send").onclick = async () => {
  const text = tell(score(picks)); if (phone()) { try { const o = { files: [await file()], text: `${text} ${SITE}` }; await navigator.share(navigator.canShare?.(o) ? o : { text, url: SITE }); return; } catch (e) { if (e.name === "AbortError") return; } }
  try { await navigator.clipboard.writeText(`${text} ${SITE}`); $("told").textContent = "Copied. Paste it wherever they’ll see it."; } catch { $("linkbox").hidden = false; $("url").value = SITE; $("url").focus(); $("url").select(); }
};
$("save").onclick = async () => { const f = await file(); if (phone() && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === "AbortError") return; } } const a = document.createElement("a"), u = URL.createObjectURL(f); a.href = u; a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 4000); $("told").textContent = "Saved."; };
$("again").onclick = () => { at = 0; picks = []; $("end").hidden = true; $("game").hidden = false; $("told").textContent = ""; $("linkbox").hidden = true; $("h").textContent = "What’s this for?"; $("h").classList.remove("long"); show(); scrollTo(0, 0); buttons.get("owl").b.focus({ preventScroll: true }); };
$("sound").onclick = () => { s.sound(!s.on); $("sound").textContent = s.on ? "Turn the sound off" : "Turn the sound on"; if (s.on) s.yes(); };
for (const w of WHO) person(buttons.get(w).c.getContext("2d"), w, 0, 0, 4); load(THINGS[0].id); show(); await Promise.all([document.fonts.load("700 60px Jost"), document.fonts.load("500 24px Jost")]).catch(() => {});
