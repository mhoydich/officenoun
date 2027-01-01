/* five of them had a meeting. then somebody stayed behind */
import { PUSHES, THINGS, at, fromLink, known, name, say, story, toLink, what } from "./rules.js";
import { TEAM, card, says, scene } from "./hill.js";
import * as s from "./sound.js";
const $ = (id) => document.getElementById(id), c = $("view").getContext("2d"), d = $("picture").getContext("2d"), calm = matchMedia("(prefers-reduced-motion: reduce)").matches, cl = (k) => Math.min(1, Math.max(0, k)), io = (k) => { k = cl(k); return k * k * (3 - 2 * k); }, now = () => performance.now() / 1000;
const gift = fromLink(location.hash), TALK = [2, 1, 3, 0, 4];
let mode = gift ? "gift" : "meeting", t0 = now(), n = 0, x = at(0), kick = 0, last = 0, dust = [], spoke = -1, raf = 0, before = now();
const arc = (q, h) => q > 0 && q < 1 ? Math.round(Math.sin(Math.PI * q) * h) : 0;
function frame() {
  const T = now(), t = T - t0, dt = Math.min(.05, T - before); before = T; raf = 0; let more = !calm;
  if (mode === "meeting") { const k = calm ? 2 : Math.floor(t / 2.1) % TALK.length, i = TALK[k], q = t % 2.1; if (i !== spoke) { spoke = i; i === 2 ? s.knock() : s.talk(i); } scene(c, { x, t, hops: calm ? {} : { [TEAM[i].id]: arc(q / .28, 4) } }); says(c, TEAM[i].says, TEAM[i].x, { k: calm ? 1 : cl(q / .1) }); }
  else if (mode === "night" || mode === "push") {
    const goal = at(n); kick = Math.max(0, kick - dt * 9); x = calm ? goal : x + (goal + kick - x) * (1 - Math.exp(-dt * 16)); const night = calm ? 1 : io(t / .9), in_ = calm ? 0 : (1 - io((t - .55) / .9)) * 50; if (mode === "night" && (calm || t > 1.45)) { mode = "push"; }
    scene(c, { x, t, night, away: calm ? 1 : cl(t / .75), him: calm || t > .55, walk: in_, hop: in_ > 1 ? Math.round(Math.abs(Math.sin(t * 12)) * 2) : 0, push: cl(kick / 2), broom: true, dust: dust.map(([a, w]) => [a, (T - w) / .45]) }); dust = dust.filter(([, w]) => T - w < .5); if (n >= PUSHES && Math.abs(x - at(PUSHES)) < .4) { mode = "top"; t0 = now(); x = at(PUSHES); s.thud(); tell("That’s it."); $("push").hidden = true; } else if (calm && mode === "push") more = false;
  } else if (mode === "top") {
    const dawn = calm ? 1 : io((t - .9) / .8), back = calm ? 0 : 1 - cl((t - 1.3) / .8); if (t > .95 && spoke !== 9) { spoke = 9; s.birds(); } const great = calm || t > 2.5; if (great && $("tell").hidden) { s.knock(); $("h").textContent = "Great meeting"; tell("They think it was the meeting."); $("tell").hidden = false; $("push").textContent = "Do it again"; $("push").className = ""; $("tell").className = "go"; $("push").hidden = false; $("view").setAttribute("aria-label", "It’s morning. The block’s at the top of the hill with him standing next to it, and the five of them are at the bottom. The gavel says: great meeting."); }
    scene(c, { x, t, night: 1 - dawn, away: back, him: true, flip: t > 1.3, hop: calm ? 0 : arc((t - .3) / .28, 5), broom: true, hops: calm ? {} : { gavel: arc((t - 2.45) / .28, 4) } }); if (great) says(c, "great meeting.", 90, { k: calm ? 1 : cl((t - 2.5) / .1) }); if (calm) more = false;
  } else more = false;
  if (more && !document.hidden) raf = requestAnimationFrame(frame);
}
const go = () => { if (!raf) { before = now(); raf = requestAnimationFrame(frame); } }, tell = (w) => { if ($("say").textContent !== w) $("say").textContent = w; };
function shove() {
  if (mode === "gift" || mode === "top" || mode === "meeting") { begin(mode === "meeting"); return; } if (mode === "night" && !calm && now() - t0 < 1.1) return; if (n >= PUSHES) return;
  n++; kick = 2.6; dust.push([x, now()]); s.shove(n); navigator.vibrate?.(12); tell(say(n)); last = now(); go();
}
function begin(stay) {
  n = 0; x = at(0); kick = 0; dust = []; spoke = -1; t0 = now(); $("tell").hidden = true; $("tell").className = ""; $("push").className = "go"; $("push").hidden = false; history.replaceState(null, "", location.pathname);
  if (stay) { mode = "night"; $("push").textContent = "Push"; $("h").textContent = "They’ve all gone home"; tell("It’s only you, the block and the hill."); s.crickets(); $("view").setAttribute("aria-label", "It’s night. He’s standing behind the block at the bottom of the hill, and his broom’s waiting for him."); }
  else { mode = "meeting"; $("push").textContent = "Stay behind"; $("h").textContent = "We had a meeting about the block"; tell("It’s still at the bottom, and everybody’s about to go home."); $("view").setAttribute("aria-label", "Five people from the office having a meeting in front of a hill. There’s a big stone block at the bottom, and a dashed line at the top where it’s meant to go."); } go();
}
/* tap it, or hold it down */
let down = 0, hold = 0; const stop = () => { clearInterval(hold); hold = 0; }; $("push").onpointerdown = (e) => { if (e.button) return; down = now(); const was = mode; shove(); stop(); if (was === "push" || was === "night") hold = setInterval(() => { if (mode === "push") shove(); else if (mode !== "night") stop(); }, 240); }; for (const k of ["pointerup", "pointercancel", "pointerleave"]) $("push").addEventListener(k, stop); $("push").onclick = () => { if (now() - down > .9 || !down) shove(); }; $("push").oncontextmenu = (e) => e.preventDefault(); addEventListener("blur", stop);
document.addEventListener("visibilitychange", () => { if (!document.hidden) go(); else stop(); });
/* the card */
const tops = (who) => who ? ["we know it", `was you, ${who}.`] : ["we know", "it was you."], draw = (k, who, w) => card(k, { top: tops(who), what: w });
const made = () => [name($("who").value), what($("thing").value)], paint = () => { const [a, b] = made(); draw(d, a, b); $("picture").setAttribute("aria-label", `The top of the hill, first thing in the morning. He’s standing next to ${b ? `a block with ${b} written on it` : "the block"}. It says: ${known(a)}`); $("told").textContent = ""; $("linkbox").hidden = true; };
$("who").oninput = paint; $("thing").oninput = paint; $("things").replaceChildren(...THINGS.map((w) => { const b = document.createElement("button"); b.type = "button"; b.textContent = w; b.onclick = () => { $("thing").value = w; paint(); }; return b; }));
const file = async () => new File([await new Promise((ok) => $("picture").toBlob(ok, "image/png"))], "it-was-you.png", { type: "image/png" });
/* a phone asks who it's for. a laptop copies it */
$("send").onclick = async () => {
  const [a, b] = made(), url = toLink(a, b), text = known(a); if (navigator.share && !matchMedia("(pointer: fine)").matches) { try { const o = { files: [await file()], text: `${text} ${url}` }; await navigator.share(navigator.canShare?.(o) ? o : { text, url }); return; } catch (e) { if (e.name === "AbortError") return; } }
  try { await navigator.clipboard.writeText(`${text} ${url}`); $("told").textContent = "Copied. Paste it wherever they’ll see it."; } catch { $("linkbox").hidden = false; $("url").value = url; $("url").focus(); $("url").select(); }
};
$("save").onclick = async () => { const a = document.createElement("a"), u = URL.createObjectURL(await file()); a.href = u; a.download = "it-was-you.png"; a.click(); setTimeout(() => URL.revokeObjectURL(u), 4000); $("told").textContent = "Saved."; };
$("tell").onclick = () => { $("card").scrollIntoView({ behavior: calm ? "auto" : "smooth" }); $("who").focus({ preventScroll: true }); };
$("sound").onclick = () => { s.sound(!s.on); $("sound").textContent = s.on ? "Turn the sound off" : "Turn the sound on"; if (s.on) s.knock(); };
await Promise.all([document.fonts.load("700 60px Jost"), document.fonts.load("500 24px Jost")]).catch(() => {}); paint();
if (gift) { draw(c, gift.name, gift.what); $("h").textContent = gift.name ? `We know it was you, ${gift.name}` : "We know it was you"; tell(story(gift.what)); $("push").textContent = "See how it started"; $("tell").textContent = "Tell somebody else"; $("tell").hidden = false; $("view").setAttribute("aria-label", `The top of the hill, first thing in the morning. He’s standing next to ${gift.what ? `a block with ${gift.what} written on it` : "the block"}. It says: ${known(gift.name)}`); } else go();
