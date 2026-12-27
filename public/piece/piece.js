/* the sound button, when the owl's next past, and finding a name. the page is all there without it. */
const $ = (id) => document.getElementById(id), main = document.querySelector("main"), v = $("v"), q = $("q");
if (v) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) { v.autoplay = false; v.pause(); v.controls = true; }
  $("s").onclick = () => { v.muted = !v.muted; v.play(); $("s").textContent = v.muted ? "Turn the sound on" : "Turn the sound off"; };
  if (main.dataset.slug) fetch(main.dataset.film + "/when/" + main.dataset.slug).then((r) => (r.ok ? r.json() : null)).then((w) => {
    if (!w) return; const a = document.createElement("a"); a.href = main.dataset.film + "/"; a.textContent = "the long film";
    const t = new Date(w.next * 1000).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    $("next").replaceChildren(w.now ? "The owl's standing in front of it right now, on " : "The owl gets to it at " + t + ", on ", a, w.now ? "." : ". After that it's every " + Math.round(w.every / 60) + " minutes.");
  }).catch(() => {});
}
if (q) q.oninput = () => { const s = q.value.trim().toLowerCase().replace(/^@/, ""); let n = 0; for (const li of $("folk").children) { li.hidden = !li.dataset.q.includes(s); n += !li.hidden; } $("none").hidden = n > 0; };

/* the back of the photo */
const turn = $("turn"); if (turn) turn.onclick = () => { const over = turn.getAttribute("aria-pressed") !== "true"; turn.setAttribute("aria-pressed", over); turn.setAttribute("aria-label", over ? $("back").textContent : "Turn the photo over"); };
/* on a phone, "save" opens the sheet where you can put it in your photos or send it straight to somebody. anywhere else it's a download */
if (matchMedia("(pointer: coarse)").matches && navigator.canShare) for (const a of document.querySelectorAll("[data-keep]")) {
  const was = a.textContent, film = a.dataset.keep === "film", name = (document.querySelector("h1").textContent.trim().replace(/[^\p{L}\p{N} .-]+/gu, "") || "office noun") + (film ? ".mp4" : ".jpg"); let file = null;
  a.onclick = async (e) => {
    if (!navigator.canShare({ files: [new File([], name, { type: film ? "video/mp4" : "image/jpeg" })] })) return;
    e.preventDefault(); if (a.dataset.busy) return;
    try {
      if (!file) { a.dataset.busy = "1"; a.textContent = "Getting it"; const r = await fetch(a.href.replace("?save", "")); if (!r.ok) throw 0; file = new File([await r.blob()], name, { type: film ? "video/mp4" : "image/jpeg" }); }
      delete a.dataset.busy; a.textContent = was; await navigator.share({ files: [file] });
    } catch (x) { delete a.dataset.busy; if (x?.name === "AbortError") a.textContent = was; else if (x?.name === "NotAllowedError") a.textContent = "Ready. Tap again"; else { a.onclick = null; a.textContent = was; location.href = a.href; } }
  };
}
