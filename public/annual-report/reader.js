/* turning the pages. the scrolling is the browser's own; this keeps count. */
(function readReport() {
  const d = document.documentElement, book = document.getElementById("book"), sheets = [...book.querySelectorAll(".sheet")];
  const prev = document.getElementById("prev"), next = document.getElementById("next"), told = document.getElementById("told"), link = document.getElementById("astext");
  if (!sheets.length) return;
  if (d.classList.contains("early")) {
    const left = Number(d.dataset.opens) - Date.now();
    if (!Number.isFinite(left)) return;
    if (left > 0) return setTimeout(readReport, Math.min(left, 86400000));
    d.classList.remove("early");
  }
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let on = 1, waiting = 0, moved = false;

  /* where the scrolling comes to rest: every page on a phone, every spread when wide */
  const stops = () => sheets.map((s, i) => i).filter((i) => getComputedStyle(sheets[i]).scrollSnapAlign !== "none");
  const here = () => { const list = stops(); let k = 0; list.forEach((i, j) => { if (Math.abs(sheets[i].offsetLeft - book.scrollLeft) < Math.abs(sheets[list[k]].offsetLeft - book.scrollLeft)) k = j; }); return { list, k }; };
  const home = (n) => stops().filter((i) => i < n).pop();
  const near = (n, many) => sheets.slice(Math.max(0, n - 2), n + many).forEach((s) => { s.querySelector("img").loading = "eager"; });
  const address = (hash) => history.replaceState(null, "", location.pathname + location.search + hash);

  function show(n) {
    on = n;
    document.body.style.setProperty("--bg", sheets[n - 1].dataset.bg);
    near(n, 3);
  }
  function count() {
    waiting = 0; if (d.classList.contains("text")) return;
    const { list, k } = here(), first = list[k] + 1, after = k + 1 < list.length ? list[k + 1] : sheets.length;
    prev.disabled = k === 0; next.disabled = k === list.length - 1;
    const n = on > first && on <= after ? on : first;
    if (n !== on) { show(n); if (moved) address("#" + n); }
    told.textContent = "";
  }
  const turnTo = (n, smooth) => book.scrollTo({ left: sheets[home(n)].offsetLeft, behavior: smooth && !still.matches ? "smooth" : "auto" });
  function go(step) { const { list, k } = here(), j = Math.min(list.length - 1, Math.max(0, k + step)); moved = true; book.scrollTo({ left: sheets[list[j]].offsetLeft, behavior: still.matches ? "auto" : "smooth" }); }
  const asked = () => { const n = Number(location.hash.slice(1)); return Number.isInteger(n) && n >= 1 && n <= sheets.length ? n : 0; };

  function arrive() {
    const text = location.hash === "#text"; d.classList.toggle("text", text);
    link.textContent = text ? "see the pages" : "read it as text"; link.href = text ? "#" + on : "#text";
    told.textContent = "";
    if (text) { window.scrollTo(0, 0); return; }
    const n = asked() || on; show(n); turnTo(n, false); count();
  }
  book.addEventListener("scroll", () => { if (!waiting) waiting = requestAnimationFrame(count); }, { passive: true });
  for (const type of ["pointerdown", "wheel", "touchstart"]) book.addEventListener(type, () => { moved = true; }, { passive: true });
  prev.addEventListener("click", () => go(-1)); next.addEventListener("click", () => go(1));
  addEventListener("keydown", (e) => {
    if (d.classList.contains("text") || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === "ArrowRight") { e.preventDefault(); go(1); } else if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
  });
  addEventListener("hashchange", arrive);
  addEventListener("resize", () => { if (!d.classList.contains("text")) { turnTo(on, false); count(); } });
  book.addEventListener("click", async (e) => {
    if (!e.target.classList.contains("tell")) return;
    const n = sheets.indexOf(e.target.closest(".sheet")) + 1, url = "https://officenoun.xyz/annual-report/#" + n;
    if (navigator.share) { try { await navigator.share({ title: "office noun, annual report 2026", url }); return; } catch (err) { if (err && err.name === "AbortError") return; } }
    try { await navigator.clipboard.writeText(url); told.textContent = "link copied."; } catch { told.textContent = url; }
  });
  arrive();
})();
