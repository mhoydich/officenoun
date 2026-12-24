// The building. A thousand windows, a Noun in each, and when each light goes out.
// crowd.json: "when" is a letter and two digits per window. a: inside a minute, b: by about three, c: the rest of launch day,
// d: the first four weeks, e: a trade or two in week five, z: still busy. The digits only shuffle the order they go out in.
// "names" is what each head is, and "who" says which of those each window has.
(() => {
  const canvas = document.getElementById("b"), line = document.getElementById("line"), buttons = [...document.querySelectorAll(".times button")];
  const g = canvas.getContext("2d"), COLS = 30, ROWS = 34, PW = 34, PH = 33, GAP = [12, 9, 5, 4], W = COLS * PW, H = ROWS * PH;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const cells = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (!(c >= GAP[0] && c < GAP[0] + GAP[2] && r >= GAP[1] && r < GAP[1] + GAP[3])) cells.push([c, r]);
  const at = new Map(cells.map(([c, r], i) => [r * COLS + c, i]));
  const SAY = ["nine o’clock. a thousand lights on.", "9:01. a third have made their last trade. 667 lights on.", "9:03. half.", "midnight. 210 lights on. the other 79 in 100 won’t trade again.", "week five. 15 traded at all this week, and two of those ten times."];
  const STAY = { a: "it made its last trade inside the first minute.", b: "it was done by about three minutes past nine.", c: "it made it past 9:03, and was done by midnight.", d: "it lasted past the first day. it didn’t see week five.", e: "it had a trade or two in week five.", z: "it’s week five, and it’s still busy. there’s only two of these." };
  const HANDS = [[9, 0], [9, 1], [9, 3], [12, 0], [9, 10]], GOES = { a: 1, b: 2, c: 3, d: 4, e: 9, z: 9 };
  let crowd, lit, dark, stage = 0, glow = new Float32Array(1000).fill(1), night = 0, pick = -1, run = 0;
  const layer = (paint) => { const c = document.createElement("canvas"); c.width = W; c.height = H; paint(c.getContext("2d")); return c; };
  function build(img) {
    const WARM = ["#ffd873", "#ffcb57", "#ffe39a", "#ffbf45", "#ffdc83", "#ffd06a"];
    lit = [0, 1].map((n) => layer((x) => { x.fillStyle = n ? "#23264a" : "#c46a4c"; x.fillRect(0, 0, W, H); x.imageSmoothingEnabled = false;
      cells.forEach(([c, r], i) => { x.fillStyle = (i * 7919) % 17 === 0 ? "#a9d3ff" : WARM[(i * 7919) % 6]; x.fillRect(c * PW + 1, r * PH, 32, 32); x.drawImage(img, (i % 40) * 32, Math.floor(i / 40) * 32, 32, 32, c * PW + 1, r * PH, 32, 32); }); }));
    dark = [0, 1].map((n) => layer((x) => { x.fillStyle = n ? "#23264a" : "#c46a4c"; x.fillRect(0, 0, W, H);
      cells.forEach(([c, r]) => { x.fillStyle = n ? "#0d1230" : "#56423f"; x.fillRect(c * PW + 1, r * PH, 32, 32); });
      x.fillStyle = n ? "#2b2f58" : "#d98563"; x.fillRect(GAP[0] * PW, GAP[1] * PH, GAP[2] * PW, GAP[3] * PH); }));
  }
  function clock(h, m) {
    const x = (GAP[0] + GAP[2] / 2) * PW, y = (GAP[1] + GAP[3] / 2) * PH, hand = (a, l, w) => { g.beginPath(); g.moveTo(x - Math.sin(a) * 7, y + Math.cos(a) * 7); g.lineTo(x + Math.sin(a) * l, y - Math.cos(a) * l); g.lineWidth = w; g.stroke(); };
    g.fillStyle = "#ffb81f"; g.beginPath(); g.arc(x, y, 60, 0, 7); g.fill(); g.fillStyle = "#fbf8f0"; g.beginPath(); g.arc(x, y, 54, 0, 7); g.fill();
    g.strokeStyle = "#13204d"; g.lineCap = "round";
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.beginPath(); g.moveTo(x + Math.sin(a) * (i % 3 ? 44 : 40), y - Math.cos(a) * (i % 3 ? 44 : 40)); g.lineTo(x + Math.sin(a) * 49, y - Math.cos(a) * 49); g.lineWidth = i % 3 ? 3 : 5; g.stroke(); }
    hand((h % 12 + m / 60) * Math.PI / 6, 28, 8); hand(m * Math.PI / 30, 43, 5); g.fillStyle = "#c92c12"; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill();
  }
  let hands = HANDS[0].slice();
  function draw() {
    const base = (set, x, y, w, h, a) => { g.globalAlpha = a; g.drawImage(set[0], x, y, w, h, x, y, w, h); if (night > 0) { g.globalAlpha = a * night; g.drawImage(set[1], x, y, w, h, x, y, w, h); } };
    base(dark, 0, 0, W, H, 1);
    for (let i = 0; i < 1000; i++) if (glow[i] > 0) base(lit, cells[i][0] * PW + 1, cells[i][1] * PH, 32, 32, glow[i]);
    g.globalAlpha = 1; clock(hands[0], hands[1]);
    if (pick >= 0) { const [c, r] = cells[pick]; g.strokeStyle = "#fff"; g.lineWidth = 5; g.lineCap = "butt"; g.strokeRect(c * PW - 2.5, r * PH - 3.5, 39, 39); }
  }
  const want = (i, s) => { const k = crowd.when[i * 3]; return k === "e" && s === 4 ? .45 : s >= GOES[k] ? 0 : 1; };
  function go(s, quick) {
    const from = glow.slice(), was = night, will = s > 2 ? 1 : 0, start = performance.now(), me = ++run, long = quick || still.matches ? 0 : s > stage ? 2400 : 700, down = s > stage;
    const a0 = hands[0] * 60 + hands[1], b0 = HANDS[s][0] * 60 + HANDS[s][1]; stage = s; pick = -1; line.textContent = SAY[s];
    buttons.forEach((b, i) => b.setAttribute("aria-pressed", String(i === s)));
    const tick = (now) => {
      if (me !== run) return; const u = long ? Math.min(1, (now - start) / long) : 1;
      for (let i = 0; i < 1000; i++) { const to = want(i, s), late = down ? +crowd.when.slice(i * 3 + 1, i * 3 + 3) / 100 * .86 : 0, v = Math.max(0, Math.min(1, (u - late) / .1)); glow[i] = long ? from[i] + (to - from[i]) * (down ? v : u) : to; }
      night = was + (will - was) * u; const m = a0 + (b0 - a0) * u; hands = [Math.floor(m / 60), m % 60]; draw(); if (u < 1) requestAnimationFrame(tick);
    }; tick(start);
  }
  function show(i) { pick = i; draw(); line.textContent = `the one with ${crowd.names[crowd.who[i]]} for a head. ${STAY[crowd.when[i * 3]]}`; }
  function wind() { let s = 0; go(0, true); const me = run; const next = () => { if (s < 4 && document.contains(canvas)) { go(++s); const mine = run; setTimeout(() => { if (run === mine) next(); }, still.matches ? 1800 : 3600); } }; setTimeout(() => { if (run === me) next(); }, 900); }
  canvas.addEventListener("click", (e) => { if (!crowd) return; const b = canvas.getBoundingClientRect(), c = Math.floor((e.clientX - b.left) / b.width * COLS), r = Math.floor((e.clientY - b.top) / b.height * ROWS), i = at.get(r * COLS + c); if (i === undefined) wind(); else show(i); });
  canvas.addEventListener("keydown", (e) => { if (!crowd) return; const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return; e.preventDefault(); let [c, r] = pick < 0 ? [14, 14] : cells[pick]; do { c = (c + d[0] + COLS) % COLS; r = (r + d[1] + ROWS) % ROWS; } while (!at.has(r * COLS + c)); show(at.get(r * COLS + c)); });
  buttons.forEach((b, i) => b.addEventListener("click", () => crowd && go(i)));
  const img = new Image(); img.src = "nouns.webp";
  Promise.all([fetch("crowd.json").then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }), img.decode()]).then(([c]) => { crowd = c; build(img); draw(); canvas.dataset.ready = "1"; }).catch(() => { line.textContent = "the building didn’t load. everything else on this page did."; });
})();
