import { H, W, board, load, which } from "./board.js";
import { LONG, OWN, BEST, fresh, fromHash, offer, say, tidy, toHash } from "./plans.js";
const $ = (id) => document.getElementById(id), view = $("c"), c = view.getContext("2d"), calm = matchMedia("(prefers-reduced-motion: reduce)").matches, OWNS = ["own0", "own1", "own2"];
let m = { name: "", seeds: null, own: ["", "", ""] }, hops = [-9, -9, -9], raf = 0, hold = false; const t0 = performance.now(), now = () => (performance.now() - t0) / 1000;
function draw() { raf = 0; const t = now(), h = hops.map((a) => { const q = (t - a) / .3; return !calm && q > 0 && q < 1 ? Math.sin(Math.PI * q) * 22 : 0; }); board(c, offer(m), h); if (hops.some((a) => t - a < .32)) raf = requestAnimationFrame(draw); }
function show(who = []) { who.forEach((i) => { hops[i] = now() + i * .05; }); if (!raf) raf = requestAnimationFrame(draw); const s = say(offer(m)); view.setAttribute("aria-label", s); document.title = `Choose your ${m.name || "Dave"} · Office Noun`; if (!hold) { $("told").textContent = ""; $("linkbox").hidden = true; } }
let ac = null; function pop(i = 0) { try { if (!ac) { if (navigator.audioSession) navigator.audioSession.type = "ambient"; ac = new (window.AudioContext || window.webkitAudioContext)(); } if (ac.state === "suspended") ac.resume(); const a = ac.currentTime + .01, o = ac.createOscillator(), g = ac.createGain(); o.type = "triangle"; o.frequency.setValueAtTime(330 * 1.25 ** i, a); o.frequency.exponentialRampToValueAtTime(640 * 1.25 ** i, a + .08); g.gain.setValueAtTime(.16, a); g.gain.exponentialRampToValueAtTime(.0001, a + .14); o.connect(g).connect(ac.destination); o.start(a); o.stop(a + .16); } catch { /* it's quiet, that's all */ } }
/* the daves stay the daves until somebody changes something */
const seeds = () => m.seeds || [fresh(), fresh(), fresh(), fresh()];
$("again").onclick = () => { const s = seeds(); m = { ...m, seeds: [fresh(), fresh(), fresh(), s[3]] }; pop(1); show([0, 1, 2]); $("so").textContent = say(offer(m)); };
$("else").onclick = () => { const s = seeds(); m = { ...m, seeds: [s[0], s[1], s[2], fresh()] }; pop(2); show([0, 1, 2]); };
view.onclick = (e) => { const b = view.getBoundingClientRect(), i = which((e.clientY - b.top) / b.height * H); if (i < 0) return; const s = [...seeds()]; s[i] = fresh(); m = { ...m, seeds: s }; pop(i); show([i]); $("so").textContent = say(offer(m)); };
$("name").maxLength = LONG; $("name").addEventListener("input", () => { const name = tidy($("name").value), new1 = name && name.toLocaleLowerCase("en") !== BEST && !m.seeds; m = { ...m, name, seeds: new1 ? seeds() : m.seeds }; show(new1 ? [0, 1, 2] : []); }); $("form").addEventListener("submit", (e) => { e.preventDefault(); document.activeElement?.blur(); });
OWNS.forEach((id, i) => { $(id).maxLength = OWN; $(id).addEventListener("input", () => { m.own[i] = tidy($(id).value, OWN); show(); }); $(id).addEventListener("keydown", (e) => { if (e.key === "Enter") $(id).blur(); }); });
const file = () => `choose-your-${(m.name || BEST).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "friend"}.jpg`;
$("save").onclick = async () => {
  const k = document.createElement("canvas"); k.width = W; k.height = H; const q = k.getContext("2d"); board(q, offer(m)); q.font = "500 25px Jost"; q.fillStyle = "#13204d"; q.textAlign = "right"; q.textBaseline = "alphabetic"; q.fillText("officenoun.xyz/choose-your-dave", W - 18, H - 9);
  const b = await new Promise((ok) => k.toBlob(ok, "image/jpeg", .93)), f = new File([b], file(), { type: "image/jpeg" }); if (navigator.canShare?.({ files: [f] }) && matchMedia("(pointer: coarse)").matches) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === "AbortError") return; } }
  const l = document.createElement("a"); l.href = URL.createObjectURL(b); l.download = f.name; l.click(); setTimeout(() => URL.revokeObjectURL(l.href), 9000); $("told").textContent = "It’s saved.";
};
$("send").onclick = async () => {
  const url = "https://officenoun.xyz/choose-your-dave/" + (m.name || m.seeds || m.own.some(Boolean) ? toHash(m) : ""); if (navigator.share && matchMedia("(pointer: coarse)").matches) { try { await navigator.share({ title: `Choose your ${m.name || "Dave"}`, url }); return; } catch (e) { if (e.name === "AbortError") return; } }
  try { await navigator.clipboard.writeText(url); $("told").textContent = "The link’s copied."; } catch { $("url").value = url; $("linkbox").hidden = false; $("url").select(); }
};
function arrive() { const g = fromHash(location.hash); m = g ? { name: g.name.toLocaleLowerCase("en") === BEST ? "" : g.name, seeds: g.seeds, own: g.own } : { name: "", seeds: null, own: ["", "", ""] }; $("name").value = m.name; OWNS.forEach((id, i) => { $(id).value = m.own[i]; }); $("head").textContent = `Choose your ${m.name || "Dave"}`; show(g ? [0, 1, 2] : []); }
await load(); arrive(); addEventListener("hashchange", arrive);
