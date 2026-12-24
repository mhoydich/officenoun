(() => {
  const API = "https://pointcast.xyz/api/paper-chain", $ = (id) => document.getElementById(id);
  const INKS = [["#ff5f3f", "#13204d"], ["#ffb81f", "#13204d"], ["#79d3bd", "#13204d"], ["#8fb4ff", "#13204d"], ["#ff9fb0", "#13204d"], ["#c92c12", "#fff6e2"], ["#b79bff", "#13204d"], ["#33488f", "#fff6e2"]];
  const list = $("chain"), holds = $("holds"), said = $("said"), more = $("more"), form = $("glue");
  let strips = [], start = null, long = 0, open = null, changed = null, busy = false, fresh = 0;   // oldest first: { n, at, name, line, print, turned }

  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const sha = async (t) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, "0")).join("");
  const recipe = (s, prev) => [prev, s.n, s.at, s.name, s.line].join("\n");
  const short = (p) => p.slice(0, 4) + " " + p.slice(4, 8), many = (n) => n.toLocaleString("en-US") + (n === 1 ? " strip" : " strips");
  const when = (at) => new Date(at * 1000).toLocaleString(undefined, { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  const read = (a) => ({ n: a[0], at: a[1], name: a[2], line: a[3], print: a[4], turned: a[5] === 1 });

  /** Work every fingerprint out again, from the words up. Returns the numbers that don't match. */
  async function check() {
    const off = []; let prev = start;
    for (const s of strips) {
      const line = changed && changed.n === s.n ? changed.line : s.line;
      const print = s.turned ? (prev === before(s) ? s.print : "") : await sha(recipe({ ...s, line }, prev));
      if (print !== s.print) off.push(s.n);
      prev = print || "0";
    }
    return off;
  }
  const before = (s) => { const i = strips.indexOf(s); return i > 0 ? strips[i - 1].print : start; };

  function strip(s) {
    const li = el("li", "s" + (s.turned ? " turned" : "") + (s.n === fresh ? " new" : "")), c = INKS[parseInt(s.print.slice(0, 2), 16) % 8], r = INKS[(parseInt(s.print.slice(2, 4), 16) % 7 + parseInt(s.print.slice(0, 2), 16) + 1) % 8];
    li.id = "s" + s.n; li.value = s.n; li.style.setProperty("--c", c[0]); li.style.setProperty("--t", c[1]); li.style.setProperty("--r", r[0]); li.style.setProperty("--a", (s.n % 2 ? 1 : -1) * (1.2 + s.n % 3 * .7) + "deg"); li.style.setProperty("--x", (s.n % 2 ? 1 : -1) * (6 + s.n % 4 * 3) + "px");
    const band = el("button", "band"); band.type = "button"; band.setAttribute("aria-expanded", String(open === s.n));
    band.append(el("b", "", s.turned ? "(this one’s been turned round)" : s.line), el("i", "", s.turned ? "it still holds" : s.name), el("u", "", s.n === 0 ? "first" : String(s.n)));
    band.onclick = () => { open = open === s.n ? null : s.n; if (open === null || changed && changed.n !== open) changed = null; draw(); $("s" + s.n).querySelector(".band").focus({ preventScroll: true }); };
    li.append(band); if (open === s.n) li.append(inside(s));
    li.append(el("span", "ring"), el("span", "print", short(before(s) || "00000000"))); return li;
  }

  function inside(s) {
    const d = el("div", "in"); d.append(el("p", "", "Glued on " + when(s.at) + "."), el("p", "", "Its fingerprint:"), el("code", "", s.print));
    if (s.turned) return d;
    d.append(el("p", "", "Which is the sha-256 of these five lines. The first one’s the strip before it."), el("pre", "", recipe(s, before(s))));
    const row = el("div", "row");
    if (changed) {
      const l = el("label", "", "Change it"), i = el("input"); i.id = "try"; l.htmlFor = "try"; i.value = changed.line; i.maxLength = 140; let t; i.oninput = () => { changed = { n: s.n, line: i.value }; clearTimeout(t); t = setTimeout(mark, 70); };
      const back = el("button", "", "Put it back"); back.type = "button"; back.onclick = () => { changed = null; draw(); }; row.append(back); d.append(l, i, row); return d;
    }
    const b = el("button", "", "Change a word, just here"); b.type = "button"; b.onclick = () => { changed = { n: s.n, line: s.line }; draw(); $("try").focus(); }; row.append(b);
    if (s.n > 0) { const f = el("button", "", "This one isn’t nice"); f.type = "button"; f.onclick = async () => { f.disabled = true; f.textContent = "Thanks. We’ll look."; try { await fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ do: "report", n: s.n }) }); } catch { /* never mind */ } }; row.append(f); }
    d.append(row); return d;
  }

  async function mark() {
    const off = new Set(await check()); for (const s of strips) $("s" + s.n)?.classList.toggle("loose", off.has(s.n) && !(changed && changed.n === s.n));
    const loose = off.size - (changed && off.has(changed.n) ? 1 : 0);
    holds.textContent = !strips.length ? "" : changed ? (off.size ? (loose ? many(loose) + " came loose. " : "It doesn’t match any more. ") + "On your screen, anyway. Everybody else still has the right one." : "Go on, change something.") : off.size ? "Something’s come loose at strip " + Math.min(...off) + ". Tell us, please." : many(long) + ", and your browser just checked " + (strips.length === long ? "every one" : "the last " + strips.length) + ". It holds.";
  }
  function draw() { list.replaceChildren(...[...strips].reverse().map(strip)); more.hidden = !strips.length || strips[0].n === 0; list.start = strips.length ? strips[strips.length - 1].n : 0; return mark(); }

  async function get(q = "") { const r = await fetch(API + q); const j = await r.json(); if (!j.ok) throw new Error(j.why); return j; }
  async function load() {
    const j = await get(), had = strips.length ? strips[strips.length - 1].n : -1, now = j.strips.map(read);
    if (strips.length && now.length && now[0].n > had + 1) { strips = []; }                       // away a long while: start over from the top
    const keep = strips.filter((s) => now.length && s.n < now[0].n); start = keep.length ? start : j.start; strips = [...keep, ...now]; long = j.long; await draw();
  }
  more.onclick = async () => { more.disabled = true; try { const j = await get("?before=" + strips[0].n); strips = [...j.strips.map(read), ...strips]; start = j.start; await draw(); } catch { holds.textContent = "Couldn’t reach any further back. Try again in a minute."; } more.disabled = false; };

  const WHY = { name: "Put a name on it. Anything, up to 24 letters.", line: "Say something, up to 70 letters.", words: "Not that one. No links, no addresses and nothing for sale, please.", slow: "That’s five from you today. There’s glue again tomorrow." };
  form.onsubmit = async (e) => {
    e.preventDefault(); if (busy) return; busy = true; const b = form.querySelector("button"); b.disabled = true; said.textContent = "Holding it down.";
    try {
      const r = await fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: form.name.value, line: form.line.value }) }), j = await r.json();
      if (!j.ok) said.textContent = WHY[j.why] || "It isn’t sticking right now. Try again in a minute.";
      else {
        const s = j.strip; fresh = s.n; changed = null; open = null; if (!strips.some((x) => x.n === s.n)) { if (strips.length && s.n > strips[strips.length - 1].n + 1) await load(); if (!strips.some((x) => x.n === s.n)) strips.push({ n: s.n, at: s.at, name: s.name, line: s.line, print: s.print, turned: false }); }
        long = Math.max(long, s.n + 1); await draw(); fresh = 0; form.line.value = ""; said.textContent = "It’s on. You’re strip " + s.n.toLocaleString("en-US") + "."; history.replaceState(null, "", "#" + s.n);
        if (matchMedia("(max-width:860px)").matches) $("h").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" });
      }
    } catch { said.textContent = "It isn’t sticking right now. Try again in a minute."; }
    b.disabled = false; busy = false;
  };

  async function find() {
    const n = /^#\d{1,9}$/.test(location.hash) ? Number(location.hash.slice(1)) : null; if (n === null || !strips.length || n >= long) return;
    if (n < strips[0].n) { const j = await get("?before=" + (n + 1)); strips = j.strips.map(read); start = j.start; }
    open = n; await draw(); $("s" + n)?.scrollIntoView({ block: "center" });
  }
  addEventListener("hashchange", () => find().catch(() => {}));
  load().then(find).catch(() => { holds.textContent = "It’s up there somewhere. Try again in a minute."; });
  setInterval(() => { if (!document.hidden && !changed && open === null && !busy) load().catch(() => {}); }, 30000);
})();
