// Stewball's glass. Hold to pour, let go at the line. Nothing is saved or sent.
(() => {
  const $ = id => document.getElementById(id);
  const c = $("scene").getContext("2d"), pour = $("pour");
  const U = 10, LINE = .7, NEAR = .09;
  const INK = { red: "#a3203a", white: "#f1d979", pink: "#ff8fa6", water: "#6cb8f2" };
  // The glass, one square per letter: g is glass, . is empty, i holds the wine.
  const GLASS = ["g.............g", ...Array(9).fill("giiiiiiiiiiiiig"), "ggiiiiiiiiiiigg", ".ggiiiiiiiiigg.", "..ggiiiiiiigg..", "...ggggggggg...", "......ggg......", "......ggg......", "......ggg......", "......ggg......", "...ggggggggg..."];
  const X = 790, Y = 535, TOP = 1, ROWS = 12;
  const LINES = {
    red: ["He drank it and looked at the bottle.", "Gone. He’d like to see the label.", "The rider has moved his seat back."],
    white: ["He drank it. He’d like it noted that he asked for red.", "Crisp, apparently.", "Gone. He’s saying it goes with grass."],
    pink: ["He drank it facing the sunset.", "Gone. He’s calling it a summer wine. It’s December.", "He’d have this one at the beach."]
  };
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const base = new Image();
  let kind = "red", level = 0, mode = "ready", last = 0, clock = 0, drunk = 0, sip = 0, timer;

  function draw() {
    c.imageSmoothingEnabled = false;
    c.drawImage(base, 0, 0);
    // The stripes run straight down, so one row of grass covers the old bucket.
    c.drawImage(base, 762, 566, 238, 1, 762, 566, 238, 190);
    c.fillStyle = "#10353466";
    c.beginPath(); c.ellipse(X + 75, Y + 187, 96, 16, 0, 0, Math.PI * 2); c.fill();
    const top = Y + (TOP + ROWS * (1 - level)) * U;
    GLASS.forEach((row, j) => [...row].forEach((k, i) => {
      const x = X + i * U, y = Y + j * U;
      if (k === "g") { c.fillStyle = "#e4ebf3"; c.fillRect(x, y, U, U); }
      if (k === "i") {
        c.fillStyle = "#ffffff2e"; c.fillRect(x, y, U, U);
        const from = Math.max(y, top);
        if (from < y + U) { c.fillStyle = INK[kind]; c.fillRect(x, from, U, y + U - from); }
      }
    }));
    c.fillStyle = "#ffffffb0"; c.fillRect(X + 110, Y + 20, U, 50);
    const mark = Y + (TOP + ROWS * (1 - LINE)) * U;
    c.fillStyle = "#ffbe35"; c.fillRect(X - 24, mark - 3, 20, 6); c.fillRect(X + 154, mark - 3, 20, 6);
    if (mode === "pouring") { c.fillStyle = INK[kind]; c.fillRect(X + 70, 440, U, Math.max(0, top - 440)); bottle(); }
    if (mode === "over") { c.fillStyle = INK[kind]; for (const [x, y] of [[-20, 184], [0, 196], [150, 190], [170, 178], [60, 200]]) c.fillRect(X + x, Y + y, 20, 8); }
    if (mode === "drinking") { c.fillStyle = INK[kind]; c.fillRect(770, 392 + (sip % 2) * 8, U, U); c.fillRect(785, 412 - (sip % 2) * 8, U, U); }
  }
  function bottle() {
    const glass = kind === "red" ? "#1f5a3a" : kind === "water" ? "#cfe9ff" : "#7fae6a";
    c.fillStyle = glass; c.fillRect(X + 60, 400, 30, 45); c.fillRect(X + 40, 290, 70, 110);
    c.fillStyle = "#fff4d8"; c.fillRect(X + 40, 325, 70, 45);
    c.fillStyle = INK[kind]; c.fillRect(X + 55, 340, 40, 14);
  }
  const say = words => { $("say").textContent = words; };
  function ready() { mode = "ready"; level = 0; pour.removeAttribute("aria-disabled"); draw(); }
  function start() {
    if (mode !== "ready" || !base.naturalWidth) return;
    clearTimeout(timer); mode = "pouring"; level = 0; last = performance.now();
    say(kind === "water" ? "He’s watching you do this." : "Easy.");
    clock = requestAnimationFrame(fill);
  }
  function fill(now) {
    if (mode !== "pouring") return;
    level = Math.min(1, level + Math.min(now - last, 60) / 2100); last = now;
    draw();
    if (level >= 1) return stop();
    clock = requestAnimationFrame(fill);
  }
  function stop() {
    if (mode !== "pouring") return;
    cancelAnimationFrame(clock);
    pour.setAttribute("aria-disabled", "true");
    const off = level - LINE;
    mode = level >= 1 ? "over" : "looking"; draw();
    if (kind === "water") { say("He hasn’t touched it. He won’t."); timer = setTimeout(ready, 2600); }
    else if (level >= 1) { say("That’s on the grass now. He’s looking at the grass."); timer = setTimeout(ready, 2600); }
    else if (off < -NEAR) { say("He looked at the glass, then at you. A bit more next time."); timer = setTimeout(ready, 2600); }
    else if (off > NEAR) { say("Generous. He’s racing Sunday, so he left it."); timer = setTimeout(ready, 2600); }
    else { say("Right on the line."); timer = setTimeout(drink, 700); }
  }
  function drink() {
    mode = "drinking"; sip++;
    level = still.matches ? 0 : Math.max(0, level - .07); draw();
    if (level > 0) { timer = setTimeout(drink, 110); return; }
    say(LINES[kind][drunk % 3]); drunk++;
    $("count").textContent = drunk + (drunk === 1 ? " glass" : " glasses") + ". Still hasn’t touched the water.";
    ready();
  }
  pour.addEventListener("pointerdown", e => { if (e.button) return; try { pour.setPointerCapture(e.pointerId); } catch {} start(); });
  for (const name of ["pointerup", "pointercancel", "lostpointercapture", "blur"]) pour.addEventListener(name, stop);
  pour.addEventListener("contextmenu", e => e.preventDefault());
  pour.addEventListener("keydown", e => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); if (!e.repeat) start(); } });
  pour.addEventListener("keyup", e => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); stop(); } });
  for (const b of document.querySelectorAll("[data-pour]")) b.onclick = () => {
    if (mode !== "ready") return;
    kind = b.dataset.pour;
    for (const o of document.querySelectorAll("[data-pour]")) o.setAttribute("aria-pressed", String(o === b));
    say(kind === "water" ? "You can try." : "Hold to pour, and stop at the line.");
  };
  base.onload = draw;
  base.src = "/track/horse/portraits/19.png";
})();
