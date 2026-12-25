// The paper chain, for a printer. It only reads the chain.
(() => {
  const API = "https://pointcast.xyz/api/paper-chain", ON_A_SHEET = 7, AT_MOST = 32, BLANKS = 3;
  const INKS = [["#ff5f3f", "#13204d"], ["#ffb81f", "#13204d"], ["#79d3bd", "#13204d"], ["#8fb4ff", "#13204d"], ["#ff9fb0", "#13204d"], ["#c92c12", "#fff6e2"], ["#b79bff", "#13204d"], ["#33488f", "#fff6e2"]];
  const SCALE = 12;
  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const short = (p) => `${p.slice(0, 4)} ${p.slice(4, 8)}`;

  // the same holes the page draws: a strip's fingerprint is one bar of a tune
  function holes(print) {
    const two = (i) => parseInt(print.slice(i * 2, i * 2 + 2), 16), NS = "http://www.w3.org/2000/svg", v = document.createElementNS(NS, "svg");
    v.setAttribute("viewBox", "0 0 400 40"); v.setAttribute("class", "holes"); v.setAttribute("aria-hidden", "true");
    let at = 4 + (two(0) % 8) % 4;
    for (let i = 0; i < 8; i++) {
      const b = two(i + 1); at += i ? (b >> 4) % 7 - 3 : (b >> 4) % 3 - 1;
      if (at < 0) at = -at; if (at >= SCALE) at = 22 - at;
      if (i > 0 && b % 16 > 11) continue;
      const c = document.createElementNS(NS, "circle"); c.setAttribute("cx", 14 + i * 48); c.setAttribute("cy", 35 - at * 2.72); c.setAttribute("r", 4.2); v.append(c);
    }
    return v;
  }
  const tab = () => { const d = el("div", "tab"); d.append(el("span", "", "glue here")); return d; };

  function strip([n, , name, line, print, turned], before) {
    const d = el("div", "strip"), ink = INKS[parseInt(print.slice(0, 2), 16) % 8], words = el("div", "words"), end = el("div", "end");
    d.style.setProperty("--c", ink[0]); d.style.setProperty("--t", ink[1]);
    words.append(el("b", "", turned ? "(this one\u2019s been turned round)" : line), el("i", "", turned ? "it still holds" : name), holes(print));
    end.append(el("strong", "", String(n)), "the last one\u2019s", el("code", "", short(before)), "this one\u2019s", el("code", "", short(print)));
    d.append(tab(), words, end); return d;
  }
  function blank() {
    const d = el("div", "strip blank"), words = el("div", "words"), end = el("div", "end");
    words.append(el("i", "", "your words, and a name")); end.append($("qr").content.cloneNode(true)); d.append(tab(), words, end); return d;
  }

  async function load() {
    const j = await (await fetch(API)).json(); if (!j.ok || !j.strips.length) throw new Error("no strips");
    const from = Math.max(0, j.strips.length - AT_MOST), all = j.strips.slice(from), made = all.map((s, i) => strip(s, from + i > 0 ? j.strips[from + i - 1][4] : j.start || ""));
    let empty = BLANKS; while ((made.length + empty) % ON_A_SHEET) empty++;
    for (let i = 0; i < empty; i++) made.push(blank());
    const sheets = []; for (let i = 0; i < made.length; i += ON_A_SHEET) { const s = el("div", "sheet"); s.append(...made.slice(i, i + ON_A_SHEET)); sheets.push(s); }
    $("sheets").replaceChildren(...sheets); $("go").disabled = false;
    $("said").textContent = `${all.length} ${all.length === 1 ? "strip" : "strips"} and ${empty} blank ones, on ${sheets.length} ${sheets.length === 1 ? "sheet" : "sheets"}.`;
  }
  $("go").onclick = () => print();
  $("ink").onclick = () => { const on = $("sheets").classList.toggle("save"); $("ink").setAttribute("aria-pressed", String(on)); };
  load().catch(() => { $("said").textContent = "Can\u2019t reach the chain right now. Try again in a minute."; });
})();
