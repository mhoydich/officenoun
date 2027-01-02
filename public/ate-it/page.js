import { H, W, front, load } from "./paper.js";
import { LONG, TONGUES, PLACE, faceOf, fresh, fromHash, nearest, says, tidy, toHash } from "./words.js";
const $ = (id) => document.getElementById(id), view = $("c"), c = view.getContext("2d"), calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
let m = { tongue: "en", name: "", town: "", seed: faceOf("") }, mine = false, spin = -9, raf = 0; const t0 = performance.now(), now = () => (performance.now() - t0) / 1000, ease = (x) => 1 - (1 - x) ** 3;
const day = () => { try { return new Date().toLocaleDateString(m.tongue === "tl" ? "fil" : m.tongue, { weekday: "long", month: "long", day: "numeric" }); } catch { return ""; } };
function draw() { raf = 0; const u = Math.min(1, (now() - spin) / .62), on = !calm && u < 1, k = ease(Math.max(0, u)); front(c, m, { day: day(), ...(on ? { k: .08 + .92 * k, turn: (1 - k) * -14 } : {}) }); if (on) raf = requestAnimationFrame(draw); }
function show(turn) { if (turn) spin = now(); if (!raf) raf = requestAnimationFrame(draw); const s = says(m); view.setAttribute("aria-label", `The front page of a newspaper called ${s.paper}. The headline says: ${s.head} ${s.sub}`); document.title = `${s.head} · Office Noun`; $("told").textContent = ""; $("linkbox").hidden = true; }
let ac = null; function thud() { try { if (!ac) { if (navigator.audioSession) navigator.audioSession.type = "ambient"; ac = new (window.AudioContext || window.webkitAudioContext)(); } if (ac.state === "suspended") ac.resume(); const a = ac.currentTime + (calm ? .02 : .56), o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(150, a); o.frequency.exponentialRampToValueAtTime(52, a + .16); g.gain.setValueAtTime(.34, a); g.gain.exponentialRampToValueAtTime(.0001, a + .26); o.connect(g).connect(ac.destination); o.start(a); o.stop(a + .28); } catch { /* it lands quietly */ } }
$("lang").append(...Object.entries(TONGUES).map(([k, t]) => { const o = document.createElement("option"); o.value = k; o.textContent = t[0]; o.lang = k; return o; }));
$("name").maxLength = $("town").maxLength = LONG;
$("name").addEventListener("input", () => { m.name = tidy($("name").value); if (!mine) m.seed = faceOf(m.name); show(); }); $("town").addEventListener("input", () => { m.town = tidy($("town").value); show(); });
$("form").addEventListener("submit", (e) => { e.preventDefault(); document.activeElement?.blur(); thud(); show(true); view.scrollIntoView({ block: "nearest" }); });
$("lang").addEventListener("change", () => { m.tongue = $("lang").value; words(); thud(); show(true); }); $("face").onclick = () => { mine = true; m.seed = fresh(); thud(); show(true); };
/* the film's in japanese too, so the labels are */
const JA = { lname: "最後の一個を食べた人", ltown: "どちらの英雄？（なくても大丈夫です）", send: "本人に送る", save: "画像を保存", face: "顔を変える", llang: "ことば" }, EN = Object.fromEntries(Object.keys(JA).map((k) => [k, $(k).textContent])); function words() { const d = m.tongue === "ja" ? JA : EN; for (const k of Object.keys(JA)) { $(k).textContent = d[k]; $(k).lang = d === JA ? "ja" : "en"; } $("name").placeholder = d === JA ? "ともや" : "dave"; $("town").placeholder = d === JA ? "津軽" : "tsugaru"; }
$("save").onclick = async () => {
  const k = document.createElement("canvas"); k.width = W; k.height = H; front(k.getContext("2d"), m, { day: day(), foot: "officenoun.xyz/ate-it" }); const b = await new Promise((ok) => k.toBlob(ok, "image/jpeg", .93)), f = new File([b], "ate-it.jpg", { type: "image/jpeg" }); if (navigator.canShare?.({ files: [f] }) && matchMedia("(pointer: coarse)").matches) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === "AbortError") return; } }
  const l = document.createElement("a"); l.href = URL.createObjectURL(b); l.download = f.name; l.click(); setTimeout(() => URL.revokeObjectURL(l.href), 9000); $("told").textContent = m.tongue === "ja" ? "保存しました。" : "It’s saved.";
};
$("send").onclick = async () => {
  const url = PLACE + (m.name || m.tongue !== "en" ? toHash(m) : ""), title = says(m).head; if (navigator.share && matchMedia("(pointer: coarse)").matches) { try { await navigator.share({ title, url }); return; } catch (e) { if (e.name === "AbortError") return; } }
  try { await navigator.clipboard.writeText(url); $("told").textContent = m.tongue === "ja" ? "リンクをコピーしました。" : "The link’s copied."; } catch { $("url").value = url; $("linkbox").hidden = false; $("url").select(); }
};
function arrive() { const g = fromHash(location.hash); mine = !!g; m = g || { tongue: nearest(navigator.languages), name: "", town: "", seed: faceOf("") }; $("name").value = m.name; $("town").value = m.town; $("lang").value = m.tongue; words(); show(true); }
await load(); arrive(); addEventListener("hashchange", arrive);
