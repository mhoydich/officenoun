// spotted: print a noun, put it up, see who walks past. the numbers and the sightings are kept at pointcast.xyz/api/spotted.
(() => {
  const API = "https://pointcast.xyz/api/spotted", HOME = "https://officenoun.xyz/spotted/", $ = (id) => document.getElementById(id), NS = "http://www.w3.org/2000/svg";
  const YELLOW = "#ffb81f", NAVY = "#13204d";
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };

  // sheet number n always has the same noun on it. the first thousand days are for the noun of the day
  const who = (n) => OfficeNoun.forDay(1000 + n);
  function face(canvas, n) {
    const g = canvas.getContext("2d"); g.clearRect(0, 0, 32, 32);
    who(n).grid.forEach((row, y) => row.forEach((c, x) => { if (c) { g.fillStyle = c; g.fillRect(x, y, 1, 1); } })); return canvas;
  }

  // ---- the sheets. one drawing each, in points on a letter page, and it stretches to fill whatever paper's in there
  const W = 612, H = 792;
  const make = (tag, a, text) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); if (text !== undefined) e.textContent = text; return e; };
  const rect = (x, y, w, h, fill) => make("rect", { x, y, width: w, height: h, fill });
  const word = (x, y, size, t, more = {}) => make("text", { x, y, "font-size": size, "font-weight": 900, fill: NAVY, "font-family": "Jost, Futura, sans-serif", ...more }, t);
  function noun(n, x, y, size) {
    const g = make("g", { transform: `translate(${x} ${y}) scale(${size / 32})`, "shape-rendering": "crispEdges" });
    who(n).grid.forEach((row, j) => { for (let i = 0; i < 32;) { const c = row[i]; let k = i + 1; while (c && k < 32 && row[k] === c) k++; if (c) g.append(rect(i, j, k - i, 1.02, c)); i = k; } }); return g;
  }
  function code(n, x, y, size) {
    const q = qrcode(0, "M"); q.addData(`${HOME}?n=${n}`); q.make(); const k = q.getModuleCount(), g = make("g", { transform: `translate(${x} ${y}) scale(${size / (k + 8)})`, "shape-rendering": "crispEdges" }); g.append(rect(0, 0, k + 8, k + 8, "#fff"));
    for (let r = 0; r < k; r++) for (let c = 0; c < k; c++) if (q.isDark(r, c)) g.append(rect(c + 4, r + 4, 1.03, 1.03, NAVY)); return g;
  }
  const no = (n) => `no. ${n.toLocaleString("en-US")}`;
  function sheet(kind, n) {
    const s = make("svg", { viewBox: `0 0 ${W} ${H}`, xmlns: NS, preserveAspectRatio: "xMidYMid meet" });
    if (kind === "poster") {
      s.append(rect(0, 0, W, H, YELLOW), word(38, 142, 132, "at work.", { "letter-spacing": -6 }), noun(n, 82, 150, 448), rect(0, 598, W, 194, NAVY), code(n, 38, 622, 146));
      s.append(word(206, 662, 34, "seen this one?", { fill: "#ffeecb" }), word(206, 692, 20, "scan it and say where.", { fill: "#ffeecb", "font-weight": 700 }), word(206, 762, 20, `officenoun.xyz/spotted   ${no(n)}`, { fill: YELLOW, "font-weight": 700 }));
    } else if (kind === "tabs") {
      s.append(rect(0, 0, W, 606, YELLOW), word(38, 112, 96, "take one.", { "letter-spacing": -4 }), word(41, 150, 24, "it doesn’t do anything. it’s just nice to have one.", { "font-weight": 700 }), noun(n, 91, 176, 430));
      for (let i = 0; i < 8; i++) { const x = i * W / 8; const g = make("g", { transform: `translate(${x} 606)` }); if (i) g.append(make("line", { x1: 0, y1: 0, x2: 0, y2: 186, stroke: NAVY, "stroke-width": 1, "stroke-dasharray": "5 4" })); g.append(code(n, 10, 8, 56)); const t = make("g", { transform: "translate(34 174) rotate(-90)" }); t.append(word(0, 0, 12.5, "officenoun.xyz"), word(0, 15, 12.5, `spotted ${no(n)}`, { "font-weight": 700 })); g.append(t); s.append(g); }
    } else {
      const w = 252, h = 171, x0 = (W - w * 2) / 2, y0 = (H - h * 4) / 2;
      for (let i = 0; i < 8; i++) { const x = x0 + i % 2 * w, y = y0 + (i >> 1) * h, g = make("g", { transform: `translate(${x} ${y})` }); g.append(rect(0, 0, w, h, YELLOW), noun(n, 4, h - 132, 132), word(16, 34, 27, "found me.", { "letter-spacing": -1 }), code(n, 150, 34, 88), word(150, 138, 11.5, "scan it, say where."), word(150, 153, 11.5, `${no(n)}`, { "font-weight": 700 }), make("rect", { x: 0, y: 0, width: w, height: h, fill: "none", stroke: NAVY, "stroke-width": .8, "stroke-dasharray": "5 4" })); s.append(g); }
    }
    return s;
  }
  // the little ones on the page are the real drawings, with a pretend number on
  function sample(canvas, kind) {
    const s = sheet(kind, 7), img = new Image(), k = Math.min(3, Math.ceil(window.devicePixelRatio || 1) + 1); s.setAttribute("width", W); s.setAttribute("height", H); canvas.width = 170 * k; canvas.height = 220 * k;
    img.onload = () => canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height); img.src = "data:image/svg+xml," + encodeURIComponent(new XMLSerializer().serializeToString(s));
  }

  const post = async (body) => { const r = await fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }); return r.json(); };
  let busy = false;
  async function print(kind) {
    if (busy) return; busy = true; const p = $("printing"); p.textContent = "Getting it a number.";
    try {
      const j = await post({ do: "print", kind });
      if (!j.ok) p.textContent = j.why === "slow" ? "That’s a lot of sheets for one day. There’ll be more tomorrow." : "The printer’s thinking. Try again in a minute.";
      else { $("sheet").replaceChildren(sheet(kind, j.n)); p.textContent = `That’s number ${j.n.toLocaleString("en-US")}.`; await document.fonts.load("900 40px Jost").catch(() => {}); setTimeout(() => window.print(), 60); load(); }
    } catch { p.textContent = "The printer’s thinking. Try again in a minute."; }
    busy = false;
  }

  // ---- the list
  const ago = (at) => { const s = Date.now() / 1000 - at; return s < 90 ? "just now" : s < 5400 ? `${Math.round(s / 60)} minutes ago` : s < 129600 ? `${Math.round(s / 3600)} hours ago` : new Date(at * 1000).toLocaleDateString(undefined, { month: "short", day: "numeric" }); };
  function line([id, n, at, place, name]) {
    const li = el("li"), c = el("canvas"), d = el("div"), b = el("button", "", "not nice?"); c.width = c.height = 32; face(c, n); d.append(el("b", "", place), el("i", "", `${no(n)}${name ? `, seen by ${name}` : ""}, ${ago(at)}`));
    b.type = "button"; b.onclick = async () => { b.disabled = true; b.textContent = "thanks. we’ll look."; try { await post({ do: "report", id }); } catch {} }; li.append(c, d, b); return li;
  }
  async function load() {
    try {
      const j = await (await fetch(API)).json(); if (!j.ok) throw 0; const some = (n, a, b) => `${n.toLocaleString("en-US")} ${n === 1 ? a : b}`;
      $("count").textContent = !j.printed ? "None yet. The first one’s number 1." : `${some(j.printed, "sheet", "sheets")} printed, ${j.spotted ? some(j.spotted, "sighting", "sightings") : "no sightings yet"}.`; $("latest").replaceChildren(...j.latest.map(line));
    } catch { $("count").textContent = "Can’t see the list from here right now. Try again in a minute."; }
  }

  // ---- somebody's standing in front of one
  const WHY = { place: "Say where, up to 40 letters.", exact: "That’s a bit exact. A town or a kind of place is plenty.", name: "Up to 24 letters for a name.", words: "Not that one, please. No links and nothing unkind.", slow: "That’s plenty for one day. You’ve got good eyes.", sheet: "We don’t know that number. Have another look at the sheet." };
  async function found(n) {
    $("found").hidden = false; face($("them"), n); $("them").setAttribute("aria-label", `The Noun on sheet ${n}: ${who(n).description}.`); $("fh").textContent = `You found ${no(n)}`; document.title = `Spotted ${no(n)} · Office Noun`;
    const show = async () => { const j = await (await fetch(`${API}?n=${n}`)).json(); if (j.why === "sheet") { $("fh").textContent = `We don’t know ${no(n)}`; $("fp").textContent = "Nobody’s printed that one yet. Have another look at the number."; $("spot").hidden = true; } else if (j.ok) $("this").replaceChildren(...j.latest.map(line)); };
    $("spot").onsubmit = async (e) => {
      e.preventDefault(); const f = $("spot"), b = f.querySelector("button"), s = $("said"); if (b.disabled) return; b.disabled = true; s.textContent = "Writing it down.";
      try { const j = await post({ do: "spot", n, place: f.place.value, name: f.name.value }); if (j.ok) { s.textContent = "Got it. Thank you for looking up."; f.place.value = ""; await show(); load(); } else s.textContent = WHY[j.why] || "It won’t write right now. Try again in a minute."; } catch { s.textContent = "It won’t write right now. Try again in a minute."; } b.disabled = false;
    };
    try { await show(); } catch {}
  }

  const asked = new URLSearchParams(location.search).get("n"); if (/^[1-9]\d{0,8}$/.test(asked ?? "")) found(Number(asked));
  document.querySelectorAll("[data-kind]").forEach((b) => { sample(b.querySelector("canvas"), b.dataset.kind); b.onclick = () => print(b.dataset.kind); });
  load();
  window.SPOTTED = { sheet, who };
})();
