import { H, W, draw } from "./room.js";
import { BEAT, at, bye, here, share, waited } from "./line.js";
import * as S from "./sound.js";
const $ = (id) => document.getElementById(id), still = matchMedia("(prefers-reduced-motion: reduce)").matches, view = $("view"), c = view.getContext("2d"); let on = false, off = false, heard = -1, held = 0, gap = null, said = "", busy = false, before = 0, later = [];
const min = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); }, sec = () => on ? before + Math.max(0, S.now()) : held;
function buttons() { $("phone").textContent = on ? "Hang up" : held ? "Call back" : "Put me on hold"; $("room").hidden = $("talk").hidden = !on; $("room").textContent = off ? "Put it back on the phone" : "Take it off the phone"; $("copy").hidden = !(on || held); }
async function start() { if (busy) return; busy = true; $("said").textContent = "Connecting you."; try { await S.ready(); } catch { $("said").textContent = "We couldn’t get the music. Try again in a minute."; busy = false; return; } S.click(); S.room(off = false); S.play(); on = true; heard = -1; gap = null; held = before = 0; busy = false; $("said").textContent = ""; buttons(); }
function stop() { held = Math.max(1, gap ? gap.held : sec()); for (const q of later) clearTimeout(q); gap = null; $("talk").disabled = false; on = false; S.stop(); S.click(); $("said").textContent = bye(held); buttons(); }
$("phone").addEventListener("click", () => on ? stop() : start());
$("room").addEventListener("click", () => { off = !off; S.click(); S.room(off); buttons(); });
/* somebody answers. nobody wanted that */
$("talk").addEventListener("click", () => { if (gap) return; held = sec(); S.stop(); S.click(); S.speak("hello. how can i help?"); gap = { t: performance.now(), held }; $("talk").disabled = true; later = [setTimeout(() => S.speak("put it back on.", true), 2300), setTimeout(() => { S.click(); S.play(); before = gap.held; gap = null; $("talk").disabled = false; }, 3900)]; });
$("copy").addEventListener("click", async () => { const t = share(on ? sec() : held); try { await navigator.clipboard.writeText(t); $("said").textContent = "Copied."; } catch { $("said").textContent = t; } });
function look() {
  const t = sec(), q = gap ? (performance.now() - gap.t) / 1000 : 0, line = on && !gap ? at(t) : null; if (line && line.k !== heard) { heard = line.k; S.speak(line.text); $("live").textContent = line.text; }
  const show = gap ? (q < 2 ? { text: "hello. how can i help?" } : q > 2.3 ? { text: "put it back on.", by: "him" } : null) : line && line.ago < 4.6 ? { text: line.text } : null; draw(c, { min: min(), beat: on && !gap && S.now() > 0 ? S.now() / BEAT : null, room: on && off, crowd: on ? here(gap ? gap.held : t) : [], say: show, still }); const w = on ? `On hold for ${waited(Math.max(0, gap ? gap.held : t))}.` : ""; if (w !== said) { said = w; $("time").textContent = w; } requestAnimationFrame(look);
}
view.width = W; view.height = H; buttons(); document.fonts.load("700 46px Jost").finally(look);
