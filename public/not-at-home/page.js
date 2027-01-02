import { W, H, STREET, PEOPLE, DOING, ready, house, plate, bubble, who } from "./house.js";
import { LONG, UNTIL, ANSWERS, tidy, keys, comes, looks, until, sign, toHash, fromHash } from "./calls.js";
const $ = (id) => document.getElementById(id), view = $("view"), c = view.getContext("2d"), calm = matchMedia("(prefers-reduced-motion: reduce)").matches, ALL = Object.keys(PEOPLE);
const up = (s) => s.replace(/^\p{Ll}/u, (q) => q.toUpperCase()), cl = (x) => Math.max(0, Math.min(1, x));
let me = { name: "", until: "monday", doing: "toast", who: "owl", list: [] }, visit = false, caller = "egg";
/* what's going on at the door. every step has a time it started, and nothing's drawn twice if nobody's moving */
const t0 = performance.now(), now = () => (performance.now() - t0) / 1000; let raf = 0, timers = [], D = { open: 0, at: -9, was: 0 }, B = null, hops = {}, sash = 0, sashAt = -9, inside = false, n = 0, busy = 0;
const nod = (k) => { const q = (now() - (hops[k] ?? -9)) / .24; return q > 0 && q < 1 ? Math.round(Math.sin(Math.PI * q) * 2) : 0; };
function draw() {
  const t = now(), name = me.name || (visit ? "" : "you"), o = D.was + (D.open - D.was) * (calm ? 1 : cl((t - D.at) / .2));
  house(c, { who: me.who, doing: me.doing, name, plate: name, t: calm ? 0 : t, open: o, sash: sash ? (calm ? 1 : cl((t - sashAt) / .16)) : 0, guest: inside ? PEOPLE[caller] : null, dusk: inside ? 1 : 0, hop: nod("her") * 9, bow: nod("him") * 11 });
  if (!inside) who(c, PEOPLE[caller], 330, STREET, { S: 11, hop: nod("you") * 11 });
  if (!B) plate(c, me.name ? sign(me.name, me.until) : ["you’re not at home.", until(me.until)], 44, { z: 84 });
  else { const k = calm ? 1 : cl((t - B.at) / .13) || .01; if (B.by === "him") bubble(c, B.lines, 832, 830, k, { z: B.z || 72, mid: 800 }); if (B.by === "her") bubble(c, B.lines, 222, 470, k, { z: B.z || 100, mid: 420 }); if (B.by === "you") bubble(c, B.lines, 330, 956, k, { z: B.z || 72, mid: 300 }); }
}
function tick() { draw(); raf = (now() < busy || me.doing === "asleep") && !document.hidden ? requestAnimationFrame(tick) : 0; }
function go(s = .5) { busy = Math.max(busy, now() + s); if (calm) draw(); else if (!raf) raf = requestAnimationFrame(tick); }
const later = (s, f) => timers.push(setTimeout(f, s * 1000)), clear = () => { timers.forEach(clearTimeout); timers = []; };
/* he's got a knocker, and the door's a heavy one */
let ac = null; function wake() { try { if (!ac) { if (navigator.audioSession) navigator.audioSession.type = "playback"; ac = new (window.AudioContext || window.webkitAudioContext)(); } if (ac.state === "suspended") ac.resume(); } catch { ac = null; } }
function tap(f, g, d = .12, wait = 0, type = "sine") { if (!ac) return; try { const at = ac.currentTime + .01 + wait, o = ac.createOscillator(), e = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f * 1.7, at); o.frequency.exponentialRampToValueAtTime(f, at + .03); e.gain.setValueAtTime(0, at); e.gain.linearRampToValueAtTime(g, at + .003); e.gain.exponentialRampToValueAtTime(.0001, at + d); o.connect(e).connect(ac.destination); o.start(at); o.stop(at + d + .05); } catch { /* it's quiet, that's all */ } }
const tune = (ns, g = .1, d = .3, gap = .16) => ns.forEach((m, i) => tap(440 * 2 ** ((m - 69) / 12), g, d, i * gap, "triangle"));
function open(v) { if (D.open === v) return; D = { open: v, at: now(), was: D.open }; if (!v) tap(70, .5, .22); go(.4); }
const fit = (s) => { const w = s.split(" "); if (s.length < 15 || w.length < 2) return [s]; let b = [s], low = 99; for (let i = 1; i < w.length; i++) { const a = [w.slice(0, i).join(" "), w.slice(i).join(" ")], m = Math.max(...a.map((q) => q.length)); if (m < low) { low = m; b = a; } } return b; };
function say(by, s, z) { B = { by, lines: Array.isArray(s) ? s : fit(s), at: now(), z }; hops[by] = now(); go(.5); }
function rest() { open(0); B = null; go(.3); }
function him(s, then) { say("him", s); tune([43, 43, 38].map((q) => q + 12), .13, .2, .17); $("so").textContent = `He says: ${s}`; later(then, rest); }
function start() { wake(); if (inside) { inside = false; sash = 0; B = null; } clear(); hops.you = now(); const was = D.open; if (!was) { [0, .2, .4].forEach((q) => tap(150, .55, .1, q)); go(.3); later(.72, () => open(1)); } return was ? .05 : 1; }
function knock() { const w = start(), s = ANSWERS[n++ % ANSWERS.length]; later(w, () => him(s, 2.7)); }
function tell(name) {
  caller = looks(name, ALL, me.who); const w = start(); later(w, () => { say("you", `it’s ${name}.`); tune([67, 71, 74], .09); });
  later(w + 1.5, () => { if (!comes(name, me.list)) { him(key_(name), 2.8); return; } say("him", "not at", 72); tune([55, 55], .13, .2, .17);
    later(.6, () => { sash = 1; sashAt = now(); tap(90, .4, .2); say("her", ["do come in!"], 100); tune([79, 84, 88], .1); }); later(1.95, () => { say("her", ["i am at home", "to YOU!"], 106); tune([79, 79, 81, 83, 86, 91], .1, .5); $("so").textContent = `${up(me.name)} says: Do come in! I am at home to you!`; }); later(4.3, () => { inside = true; sash = 0; B = null; open(0); $("so").textContent = "You’re in. You don’t have to talk."; go(.5); }); });
}
const key_ = (name) => [`not at home.`, `i’ll say ${name} called.`][tell.n = ((tell.n ?? 1) + 1) % 2];
const hit = (e) => { const b = view.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * W, y = (e.clientY - b.top) / b.height * H; return x > 620 && y > 280 && y < 1260; };
view.addEventListener("pointerup", (e) => { if (hit(e)) knock(); }); $("knock").onclick = knock;
$("call").addEventListener("submit", (e) => { e.preventDefault(); const s = tidy($("me").value); if (!s) { $("so").textContent = "He’d like a name."; $("me").focus(); return; } document.activeElement?.blur(); tell(s); });
/* your own door */
function chips(id, all, on) { all.forEach(([k, w], i) => { const l = document.createElement("label"), q = document.createElement("input"), s = document.createElement("span"); q.type = "radio"; q.name = id; q.value = k; q.checked = k === on; s.textContent = w; l.append(q, s); $(id).append(l); q.addEventListener("change", () => { me[id] = k; changed(); }); }); }
const REALLY = { toast: "Having toast", reading: "Reading", asleep: "Asleep", jigsaw: "A jigsaw", nothing: "Nothing at all" };
function describe() { view.setAttribute("aria-label", `A brick house with a green door. ${up(me.name || "somebody")} is in the window: ${REALLY[me.doing].toLowerCase()}. The sign says: ${(me.name ? sign(me.name, me.until) : ["you’re not at home.", until(me.until)]).join(" ")}`); }
function changed() { me.name = tidy($("name").value); me.list = keys($("list").value); clear(); B = null; inside = false; sash = 0; D = { open: 0, at: -9, was: 0 }; $("told").textContent = ""; $("linkbox").hidden = true; describe(); go(.1); }
$("form").addEventListener("submit", (e) => { e.preventDefault(); document.activeElement?.blur(); }); for (const i of ["name", "list"]) $(i).addEventListener("input", changed);
$("other").onclick = () => { me.who = ALL[(ALL.indexOf(me.who) + 1) % ALL.length]; if (caller === me.who) caller = ALL[(ALL.indexOf(me.who) + 3) % ALL.length]; changed(); };
const tellme = (s) => { $("told").textContent = s; }, blank = () => { if (me.name) return false; tellme("Whose door is it? Put a name in first."); $("name").focus(); return true; };
function picture() { const k = document.createElement("canvas"); k.width = W; k.height = H; const q = k.getContext("2d"); house(q, { who: me.who, doing: me.doing, name: me.name, plate: me.name, t: 1.3 }); plate(q, sign(me.name, me.until), 44, { z: 84 }); q.fillStyle = "#13204d"; q.fillRect(40, 1012, 552, 112); q.fillStyle = "#fffaf0"; q.fillRect(48, 1020, 536, 96); q.fillStyle = "#13204d"; q.textAlign = "center"; q.font = "700 40px Jost"; q.fillText("officenoun.xyz/not-at-home", 316, 1081); return new Promise((ok) => k.toBlob(ok, "image/jpeg", .93)); }
$("save").onclick = async () => { if (blank()) return; const b = await picture(), f = new File([b], "not-at-home.jpg", { type: "image/jpeg" }); if (navigator.canShare?.({ files: [f] }) && matchMedia("(pointer: coarse)").matches) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === "AbortError") return; } } const l = document.createElement("a"); l.href = URL.createObjectURL(b); l.download = "not-at-home.jpg"; l.click(); setTimeout(() => URL.revokeObjectURL(l.href), 9000); tellme("It’s saved. Go and sit down."); };
$("send").onclick = async () => { if (blank()) return; const u = "https://officenoun.xyz/not-at-home/" + toHash(me); if (navigator.share && matchMedia("(pointer: coarse)").matches) { try { await navigator.share({ title: `${up(me.name)} is not at home`, url: u }); return; } catch (e) { if (e.name === "AbortError") return; } } try { await navigator.clipboard.writeText(u); tellme("The link’s copied. Let them knock."); } catch { $("url").value = u; $("linkbox").hidden = false; $("url").select(); } };
/* somebody else's */
function arrive() { const d = fromHash(location.hash, ALL, DOING); visit = !!d; if (d) { me = d; caller = looks("", ALL, me.who); } $("yours").hidden = visit; $("theirs").hidden = !visit; $("call").hidden = !visit; $("head").textContent = visit ? `${up(me.name)} is not at home.` : "You’re not at home."; if (visit) { $("sign").textContent = `${up(until(me.until))}`; document.title = `${up(me.name)} is not at home · Office Noun`; } describe(); clear(); B = null; inside = false; sash = 0; D = { open: 0, at: -9, was: 0 }; go(.1); }
$("mine").addEventListener("click", (e) => { e.preventDefault(); history.pushState(null, "", location.pathname); me = { name: "", until: "monday", doing: "toast", who: "owl", list: [] }; arrive(); scrollTo(0, 0); });
const p = new Intl.DateTimeFormat("en-US", { month: "numeric", day: "numeric" }).format(Date.now()); if (p === "1/2") $("day").textContent = "It’s World Introvert Day today.";
chips("doing", DOING.map((k) => [k, REALLY[k]]), me.doing); chips("until", UNTIL.map(([k, w]) => [k, up(w.replace(/\.$/, ""))]), me.until); for (const i of ["name", "me"]) $(i).maxLength = LONG;
await ready(); arrive(); addEventListener("hashchange", arrive); document.addEventListener("visibilitychange", () => { if (!document.hidden) go(.1); });
