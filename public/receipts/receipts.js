(() => {
  const $ = (id) => document.getElementById(id), said = $("said"), copy = $("copy"), q = $("q");
  if (copy) copy.onclick = async () => {
    const url = copy.dataset.url;
    try { await navigator.clipboard.writeText(url); said.textContent = "copied. it opens with your receipt on it."; }
    catch { const t = document.createElement("input"); t.value = url; t.readOnly = true; t.setAttribute("aria-label", "the link"); said.replaceChildren("here it is: ", t); t.focus(); t.select(); }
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
