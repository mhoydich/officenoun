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
/* the real one, running where the film was. it's somebody else's program, so the frame's sealed off: it can't read this page, or anything of yours. without this script the button just opens it on its own */
const play = $("toy"); if (play && v) {
  const box = v.parentElement, says = play.textContent, size = Number(play.dataset.size); let real = null;
  /* some of them are always the same number of pixels across. they get shrunk or grown until the whole of it fits */
  const fit = () => { if (!real || !size) return; const k = Math.min(box.clientWidth, innerHeight * .78) / size; real.style.cssText += `;width:${size}px;height:${size}px;transform-origin:0 0;transform:translateX(${(box.clientWidth - size * k) / 2}px) scale(${k})`; box.style.height = size * k + "px"; };
  addEventListener("resize", fit); play.setAttribute("role", "button"); play.setAttribute("aria-pressed", "false");
  const shut = () => { real.remove(); real = null; box.style.height = ""; v.hidden = false; $("s").hidden = false; if (!v.controls) v.play().catch(() => {}); };
  const open = () => {
    real = document.createElement("iframe"); real.setAttribute("sandbox", "allow-scripts allow-pointer-lock"); real.allow = "autoplay; fullscreen"; real.title = document.querySelector("h1").textContent + ", the real one"; if ("tall" in play.dataset) real.className = "tall";
    real.style.backgroundImage = `url(${v.poster})`; real.onload = () => { if (!real) return; real.style.background = "#fff"; real.focus({ preventScroll: true }); };
    v.pause(); v.hidden = true; $("s").hidden = true; real.src = play.href; box.append(real); fit(); box.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  const flip = () => { real ? shut() : open(); play.textContent = real ? "Back to the film" : says; play.setAttribute("aria-pressed", String(!!real)); };
  play.onclick = (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); flip(); }; play.onkeydown = (e) => { if (e.key === " ") { e.preventDefault(); flip(); } };
  if (location.hash === "#play") flip();
}
if (q) q.oninput = () => { const s = q.value.trim().toLowerCase().replace(/^@/, ""); let n = 0; for (const li of $("folk").children) { li.hidden = !li.dataset.q.includes(s); n += !li.hidden; } $("none").hidden = n > 0; $("rest").hidden = !!s; /* so whoever you're looking for comes straight up */ };

/* A note to pass on. Only the visitor decides where it goes. */
const copyNote = $("copy-note");
if (copyNote) {
  const wall = document.querySelector('.yours a[href$="/#turn"]');
  const destination = wall ? new URL(wall.getAttribute("href"), "https://officenoun.xyz").href : document.querySelector('link[rel="canonical"]').href + "#thanks";
  const words = $("thanks").textContent + "\n" + destination;
  let reset;
  copyNote.hidden = false;
  copyNote.onclick = async () => {
    try {
      await navigator.clipboard.writeText(words);
      copyNote.textContent = "Copied";
      clearTimeout(reset);
      reset = setTimeout(() => { copyNote.textContent = "Copy this note"; }, 2200);
    } catch {
      const text = document.createElement("textarea");
      text.readOnly = true;
      text.setAttribute("aria-label", "Select and copy this note");
      text.value = words;
      copyNote.replaceWith(text);
      text.select();
    }
  };
}
/* the back of the photo */
const turn = $("turn"); if (turn) turn.onclick = () => { const over = turn.getAttribute("aria-pressed") !== "true"; turn.setAttribute("aria-pressed", over); turn.setAttribute("aria-label", over ? Array.from($("back").children, (line) => line.textContent).join(" ") : "Turn the photo over"); };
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
