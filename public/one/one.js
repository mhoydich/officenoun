// The name stays after the # in the link, so it never gets sent to us.
import { clean } from "../gm/things.js";
import { draw, words, LAST } from "./scene.js";
const $ = (id) => document.getElementById(id), canvas = $("street"), c = canvas.getContext("2d"), still = matchMedia("(prefers-reduced-motion: reduce)");
export const read = (hash) => { const b = String(hash || "").replace(/^#/, "").split("~").map((x) => { try { return clean(decodeURIComponent(x)); } catch { return ""; } }); return { name: b[0] || "", from: b[1] || "" }; };
export const write = (name, from) => { const a = clean(name), b = clean(from); return a ? "#" + (b ? [a, b] : [a]).map(encodeURIComponent).join("~") : ""; };
let who = read(location.hash), t0 = null, seen = true;
function paint(T) { draw(c, T, who.name); words(c, T, who.name ? who.from : ""); }
function tick(ms) { if (t0 === null) t0 = ms; if (!still.matches && seen) paint(((ms - t0) / 1000) % LAST); requestAnimationFrame(tick); }
function greet() {
  const { name, from } = who; $("lead").textContent = name ? `${from || "Somebody"} threw this at you, ${name}. It’s one piece of confetti, and it says so on the front.` : "It’s one piece of confetti. There are a billion of them, and they all say the same thing.";
  $("throw").textContent = name ? "Throw one back" : "Throw one at somebody"; canvas.setAttribute("aria-label", `A street at night, just swept. One big yellow piece of confetti comes down. It says: ${name ? name + ", you’re " : ""}one in a billion. It lands on the sidewalk, and a Noun with a trash can for a head says: I just did this bit. Then he sweeps it up.`); t0 = null; if (still.matches) paint(3.2);
}
$("form").addEventListener("submit", async (e) => {
  e.preventDefault(); const h = write($("name").value, $("from").value); if (!h) { $("say").textContent = "Whose name goes on it?"; $("name").focus(); return; }
  const link = "https://officenoun.xyz/one/" + h; who = read(h); greet(); $("lead").textContent = `That’s what ${who.name} gets.`; $("link").textContent = link; $("link").href = link; $("out").hidden = false;
  if (navigator.share && matchMedia("(pointer: coarse)").matches) { try { await navigator.share({ url: link }); $("say").textContent = "Off it goes."; return; } catch (x) { if (x.name === "AbortError") { $("say").textContent = "The link’s here if you want it."; return; } } }
  try { await navigator.clipboard.writeText(link); $("say").textContent = "Copied. Send it to them."; } catch { $("say").textContent = "Here’s the link. Send it to them."; }
});
addEventListener("hashchange", () => { who = read(location.hash); greet(); });
new IntersectionObserver((a) => { seen = a[0].isIntersecting; }).observe(canvas); still.addEventListener("change", () => { t0 = null; if (still.matches) paint(3.2); });
await Promise.allSettled([document.fonts.load("700 60px Jost"), document.fonts.load("500 40px Jost")]); greet(); requestAnimationFrame(tick); document.documentElement.dataset.ready = "1";
