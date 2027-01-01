/* one a day. you do the thing, he does the wall */
import { POKES, add, after, before, clean, fromLink, guest, his, key, reel, reminder, state, through, tidy, toLink, words } from "./rules.js";
import { LEAP, TALL, picture, scene, sheet, spot } from "./wall.js";
import * as s from "./sound.js";
const $ = (id) => document.getElementById(id), view = $("view"), c = view.getContext("2d"), S = 9, WIDE = 120, KEEP = "officenoun-one-a-day", calm = matchMedia("(prefers-reduced-motion: reduce)").matches, cl = (k) => Math.min(1, Math.max(0, k)), io = (k) => { k = cl(k); return k * k * (3 - 2 * k); }, nap = (ms) => new Promise((ok) => setTimeout(ok, ms));
const IDEAS = ["a walk", "ten pages", "a glass of water", "call somebody", "ten minutes’ practice", "no phone in bed"];
let w = tidy({}), him = { x: 86, up: 0, flip: true }, cx = 0, half = 0, line = "", here = null, busy = false, poked = 0, sure = 0;
try { w = tidy(JSON.parse(localStorage.getItem(KEEP))); } catch { /* nobody's been yet */ }
const keep = () => { try { localStorage.setItem(KEEP, JSON.stringify(w)); } catch { /* then it lasts as long as the page does */ } }, today = () => key(new Date()), n = () => w.marks.length;
/* where he waits, and where you're looking from */
const rest = (k) => { if (!k) return 86; const p = spot(k - 1); return p.to ? p.to + 9 : p.x; }, look = (k) => Math.max(0, rest(k) - 66);
const paint = () => scene(c, S, { n: n() - (half ? 1 : 0), half, him, cx, hour: new Date().getHours(), says: line, guest: here, W: WIDE, cy: 20, H: 100 });
const play = (len, fn) => new Promise((ok) => { if (calm) { fn(1); paint(); ok(); return; } const t0 = performance.now(), go = (now) => { const q = cl((now - t0) / 1000 / len); fn(q); paint(); q < 1 ? requestAnimationFrame(go) : ok(); }; requestAnimationFrame(go); });
async function walk(to, speed = 34) { const from = him.x, d = Math.abs(to - from); if (d < .5) return; him.flip = to < from; let foot = 0; await play(d / speed, (q) => { him.x = Math.round(from + (to - from) * q); const f = Math.floor(d * q / 7); him.up = q < 1 && f % 2 ? 1 : 0; if (f !== foot) { foot = f; s.step(); } }); him.up = 0; }
async function draw(k) {
  const p = spot(k), from = cx, to = look(k + 1); line = ""; here = null; half = .0001;
  if (!p.to) { await walk(p.x); him.flip = false; if (!calm) await nap(150); s.scratch(.3); await play(.3, (q) => { him.up = Math.round(TALL * q); half = q; cx = from + (to - from) * io(q); }); half = 1; await play(.2, (q) => { him.up = Math.round(TALL * (1 - q * q)); }); }
  else { await walk(p.x - 17); him.flip = false; paint(); if (!calm) await nap(420); await walk(p.x, 70); s.scratch(.44); await play(.44, (q) => { const u = 21 * q; him.x = Math.round(p.x + u); him.up = LEAP(u); half = Math.max(.0001, q); cx = from + (to - from) * io(q); }); half = 1; await play(.26, (q) => { him.x = Math.round(p.x + 21 + 6 * q); him.up = Math.round(14 * (1 - q * q)); }); }
  him.up = 0; cx = to; s.land(k); navigator.vibrate?.(16); paint();
}
function show() {
  const t = today(), v = state(w, t), fresh = v.kind === "new"; $("h").textContent = v.h; $("say").textContent = v.say; $("first").hidden = !fresh; $("daily").hidden = !(v.kind === "ready" || v.kind === "back"); $("tools").hidden = fresh; $("save").hidden = !n(); $("over").hidden = fresh; $("extra").hidden = !n() || w.marks.includes(before(t)); $("over").textContent = "Start a new wall"; sure = 0;
  view.setAttribute("aria-label", n() ? `A long wall with ${n() === 1 ? "one pencil mark" : `${n()} pencil marks, in fives,`} on it, and somebody whose head is a pencil standing underneath.` : "A long blank wall, and somebody whose head is a pencil standing next to it."); paint();
}
async function did(day, words) {
  if (busy || w.marks.includes(day)) return; busy = true; $("told").textContent = ""; w = add(w, day); keep(); $("daily").hidden = true; $("extra").hidden = true; const k = n(); if (innerWidth < 900) view.scrollIntoView({ block: "start", behavior: calm ? "auto" : "smooth" });
  await draw(k - 1); half = 0; here = guest(k) || null; line = words || after(k); if (here) s.tada(); busy = false; show();
}
$("ideas").replaceChildren(...IDEAS.map((t) => { const b = document.createElement("button"); b.type = "button"; b.textContent = t; b.onclick = () => { $("what").value = t; }; return b; }));
$("first").onsubmit = (e) => { e.preventDefault(); w.what = clean($("what").value); document.activeElement?.blur(); did(today()); };
$("later").onclick = () => { w.what = clean($("what").value) || "a walk"; keep(); line = "i’ll be here."; s.hop(); show(); $("done").focus({ preventScroll: true }); };
$("done").onclick = () => did(today()); $("yesterday").onclick = () => did(before(today()), "i’ll take your word for it.");
view.onclick = async () => { if (busy) return; busy = true; here = null; line = POKES[poked++ % POKES.length]; s.hop(); await play(.32, (q) => { him.up = Math.round(Math.sin(Math.PI * q) * 6); }); him.up = 0; paint(); busy = false; };
const file = (name, type, bits) => { const a = document.createElement("a"), u = URL.createObjectURL(new Blob(bits, { type })); a.href = u; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 4000); };
$("remind").onclick = () => { file("one-a-day.ics", "text/calendar", [reminder(w, new Date())]); $("told").textContent = "That’s for your calendar. Open it, and it’ll ask you at eight every evening for the next thirty days."; };
/* a phone asks who. a laptop copies it */
$("ask").onclick = async () => {
  const url = toLink(w.what), text = `i’m doing this every day${w.what ? `: ${w.what}` : ""}. want to do it too?`; if (navigator.share && !matchMedia("(pointer: fine)").matches) { try { await navigator.share({ text, url }); return; } catch (e) { if (e.name === "AbortError") return; } }
  try { await navigator.clipboard.writeText(`${text} ${url}`); $("told").textContent = "Copied. Paste it wherever they’ll see it."; } catch { $("linkbox").hidden = false; $("url").value = url; $("url").focus(); $("url").select(); }
};
$("save").onclick = async () => {
  const o = document.createElement("canvas"); o.width = 1080; o.height = 1350; picture(o.getContext("2d"), { n: n(), what: w.what }); const b = await new Promise((ok) => o.toBlob(ok, "image/png")), f = new File([b], "thats-one.png", { type: "image/png" });
  if (navigator.canShare?.({ files: [f] }) && !matchMedia("(pointer: fine)").matches) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === "AbortError") return; } } file("thats-one.png", "image/png", [b]); $("told").textContent = "Saved.";
};
$("print").onclick = async () => { const o = document.createElement("canvas"); o.width = 1700; o.height = 2200; sheet(o.getContext("2d"), w.what || clean($("what").value)); $("paper").src = o.toDataURL("image/png"); await $("paper").decode?.().catch(() => {}); print(); };
$("over").onclick = () => { if (!sure) { sure = 1; $("over").textContent = "Tap again and he’ll paint over it"; return; } w = tidy({}); keep(); him = { x: 86, up: 0, flip: true }; cx = 0; line = ""; here = null; $("what").value = ""; $("told").textContent = "It’s dry already."; show(); scrollTo(0, 0); };
$("sound").onclick = () => { s.sound(!s.on); $("sound").textContent = s.on ? "Turn the sound off" : "Turn the sound on"; if (s.on) s.hop(); };
/* his one. a new film every evening, and you can go back through the ones you missed */
let seen = 0; const film = $("film");
function put(k, go) { const top = his(new Date()); if (!top) return; seen = Math.min(top, Math.max(1, k)); film.hidden = false; $("days").hidden = top < 2; film.poster = `${reel(seen)}.jpg`; film.src = `${reel(seen)}.mp4`; film.setAttribute("aria-label", `Day ${seen}. Somebody whose head is a pencil puts a mark on the wall.`); $("hissay").textContent = through(new Date()) ? `That was his January. This is day ${words(seen)}.` : seen === top ? `There’s a few seconds of it every evening, just before nine in California. He’s on day ${words(top)}.` : `Day ${words(seen)}. He’s on ${words(top)} now.`; $("prev").disabled = seen < 2; $("next").disabled = seen >= top; if (go) film.play().catch(() => {}); }
$("prev").onclick = () => put(seen - 1, true); $("next").onclick = () => put(seen + 1, true); put(99);
/* if it's been left open all night, it's a new day */
addEventListener("visibilitychange", () => { if (!document.hidden && !busy) { show(); if (film.paused && seen !== his(new Date())) put(99); } });
await Promise.all([document.fonts.load("700 60px Jost"), document.fonts.load("500 24px Jost")]).catch(() => {});
him.x = rest(n()); him.flip = !n(); cx = look(n()); if (n() && state(w, today()).kind === "back") line = "there you are."; show();
const got = fromLink(location.hash); if (got && !n() && !w.what) { $("what").value = got; $("say").textContent = "Somebody’s doing this every day, and they’d like some company. When you’ve done it, he puts a mark on the wall."; line = "the more the merrier."; paint(); }
