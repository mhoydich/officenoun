/* The page works without this. It keeps the days right, pulls the chain and checks the fingerprints. It sends nothing anywhere. */
(() => {
  "use strict";
  const all = (s, el = document) => [...el.querySelectorAll(s)], calm = matchMedia("(prefers-reduced-motion:reduce)");
  const MONTHS = "january february march april may june july august september october november december".split(" ");
  const day = (ms) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit" }).format(ms);

  /* the page was built this morning at the latest. it's your clock that says what's new now */
  function days() {
    const now = Date.now(), today = day(now);
    for (const li of all(".things li")) {
      const { date, opens } = li.dataset; if (opens && now < Date.parse(opens)) continue;
      const on = opens ? day(Date.parse(opens)) : date, ago = Math.round((Date.parse(today) - Date.parse(on)) / 864e5), [y, m, d] = on.split("-").map(Number);
      const a = li.firstElementChild, time = a.querySelector("time");
      if (a.dataset.held) { a.href = a.dataset.held; delete a.dataset.held; }
      li.className = ago < 7 ? "new" : ago < 31 ? "month" : "here";
      time.textContent = ago <= 0 ? "today" : ago === 1 ? "yesterday" : `${MONTHS[m - 1]} ${d}` + (ago < 200 || on.slice(0, 4) === today.slice(0, 4) ? "" : `, ${y}`);
    }
    for (const lot of all(".plan li")) {
      const its = all(`#${lot.firstElementChild.hash.slice(1)} .things li`).map((li) => li.className);
      lot.className = ["new", "month", "soon", "here"].find((w) => its.includes(w)) ?? "here";
    }
  }
  days(); document.addEventListener("visibilitychange", () => { if (!document.hidden) days(); });

  /* pull the chain: somewhere you haven't been yet */
  const pull = document.getElementById("pull"), been = new Set();
  pull.addEventListener("click", () => {
    let left = all(".block .things a[href]").filter((a) => !been.has(a.href)); if (!left.length) { been.clear(); left = all(".block .things a[href]"); }
    const a = left[Math.floor(Math.random() * left.length)]; been.add(a.href);
    document.body.classList.remove("pulled"); void document.body.offsetWidth; document.body.classList.add("pulled");
    all(".got").forEach((x) => x.classList.remove("got"));
    setTimeout(() => { a.scrollIntoView({ block: "center", behavior: calm.matches ? "auto" : "smooth" }); a.parentElement.classList.add("got"); a.focus({ preventScroll: true }); }, calm.matches ? 0 : 420);
  });

  /* the same sum the office did, done again from what's on the page */
  const holds = document.getElementById("holds");
  (async () => {
    if (!globalThis.crypto?.subtle) return;
    const sha = async (t) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, "0")).join("");
    let under = holds.dataset.bottom, good = 0; const blocks = all(".block").reverse();
    for (const b of blocks) {
      under = await sha([under, b.id, b.dataset.url, ...all(".things a", b).map((a) => `${a.querySelector("b").textContent} ${a.dataset.held ?? a.getAttribute("href")}`)].join("\n"));
      if (under !== b.dataset.print) break; good++;
    }
    const p = document.createElement("p"); p.className = "sum"; p.textContent = good === blocks.length ? `Your browser just checked all ${good}. They hold.` : `Your browser just checked. Block ${blocks[good].dataset.n} doesn’t match what’s in it.`;
    holds.after(p);
  })().catch(() => {});
})();
