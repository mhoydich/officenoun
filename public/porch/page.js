import { GH, GW, S, draw } from "./house.js";
import { CARS, carAt, clean, link, read, sayAt } from "./says.js";
import { car, door, flick, talk, wake } from "./sound.js";
const $ = (id) => document.getElementById(id), still = matchMedia("(prefers-reduced-motion: reduce)").matches, view = $("view"), c = view.getContext("2d"), now = () => performance.now() / 1000;
view.width = GW * S; view.height = GH * S;
let here = { part: "leave" }, t0 = now(), came = null, off = null, line = "", was = "", drove = false;
const on = (id, yes) => { $(id).hidden = !yes; };
function show() {
  here = read(location.hash); t0 = now(); came = off = null; line = ""; const { part, who, from } = here; $("said").textContent = ""; on("form", part === "leave"); on("go", part !== "leave"); on("again", false); on("late", part === "leave");
  const [h, why, go, seen] = part === "out" ? [who ? `${who}, are you home yet?` : "Are you home yet?", `${from || "Somebody"}’s left the light on for you. No rush. If you’ve had a drink, get a ride.`, "I’m home", "The porch light’s on, and there’s an owl at the window who says he isn’t waiting up."]
    : part === "home" ? [who ? `${who}’s home.` : "They’re home.", "That’s everybody in. You can turn the light off now.", "Turn the light off", "The light’s on in the hall. There’s still an owl at the window."]
      : ["Text me when you get home", "Is somebody you know out tonight? Leave the porch light on for them. It stays on until they tap that they’re in.", "", "A house at night. The porch light’s on, and there’s an owl at the window who says he isn’t waiting up."];
  document.querySelector("h1").textContent = h; $("why").textContent = why; $("go").textContent = go; view.setAttribute("aria-label", seen);
}
/* what's going on at the house, this second */
function scene() {
  const s = now() - t0, { part, who } = here, o = { light: 1, hall: 0, door: 0, owl: 1, car: null, say: "", note: "" };
  if (part === "home") { o.hall = 1; if (off !== null) { const q = now() - off; o.light = o.hall = 0; o.owl = q < 2.6 ? 1 : 0; o.say = q < 2.4 ? "goodnight." : ""; } else o.say = s > .8 && s < 6 ? "they’re in, then.|not that i noticed." : s > 9 && s < 13 ? "are you getting|the light?" : ""; return o; }
  o.note = (part === "out" ? who : clean($("who").value)).toLowerCase();
  if (came !== null) { const q = now() - came; o.hall = q > .35 ? 1 : 0; o.door = q < .3 ? 0 : still ? (q < 1.7 ? 1 : 0) : q < .7 ? (q - .3) / .4 : q < 1.35 ? 1 : Math.max(0, 1 - (q - 1.35) / .3); o.say = q > 1.9 && q < 6.6 ? "oh, you’re back.|i was asleep." : q > 8 && q < 11.5 ? "well. goodnight." : ""; o.owl = q < 12.5 ? 1 : 0; return o; }
  o.say = sayAt(s); o.car = still ? null : carAt(s); o.owl = o.car !== null && o.car < .62 ? -1 : 1; return o;
}
function look() {
  const o = scene(), key = JSON.stringify({ ...o, car: o.car === null ? null : Math.round(o.car * 90), door: Math.round(o.door * 11) }); if (key !== was) { was = key; draw(c, o); }
  if (o.say !== line) { line = o.say; if (line) talk(line); } if (o.car !== null && !drove) car(CARS[0][1]); drove = o.car !== null; requestAnimationFrame(look);
}
async function send(text, url, said, copied) {
  try { if (navigator.share && matchMedia("(pointer: coarse)").matches) { await navigator.share({ text, url }); $("said").textContent = said; return true; } } catch (x) { if (x.name === "AbortError") return false; }
  try { await navigator.clipboard.writeText(`${text} ${url}`); $("said").textContent = copied; } catch { $("said").textContent = url; } return true;
}
$("go").addEventListener("click", async () => {
  wake(); const { part, who, from } = here;
  if (part === "home") { off = now(); flick(); on("go", false); on("again", true); $("why").textContent = "And that’s the light off."; $("said").textContent = "Goodnight."; view.setAttribute("aria-label", "The house is dark. Everybody’s in bed."); return; }
  if (came === null) { came = now(); door(); try { navigator.vibrate?.(20); } catch { /* fine */ } $("go").textContent = from ? `Tell ${from} you’re in` : "Tell them you’re in"; document.querySelector("h1").textContent = who ? `${who}, you’re home.` : "You’re home."; $("why").textContent = `Now let ${from || "them"} know, so they can stop not waiting up.`; view.setAttribute("aria-label", "The door’s shut behind you, and the light’s on in the hall. The owl says he was asleep."); return; }
  if (await send("home.", link({ home: who }), "They know. Goodnight.", `Copied. Paste it to ${from || "them"}.`)) on("again", true);
});
$("go").addEventListener("touchend", () => wake());
$("form").addEventListener("submit", async (e) => { e.preventDefault(); wake(); const who = clean($("who").value), from = clean($("from").value); await send("text me when you get home. the light’s on.", link({ for: who, from }), `The light’s on for ${who || "them"}.`, `Copied. Paste it to ${who || "them"}.`); });
addEventListener("hashchange", show); show(); document.fonts.load("700 40px Jost").finally(look);
