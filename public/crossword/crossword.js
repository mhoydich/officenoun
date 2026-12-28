// four by four, no black squares, so every letter is in two words. the answers are folded up a little, so nobody reads them by accident
(() => {
  const $ = (id) => document.getElementById(id), N = 4, WORD = atob("V0FJVEVVUk9TVE9QVE9OUw==");
  const CLUES = { across: [[1, "Hold."], [5, "A continent’s pocket change."], [6, "The word that never stops traffic."], [7, "What grief weighs when nobody can count it."]],
    down: [[1, "Where the sun goes."], [2, "Takes you anywhere, provided somebody supplies the keys."], [3, "Sounds like a whole weather system."], [4, "What you put on last before going out."]] };
  let at = 0, way = "across", began = 0, over = false, helped = 0; const boxes = [], items = { across: [], down: [] };
  const line = (i, w) => (w === "across" ? [0, 1, 2, 3].map((k) => (i / N | 0) * N + k) : [0, 1, 2, 3].map((k) => i % N + k * N)), which = (i, w) => (w === "across" ? i / N | 0 : i % N);
  const say = (t) => { $("said").textContent = t; }, read = () => boxes.map((b) => b.input.value.toUpperCase());
  function show() {
    const L = line(at, way), v = read(); boxes.forEach((b, i) => { b.el.classList.toggle("word", L.includes(i)); b.el.classList.toggle("here", i === at); });
    const [n, t] = CLUES[way][which(at, way)]; $("now").textContent = `${n} ${way}. ${t}`;
    for (const w of ["across", "down"]) items[w].forEach((li, k) => { li.classList.toggle("on", w === way && k === which(at, way)); li.classList.toggle("full", line(w === "across" ? k * N : k, w).every((i) => v[i])); });
  }
  const go = (i, w = way) => { at = i; way = w; boxes[i].input.focus({ preventScroll: true }); boxes[i].input.select(); show(); };
  const keep = () => { try { localStorage.setItem("gloomy-crossword", JSON.stringify({ v: read().map((c) => c || " ").join(""), began, helped })); } catch {} };
  function put(i, c) {
    boxes[i].input.value = c; boxes[i].el.classList.remove("wrong", "given"); if (!began) began = Date.now(); keep(); if (done()) return;
    const L = line(i, way), k = L.indexOf(i); if (c && k < N - 1) go(L[k + 1]); else show();
  }
  function done() {
    const v = read().join(""); if (v !== WORD) { if (v.length === N * N) say("Every square’s full, and something’s not right."); else say(""); return false; }
    if (!over) { over = true; const s = Math.max(1, Math.round((Date.now() - began) / 1000)), t = `${s / 60 | 0}:${String(s % 60).padStart(2, "0")}`; say(helped ? `That’s all of it, in ${t}, with ${helped === 1 ? "one letter" : helped + " letters"} from us. Nobody feels any better.` : `That’s all of it, in ${t}, and nobody helped. Nobody feels any better either.`); } show(); return true;
  }
  for (let i = 0; i < N * N; i++) {
    const el = document.createElement("div"), input = document.createElement("input"), r = i / N | 0, c = i % N; el.className = "sq"; Object.assign(input, { type: "text", autocomplete: "off", spellcheck: false, inputMode: "text" }); input.setAttribute("autocapitalize", "characters"); input.setAttribute("aria-label", `Row ${r + 1}, column ${c + 1}`);
    if (r === 0 || c === 0) { const b = document.createElement("b"); b.textContent = r === 0 ? c + 1 : r + N; b.setAttribute("aria-hidden", "true"); el.append(b); } el.append(input); $("grid").append(el); boxes.push({ el, input });
    input.addEventListener("pointerdown", (e) => { e.preventDefault(); go(i, i === at && document.activeElement === input ? (way === "across" ? "down" : "across") : way); });
    input.addEventListener("focus", () => { if (at !== i) { at = i; show(); } });
    input.addEventListener("input", () => { const t = input.value.toUpperCase().replace(/[^A-Z]/g, ""); put(i, t.slice(-1)); });
    input.addEventListener("keydown", (e) => {
      const L = line(i, way), k = L.indexOf(i), move = { ArrowLeft: [-1, "across"], ArrowRight: [1, "across"], ArrowUp: [-N, "down"], ArrowDown: [N, "down"] }[e.key];
      if (move) { e.preventDefault(); if (way !== move[1]) return go(i, move[1]); const j = i + move[0]; if (move[1] === "across" ? (j / N | 0) === (i / N | 0) && j >= 0 : j >= 0 && j < N * N) go(j); return; }
      if (e.key === "Backspace") { e.preventDefault(); if (input.value) put(i, ""); else if (k) { put(L[k - 1], ""); go(L[k - 1]); } return; }
      if (e.key === " " || e.key === "Enter") { e.preventDefault(); return go(i, way === "across" ? "down" : "across"); }
      if (/^[a-z]$/i.test(e.key) && !e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); put(i, e.key.toUpperCase()); }
    });
  }
  for (const w of ["across", "down"]) CLUES[w].forEach(([n, t], k) => { const li = document.createElement("li"), b = document.createElement("button"), i = document.createElement("b"), s = document.createElement("span"); b.type = "button"; i.textContent = n; s.textContent = t; b.append(i, s); b.onclick = () => { const L = line(w === "across" ? k * N : k, w), v = read(); go(L.find((j) => !v[j]) ?? L[0], w); }; li.append(b); $(w).append(li); items[w].push(li); });
  $("check").onclick = () => { const v = read(), bad = v.filter((c, i) => c && c !== WORD[i]).length; boxes.forEach((b, i) => b.el.classList.toggle("wrong", Boolean(v[i]) && v[i] !== WORD[i])); say(!v.some(Boolean) ? "There’s nothing in it yet." : bad ? `${bad === 1 ? "One of those is" : bad + " of those are"} wrong.` : v.every(Boolean) ? $("said").textContent : "So far, so gloomy. Everything in there’s right."); };
  $("letter").onclick = () => { const v = read(); let i = at; if (v[i] === WORD[i]) i = [...line(at, way), ...v.keys()].find((j) => v[j] !== WORD[j]) ?? -1; if (i < 0) return; helped++; at = i; put(i, WORD[i]); boxes[i].el.classList.add("given"); };
  $("clear").onclick = () => { boxes.forEach((b) => { b.input.value = ""; b.el.classList.remove("wrong", "given"); }); began = 0; helped = 0; over = false; say(""); keep(); go(0, "across"); };
  try { const s = JSON.parse(localStorage.getItem("gloomy-crossword") || "null"); if (s && typeof s.v === "string") { [...s.v].slice(0, N * N).forEach((c, i) => { if (/[A-Z]/.test(c)) boxes[i].input.value = c; }); began = s.began || 0; helped = s.helped || 0; if (read().join("") === WORD) { over = true; say("You’ve done this one. It’s still gloomy."); } } } catch {}
  show(); window.CROSSWORD = { put, go, read, CLUES };
})();
