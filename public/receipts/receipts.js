(() => {
  const $ = (id) => document.getElementById(id), said = $("said"), copy = $("copy"), q = $("q");
  if (copy) copy.onclick = async () => {
    const url = copy.dataset.url;
    try { await navigator.clipboard.writeText(url); said.textContent = "copied. it opens with your receipt on it."; }
    catch { const t = document.createElement("input"); t.value = url; t.readOnly = true; t.setAttribute("aria-label", "the link"); said.replaceChildren("here it is: ", t); t.focus(); t.select(); }
  };
  // when you're on, in your own time, and what to say once it's been
  const when = $("when"); if (when) {
    const at = when.dataset.at.split(" ").map((x) => new Date(x)), next = at.find((d) => d.getTime() + 45000 > Date.now()), t = (d) => d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", second: q ? undefined : "2-digit" }).toLowerCase(), far = (d) => { const a = new Date(), m = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - new Date(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5); return m === 0 ? "today" : m === 1 ? "tomorrow" : d.toLocaleDateString("en-US", { weekday: "long" }).toLowerCase(); };
    if (next) when.textContent = `${far(next)} at ${t(next)}, your time`; else if (!q) when.parentElement.textContent = "everybody gets them. yours have been on. here's the recording."; else when.parentElement.textContent = "they got fifteen seconds each on the channel, too. find your receipt and yours is on it.";
  }
  const film = $("film"); if (film) film.onclick = async (e) => {
    e.preventDefault(); const say = $("saved"); say.textContent = "getting it.";
    try {
      const r = await fetch(film.href); if (!r.ok) throw 0; const f = new File([await r.blob()], film.dataset.name, { type: "video/mp4" });
      if (matchMedia("(pointer:coarse)").matches && navigator.canShare?.({ files: [f] })) { await navigator.share({ files: [f] }); say.textContent = "there you go."; return; }
      const a = document.createElement("a"); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); say.textContent = "it's in your downloads.";
    } catch (x) { if (x?.name === "AbortError") { say.textContent = ""; return; } say.textContent = ""; window.open(film.href, "_blank", "noopener"); }
  };
  if (!q) return;
  const all = [...document.querySelectorAll("#wall li")], first = said.innerHTML, clean = (s) => s.trim().toLowerCase().replace(/^@/, "").replace(/^order\s*/, "").replace(/^#/, "");
  const find = () => {
    const k = clean(q.value), num = /^\d{1,4}$/.test(k); let n = 0;
    for (const li of all) { const on = !k || (num && li.dataset.n === String(Number(k))) || li.dataset.k.includes(k); li.hidden = !on; if (on) n++; }
    if (!k) said.innerHTML = first; else said.textContent = n === 1 ? "there you are." : n ? `${n} of these could be you.` : "no receipt under that. try your order number, or the name you had on x when you asked.";
  };
  q.addEventListener("input", find); $("f").onsubmit = (e) => { e.preventDefault(); find(); const one = all.filter((li) => !li.hidden); if (q.value.trim() && one.length === 1) location.href = one[0].querySelector("a").href; };
  if (q.value) find();
})();
