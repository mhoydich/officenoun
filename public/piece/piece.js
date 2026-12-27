/* the sound button, when the owl's next past, and finding a name. the page is all there without it. */
const $ = (id) => document.getElementById(id), main = document.querySelector("main"), v = $("v"), q = $("q");
if (v) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) { v.autoplay = false; v.pause(); v.controls = true; }
  $("s").onclick = () => { v.muted = !v.muted; v.play(); $("s").textContent = v.muted ? "Turn the sound on" : "Turn the sound off"; };
  fetch(main.dataset.film + "/when/" + main.dataset.slug).then((r) => (r.ok ? r.json() : null)).then((w) => {
    if (!w) return; const a = document.createElement("a"); a.href = main.dataset.film + "/"; a.textContent = "the long film";
    const t = new Date(w.next * 1000).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    $("next").replaceChildren(w.now ? "The owl's standing in front of it right now, on " : "The owl gets to it at " + t + ", on ", a, w.now ? "." : ". After that it's every " + Math.round(w.every / 60) + " minutes.");
  }).catch(() => {});
}
if (q) q.oninput = () => { const s = q.value.trim().toLowerCase().replace(/^@/, ""); let n = 0; for (const li of $("folk").children) { li.hidden = !li.dataset.q.includes(s); n += !li.hidden; } $("none").hidden = n > 0; };
