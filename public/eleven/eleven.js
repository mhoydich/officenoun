/* the room: draws it, runs a try while you watch, and keeps your best on this device */
(function () {
  "use strict";
  const D = window.Desks, A = window.ANSWER, $ = (id) => document.getElementById(id);
  const canvas = $("room"), ctx = canvas.getContext && canvas.getContext("2d");
  if (!ctx) return;
  const COL = ["#33488f", "#79d3bd", "#ffb81f", "#ff5f3f", "#8fb4ff", "#ff9fb0", "#c92c12", "#b79bff", "#79d3bd", "#33488f", "#8fb4ff"];
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  const nouns = new Image();
  const neat = { side: 4, hard: 1, sq: Array.from({ length: D.N }, (_, i) => [(i % 4) + 0.5, Math.floor(i / 4) + 0.5, 0]) };
  let shown = neat, busy = false, best = 0, tries = 0;
  try { const kept = JSON.parse(localStorage.getItem("eleven")); if (kept && kept.tries > 0 && kept.best > 3.87) { best = +kept.best; tries = Math.floor(kept.tries); } } catch (e) { /* private window */ }

  function say(side) {
    if (side <= 3.8772) return "That’s the one. Nobody touch anything.";
    if (side < 3.89) return "So close. Somebody’s elbow’s in it.";
    if (side < 3.95) return "Close. Somebody’s in the doorway.";
    if (side < 3.9995) return "Smaller than neat. People are talking.";
    if (side < 4.0005) return "Neat. Nobody’s happy.";
    return "Bigger than neat. That took effort.";
  }
  const kept = () => { $("best").textContent = tries ? "Your best is " + best.toFixed(3) + ", in " + tries + (tries === 1 ? " try." : " tries.") : "You haven’t had a try yet."; };

  function draw(room) {
    const px = canvas.width, view = Math.max(4.4, room.side + 0.4), k = px / view, off = (view - room.side) / 2;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "#0b1533"; ctx.fillRect(0, 0, px, px);
    ctx.setTransform(k, 0, 0, k, off * k, off * k);
    ctx.fillStyle = "#ff5f3f"; ctx.fillRect(-0.12, -0.12, room.side + 0.24, room.side + 0.24);
    ctx.fillStyle = "#fbf8f0"; ctx.fillRect(0, 0, room.side, room.side);
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, room.side, room.side); ctx.clip();
    ctx.strokeStyle = "#e8e0c8"; ctx.lineWidth = 0.015;
    for (let y = 0.25; y < room.side; y += 0.25) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(room.side, y); ctx.stroke(); }
    ctx.restore();
    const soft = 1 - room.hard, sq = room.sq;
    // carpet first, everybody after, so nobody's glasses end up under somebody else's floor
    sq.forEach(([x, y, a], i) => {
      let lean = 0, to = 0;
      if (soft > 0.01) sq.forEach(([u, v], j) => { const d = Math.hypot(u - x, v - y); if (j !== i && d < 1 && 1 - d > lean) { lean = 1 - d; to = Math.atan2(v - y, u - x); } });
      const squash = Math.min(0.14, lean * 0.3) * soft, w = 0.985;
      ctx.save(); ctx.translate(x, y);
      ctx.rotate(to); ctx.scale(1 - squash, 1 + squash * 0.6); ctx.rotate(a - to);
      const r = 0.48 * soft;
      ctx.beginPath(); ctx.moveTo(-w / 2 + r, -w / 2);
      ctx.arcTo(w / 2, -w / 2, w / 2, w / 2, r); ctx.arcTo(w / 2, w / 2, -w / 2, w / 2, r);
      ctx.arcTo(-w / 2, w / 2, -w / 2, -w / 2, r); ctx.arcTo(-w / 2, -w / 2, w / 2, -w / 2, r);
      ctx.closePath(); ctx.fillStyle = COL[i]; ctx.fill();
      ctx.restore();
    });
    if (!nouns.complete || !nouns.naturalWidth) return;
    ctx.imageSmoothingEnabled = false;
    sq.forEach(([x, y, a], i) => {
      let near = 9;
      sq.forEach(([u, v], j) => { if (j !== i) near = Math.min(near, Math.hypot(u - x, v - y)); });
      const n = Math.max(0.3, Math.min(0.78, near * 0.85));
      ctx.save(); ctx.translate(x, y); ctx.rotate(a);
      ctx.drawImage(nouns, 32 * i, 0, 32, 32, -n / 2, -n / 2, n, n);
      ctx.restore();
    });
  }
  function size() {
    const px = Math.round(canvas.clientWidth * Math.min(2, window.devicePixelRatio || 1));
    if (px && px !== canvas.width) canvas.width = canvas.height = px;
    draw(shown);
  }

  /* slide from what's on screen to somewhere else */
  function slide(to, ms, then) {
    if (still.matches) { shown = to; draw(shown); then(); return; }
    const from = shown, start = performance.now();
    const turn = from.sq.map(([, , a], i) => { const d = to.sq[i][2] - a, q = Math.PI / 2; return d - q * Math.round(d / q); });
    requestAnimationFrame(function go(now) {
      const t = Math.min(1, Math.max(0, (now - start) / ms)), e = t * t * (3 - 2 * t), mix = (a, b) => a + (b - a) * e;
      shown = { side: mix(from.side, to.side), hard: mix(from.hard, 1), sq: from.sq.map(([x, y, a], i) => [mix(x, to.sq[i][0]), mix(y, to.sq[i][1]), a + turn[i] * e]) };
      // a square looks the same every quarter turn, so each one takes the shortest turn there and its Noun stays how it was
      if (t === 1) { shown = { side: to.side, hard: 1, sq: shown.sq }; draw(shown); then(); } else { draw(shown); requestAnimationFrame(go); }
    });
  }

  function lock(on) {
    busy = on;
    for (const id of ["squeeze", "answer"]) $(id).setAttribute("aria-disabled", String(on));
    $("squeeze").textContent = on ? "Squeezing" : "Squeeze";
  }
  function tell(side, line) {
    $("size").textContent = side.toFixed(3); $("line").textContent = line;
    $("say").textContent = side.toFixed(3) + " across. " + line;
  }

  function squeeze() {
    if (busy) return;
    lock(true);
    $("line").textContent = "Hold on."; $("say").textContent = "";
    const job = D.make((Math.random() * 4294967296) >>> 0), calm = still.matches, length = 4600, start = performance.now();
    let tidy = null, seen = null;
    function work() {
      const began = performance.now();
      if (!tidy) {
        const want = calm ? job.steps : Math.ceil(job.steps * Math.min(1, (began - start) / length));
        while (job.done < want && performance.now() - began < 24) job.step(Math.min(200, want - job.done));
        const now = job.now();
        if (!calm) {
          // drawn a little behind where they really are, so it jostles and doesn't flicker
          const ease = 0.3 + 0.7 * now.hard * now.hard;
          seen = !seen ? now : { side: now.side, hard: now.hard, sq: now.sq.map((p, i) => p.map((v, n) => seen.sq[i][n] + (v - seen.sq[i][n]) * ease)) };
          shown = seen; draw(shown); $("size").textContent = now.side.toFixed(3);
        }
        if (job.done >= job.steps) { shown = calm ? now : shown; tidy = D.tidy(now.sq); }
      } else {
        let n;
        do { n = tidy.next(); } while (!n.done && performance.now() - began < 16);
        if (n.done) return finish(n.value);
      }
      if (calm) setTimeout(work, 0); else requestAnimationFrame(work);
    }
    if (calm) setTimeout(work, 30); else slide({ side: job.now().side, hard: 0, sq: job.now().sq }, 500, () => requestAnimationFrame(work));
  }
  function finish(found) {
    slide({ side: found.side, hard: 1, sq: found.sq }, 600, () => {
      tries++; if (!best || found.side < best) best = found.side;
      try { localStorage.setItem("eleven", JSON.stringify({ best, tries })); } catch (e) { /* fine */ }
      tell(found.side, say(found.side)); kept(); lock(false);
      canvas.setAttribute("aria-label", "The room from above, " + found.side.toFixed(3) + " across, with eleven desks squeezed into it and a Noun on each.");
    });
  }
  function answer() {
    if (busy) return;
    lock(true); $("squeeze").textContent = "Squeeze";
    slide({ side: A.side, hard: 1, sq: A.sq }, 900, () => {
      tell(A.side, "That’s the best there is. Five of them are tilted 40.18 degrees."); lock(false);
      canvas.setAttribute("aria-label", "The best arrangement: six desks straight and five tilted, in a room " + A.side.toFixed(3) + " across.");
    });
  }

  $("squeeze").addEventListener("click", squeeze);
  $("answer").addEventListener("click", answer);
  nouns.addEventListener("load", () => draw(shown));
  nouns.src = "nouns.png";
  window.addEventListener("resize", size);
  kept(); size();
})();
