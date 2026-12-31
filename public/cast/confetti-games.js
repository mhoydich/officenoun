/* Office Cast · Confetti & New Year's 2027 Canvas Games + Interactive Board Banner · CC0
   Strictly DOM-only (createElement and textContent only, zero raw HTML insertion).
   Post-gesture Web Audio synth (muteable), touch + keyboard controls, prefers-reduced-motion aware.
   - 2 Open Games: Sweep the Sidewalk ("sweep"), Midnight Countdown Catch ("midnights")
   - 2 Solana CONFETTI Holder Vault Games: Billion-Piece Cannon ("cannon"), Confetti Crew Night Shift ("crew-shift") */

import { CONFETTI_RESEARCH, isVaultGame } from "./confetti-gate.js";

const PALETTE = ["#ffb81f", "#ff5f3f", "#79d3bd", "#8fb4ff", "#ff9fb0", "#fffdf7", "#c92c12"];
const REDUCED = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

function isTypingTarget(target) {
  const tag = String(target?.tagName || "").toUpperCase();
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target?.isContentEditable === true;
}

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
}

/* ---- Post-gesture Web Audio micro-synth (never auto-plays before click/tap/key) ---- */
export function createSound() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (muted) return null;
    if (!ctx && typeof AudioContext !== "undefined") {
      try { ctx = new AudioContext(); } catch { return null; }
    }
    if (ctx && ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(freq, dur = 0.09, type = "triangle", gainPeak = 0.09, slideTo = null) {
    const c = ensure();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + dur);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(gainPeak, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  return {
    get muted() { return muted; },
    setMuted(v) { muted = !!v; },
    pop: () => tone(520 + Math.random() * 240, 0.07, "triangle", 0.07, 780),
    sweep: () => tone(220, 0.09, "sine", 0.08, 420),
    hit: (n = 0) => tone(330 * Math.pow(1.06, n % 12), 0.11, "triangle", 0.09),
    miss: () => tone(150, 0.14, "sawtooth", 0.06, 95),
    cannon: () => tone(140, 0.18, "square", 0.09, 55),
    chime: () => {
      tone(523.25, 0.12, "triangle", 0.08);
      setTimeout(() => tone(659.25, 0.12, "triangle", 0.08), 80);
      setTimeout(() => tone(783.99, 0.18, "triangle", 0.09), 160);
    },
  };
}

/* ---- Interactive New Year's Eve Confetti Banner Canvas ---- */
export function mountConfettiBanner(canvas, { onThrowCount, sound } = {}) {
  if (!canvas || typeof canvas.getContext !== "function") return { toss() {}, destroy() {} };
  const ctx = canvas.getContext("2d");
  const W = 640;
  const H = 200;
  canvas.width = W;
  canvas.height = H;

  const pieces = [];
  const floorPile = [];
  let thrown = 0;
  let sweeperX = 80;
  let sweeperDir = 1;
  let rafId = 0;
  let lastT = 0;

  function addBurst(cx, cy, count = 26) {
    const cap = REDUCED() ? Math.min(count, 8) : count;
    for (let i = 0; i < cap; i++) {
      const ang = -Math.PI * (0.15 + Math.random() * 0.7);
      const spd = 70 + Math.random() * 190;
      pieces.push({
        x: cx + (Math.random() - 0.5) * 24,
        y: cy + (Math.random() - 0.5) * 12,
        vx: Math.cos(ang) * spd + (Math.random() - 0.5) * 40,
        vy: Math.sin(ang) * spd - 30,
        w: 4 + Math.floor(Math.random() * 4),
        h: 3 + Math.floor(Math.random() * 3),
        color: PALETTE[Math.floor(Math.random() * PALETTE.length)],
        spin: Math.random() * 6.28,
        vspin: (Math.random() - 0.5) * 9,
      });
    }
    while (pieces.length > 340) pieces.shift();
    thrown += cap;
    if (sound) sound.pop();
    if (typeof onThrowCount === "function") onThrowCount(thrown);
  }

  // Gentle opening sprinkle
  addBurst(W * 0.5, 48, REDUCED() ? 8 : 22);
  thrown = 0;

  function drawSkyline() {
    ctx.fillStyle = "#101e45";
    ctx.fillRect(0, 0, W, H);
    // Stars
    ctx.fillStyle = "rgba(255, 246, 226, 0.45)";
    for (let i = 0; i < 24; i++) {
      ctx.fillRect(((i * 97 + 13) % (W - 20)) + 10, ((i * 53 + 7) % 80) + 8, 2, 2);
    }
    // Buildings
    const bldgs = [
      [0, 108, 68], [72, 86, 54], [130, 118, 60], [194, 76, 58],
      [256, 100, 68], [328, 70, 62], [394, 104, 56], [454, 82, 64],
      [522, 98, 60], [584, 78, 56],
    ];
    for (const [x, y, w] of bldgs) {
      ctx.fillStyle = "#1a2b5e";
      ctx.fillRect(x, y, w, H - y - 28);
      ctx.fillStyle = "#ffd166";
      for (let wy = y + 8; wy < H - 38; wy += 12) {
        for (let wx = x + 7; wx < x + w - 9; wx += 11) {
          if ((wx * 7 + wy * 13) % 5 < 2) ctx.fillRect(wx, wy, 5, 6);
        }
      }
    }
    // 2027 pixel sign
    ctx.fillStyle = "#ffb81f";
    ctx.font = "700 26px ui-monospace, Menlo, monospace";
    ctx.textAlign = "center";
    ctx.fillText("2026 → 2027", W / 2, 34);
    ctx.fillStyle = "rgba(252,244,226,0.75)";
    ctx.font = "600 12px ui-monospace, Menlo, monospace";
    ctx.fillText("TAP SKYLINE TO TOSS CONFETTI", W / 2, 52);

    // Sidewalk
    ctx.fillStyle = "#2b3963";
    ctx.fillRect(0, H - 28, W, 28);
    ctx.fillStyle = "#cfc4ac";
    ctx.fillRect(0, H - 28, W, 2);
  }

  function drawSweeper(x, dir) {
    const y = H - 56;
    // Trash-can-head Noun mini sprite
    ctx.fillStyle = "#8a95ad";
    ctx.fillRect(x - 9, y, 18, 16);
    ctx.fillStyle = "#5c667d";
    ctx.fillRect(x - 11, y - 3, 22, 4);
    // Noggles!
    ctx.fillStyle = "#c92c12";
    ctx.fillRect(x - 8, y + 5, 7, 5);
    ctx.fillRect(x + 1, y + 5, 7, 5);
    ctx.fillRect(x - 1, y + 6, 2, 2);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(x - 6, y + 6, 2, 3);
    ctx.fillRect(x + 3, y + 6, 2, 3);
    // Body
    ctx.fillStyle = "#ffb81f";
    ctx.fillRect(x - 7, y + 16, 14, 12);
    // Broom
    ctx.strokeStyle = "#c98a4a";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + dir * 4, y + 18);
    ctx.lineTo(x + dir * 18, y + 29);
    ctx.stroke();
    ctx.fillStyle = "#ffe29a";
    ctx.fillRect(x + dir * 14 - 4, y + 27, 10, 4);
  }

  function step(ts) {
    rafId = requestAnimationFrame(step);
    const dt = lastT ? Math.min(0.05, (ts - lastT) / 1000) : 0.016;
    lastT = ts;

    drawSkyline();

    // Update sweeper
    if (!REDUCED()) {
      sweeperX += sweeperDir * 44 * dt;
      if (sweeperX > W - 36) sweeperDir = -1;
      if (sweeperX < 36) sweeperDir = 1;
    }

    // Update confetti pieces
    for (let i = pieces.length - 1; i >= 0; i--) {
      const p = pieces[i];
      p.vy += 210 * dt;
      p.vx *= 0.99;
      p.x += (p.vx + Math.sin(p.spin) * 18) * dt;
      p.y += p.vy * dt;
      p.spin += p.vspin * dt;
      if (p.y >= H - 24) {
        floorPile.push({ x: Math.max(4, Math.min(W - 6, p.x)), y: H - 24 + Math.random() * 14, c: p.color });
        while (floorPile.length > 260) floorPile.shift();
        pieces.splice(i, 1);
      }
    }

    // Sweeper clears floor pile nearby
    for (let i = floorPile.length - 1; i >= 0; i--) {
      if (Math.abs(floorPile[i].x - sweeperX) < 22) floorPile.splice(i, 1);
    }

    for (const f of floorPile) {
      ctx.fillStyle = f.c;
      ctx.fillRect(f.x, f.y, 4, 2);
    }
    drawSweeper(sweeperX, sweeperDir);
    for (const p of pieces) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.spin);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }
  }

  function handlePointer(e) {
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * W;
    const y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * H;
    addBurst(x, y, 28);
  }

  canvas.addEventListener("pointerdown", handlePointer);
  if (typeof requestAnimationFrame === "function") rafId = requestAnimationFrame(step);
  else drawSkyline();

  return {
    toss(count = 32) {
      addBurst(120 + Math.random() * (W - 240), 54 + Math.random() * 44, count);
    },
    getCount: () => thrown,
    destroy() {
      if (typeof cancelAnimationFrame === "function") cancelAnimationFrame(rafId);
      canvas.removeEventListener("pointerdown", handlePointer);
    },
  };
}

/* ============================================================================
   ARCADE ENGINE: 4 Playable Games (2 Open + 2 Solana CONFETTI Holder Vault)
   ============================================================================ */
export const GAMES_CATALOG = Object.freeze([
  {
    id: "sweep",
    title: "Sweep the Sidewalk",
    subtitle: "Open for everyone · 45s shift",
    vault: false,
    controls: "Move with ←/→, A/D, or drag. Tap or Space to swing your broom.",
    about: "Catch falling paper confetti and golden 2027 chads before Times Square overflows.",
  },
  {
    id: "midnights",
    title: "Midnight Countdown Catch",
    subtitle: "Open for everyone · 37 time zones",
    vault: false,
    controls: "Tap the 4 city lanes or press D · F · J · K (or 1–4) as chimes cross the gold bar.",
    about: "Light up Kiritimati, Tokyo, Paris, London, New York & El Segundo on the beat.",
  },
  {
    id: "cannon",
    title: "Billion-Piece Confetti Cannon",
    subtitle: "Solana CONFETTI Holder Vault · 10 volleys",
    vault: true,
    controls: "Aim with mouse/touch or ↑/↓. Click or press Space to fire across the wind.",
    about: "Blanket moving parade crowds & hit the descending Graduation Cap — avoid Glitter Clouds!",
  },
  {
    id: "crew-shift",
    title: "Confetti Crew Night Shift",
    subtitle: "Solana CONFETTI Holder Vault · Sort + Trivia",
    vault: true,
    controls: "Paper Chad = ←/A · Italian Almond = →/D · Zap Glitter = Space/↑ (or tap buttons below).",
    about: "Run the midnight conveyor belt and answer real double-sourced Confetti Research lightning rounds.",
  },
]);

export function createArcadeEngine(stageEl, { isHolderVerified, getHolderState, onScoreReady, sound } = {}) {
  const sfx = sound || createSound();
  let activeCleanup = null;
  let activeGameId = null;

  function stopCurrent() {
    if (typeof activeCleanup === "function") {
      activeCleanup();
      activeCleanup = null;
    }
    activeGameId = null;
  }

  function renderLockedScreen(meta) {
    stopCurrent();
    stageEl.textContent = "";
    const box = el("div", "oc-game-locked");
    box.append(el("span", "oc-pill oc-pill-warn", "🔒 SOLANA CONFETTI HOLDER VAULT"));
    box.append(el("h3", "", meta.title));
    box.append(el("p", "oc-micro", meta.about));
    box.append(
      el(
        "p",
        "oc-micro oc-muted",
        "This special game opens when you verify at least 1 CONFETTI (FGynw1…7GpR) in your Office Cast Solana pocket wallet or a connected Solana wallet (Phantom, Backpack, Solflare). Checking is free and signs a plain message—never a transaction."
      )
    );
    stageEl.append(box);
  }

  function renderResultOverlay(parent, { game, title, score, detail, holder, onReplay }) {
    const ov = el("div", "oc-game-over");
    ov.append(el("p", "oc-kicker", holder ? "CONFETTI HOLDER SHIFT COMPLETE" : "SHIFT COMPLETE"));
    ov.append(el("h3", "", `${title}: ${score.toLocaleString("en-US")} pts`));
    ov.append(el("p", "oc-micro", detail));
    const row = el("div", "oc-frame-actions");
    const again = el("button", "oc-btn oc-btn-plain oc-btn-sm", "play again");
    again.type = "button";
    again.addEventListener("click", onReplay);
    const share = el("button", "oc-btn oc-btn-sun oc-btn-sm", "stamp signed score to /confetti →");
    share.type = "button";
    share.addEventListener("click", () => {
      if (typeof onScoreReady === "function") {
        const hs = typeof getHolderState === "function" ? getHolderState() : null;
        onScoreReady({
          game,
          score,
          label: title,
          detail,
          holder: !!(holder && hs?.eligible && hs?.sigVerified),
        });
      }
    });
    row.append(again, share);
    ov.append(row);
    parent.append(ov);
  }

  function launch(gameId) {
    const meta = GAMES_CATALOG.find((g) => g.id === gameId);
    if (!meta) return { ok: false, reason: "unknown-game" };

    if (isVaultGame(gameId)) {
      const ok = typeof isHolderVerified === "function" && isHolderVerified();
      if (!ok) {
        renderLockedScreen(meta);
        return { ok: false, reason: "confetti-required" };
      }
    }

    stopCurrent();
    activeGameId = gameId;
    stageEl.textContent = "";

    if (gameId === "sweep") activeCleanup = mountSweepGame(stageEl, meta, sfx, renderResultOverlay, () => launch("sweep"));
    else if (gameId === "midnights") activeCleanup = mountMidnightsGame(stageEl, meta, sfx, renderResultOverlay, () => launch("midnights"));
    else if (gameId === "cannon") activeCleanup = mountCannonGame(stageEl, meta, sfx, getHolderState, renderResultOverlay, () => launch("cannon"));
    else if (gameId === "crew-shift") activeCleanup = mountCrewShiftGame(stageEl, meta, sfx, renderResultOverlay, () => launch("crew-shift"));

    return { ok: true, game: gameId };
  }

  return {
    launch,
    stop: stopCurrent,
    getActiveGame: () => activeGameId,
  };
}

/* ---- GAME 1: Sweep the Sidewalk (Open) ---- */
function mountSweepGame(stageEl, meta, sfx, renderResultOverlay, replay) {
  const wrap = el("div", "oc-game-wrap");
  const hud = el("div", "oc-game-hud");
  const hudScore = el("strong", "", "0 pts");
  const hudCombo = el("span", "oc-pill", "combo ×1");
  const hudTime = el("span", "oc-mono", "45s");
  hud.append(hudScore, hudCombo, hudTime);

  const canvas = document.createElement("canvas");
  canvas.className = "oc-game-canvas oc-canvas-drag";
  const W = 600;
  const H = 340;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");

  const tip = el("p", "oc-micro oc-muted", meta.controls);
  wrap.append(hud, canvas, tip);
  stageEl.append(wrap);

  let playerX = W / 2;
  let keys = { left: false, right: false };
  let swing = 0;
  let score = 0;
  let swept = 0;
  let combo = 1;
  let maxCombo = 1;
  let timeLeft = 45;
  let wind = 0;
  let windTimer = 3;
  let spawnTimer = 0.2;
  let over = false;
  let raf = 0;
  let last = 0;

  const drops = [];
  const sparks = [];

  function triggerSwing() {
    if (over) return;
    swing = 0.22;
    sfx.sweep();
    let hitAny = false;
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i];
      if (Math.hypot(d.x - playerX, d.y - (H - 54)) < 68) {
        hitAny = true;
        swept++;
        const pts = d.gold ? 45 * combo : 12 * combo;
        score += pts;
        if (d.gold) {
          combo = Math.min(8, combo + 1);
          maxCombo = Math.max(maxCombo, combo);
          wind *= 0.2;
          sfx.chime();
        } else {
          sfx.pop();
        }
        for (let k = 0; k < 6; k++) {
          sparks.push({ x: d.x, y: d.y, vx: (Math.random() - 0.5) * 140, vy: -40 - Math.random() * 90, life: 0.4, c: d.c });
        }
        drops.splice(i, 1);
      }
    }
    if (!hitAny && combo > 1) combo = Math.max(1, combo - 1);
  }

  function onKeyDown(e) {
    if (over || isTypingTarget(e?.target)) return;
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") keys.left = true;
    else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") keys.right = true;
    else if (e.key === " " || e.key === "ArrowUp") {
      e.preventDefault();
      triggerSwing();
    }
  }
  function onKeyUp(e) {
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") keys.left = false;
    else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") keys.right = false;
  }
  function onPointerMove(e) {
    const r = canvas.getBoundingClientRect();
    playerX = Math.max(28, Math.min(W - 28, ((e.clientX - r.left) / Math.max(1, r.width)) * W));
  }
  function onPointerDown(e) {
    onPointerMove(e);
    triggerSwing();
  }

  const win = typeof window !== "undefined" ? window : null;
  function detachInputs() {
    win?.removeEventListener("keydown", onKeyDown);
    win?.removeEventListener("keyup", onKeyUp);
    canvas.removeEventListener("pointermove", onPointerMove);
    canvas.removeEventListener("pointerdown", onPointerDown);
  }
  win?.addEventListener("keydown", onKeyDown);
  win?.addEventListener("keyup", onKeyUp);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerdown", onPointerDown);

  function frame(ts) {
    if (over) return;
    raf = requestAnimationFrame(frame);
    const dt = last ? Math.min(0.05, (ts - last) / 1000) : 0.016;
    last = ts;

    timeLeft -= dt;
    if (timeLeft <= 0) {
      timeLeft = 0;
      over = true;
      detachInputs();
      hudTime.textContent = "0s";
      sfx.chime();
      renderResultOverlay(wrap, {
        game: "sweep",
        title: meta.title,
        score,
        detail: `Swept ${swept} pieces off the sidewalk · top combo ×${maxCombo}.`,
        holder: false,
        onReplay: replay,
      });
      return;
    }

    if (keys.left) playerX -= 320 * dt;
    if (keys.right) playerX += 320 * dt;
    playerX = Math.max(28, Math.min(W - 28, playerX));
    if (swing > 0) swing -= dt;

    windTimer -= dt;
    if (windTimer <= 0) {
      wind = (Math.random() - 0.5) * 90;
      windTimer = 2.4 + Math.random() * 2;
    }

    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      const gold = Math.random() < 0.14;
      drops.push({
        x: 30 + Math.random() * (W - 60),
        y: -10,
        vy: (gold ? 115 : 80 + Math.random() * 55) * (REDUCED() ? 0.7 : 1),
        c: gold ? "#ffb81f" : PALETTE[Math.floor(Math.random() * PALETTE.length)],
        gold,
        spin: Math.random() * 6,
      });
      spawnTimer = Math.max(0.18, 0.44 - (45 - timeLeft) * 0.004);
    }

    // Auto-catch directly in bin + age ground drops
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i];
      d.x = Math.max(12, Math.min(W - 12, d.x + (wind + Math.sin(d.spin) * 28) * dt));
      d.y += d.vy * dt;
      d.spin += 4 * dt;
      if (Math.abs(d.x - playerX) < 26 && Math.abs(d.y - (H - 58)) < 24) {
        swept++;
        score += d.gold ? 40 * combo : 10 * combo;
        if (d.gold) {
          combo = Math.min(8, combo + 1);
          maxCombo = Math.max(maxCombo, combo);
          sfx.chime();
        } else {
          sfx.pop();
        }
        drops.splice(i, 1);
        continue;
      }
      if (d.y > H - 22) {
        if (combo > 1) combo = 1;
        drops.splice(i, 1);
      }
    }

    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 260 * dt;
      s.life -= dt;
      if (s.life <= 0) sparks.splice(i, 1);
    }

    // Draw scene
    ctx.fillStyle = "#141f4b";
    ctx.fillRect(0, 0, W, H);
    // Poster silhouette on brick wall
    ctx.fillStyle = "#22316b";
    ctx.fillRect(W / 2 - 70, 26, 140, 120);
    ctx.strokeStyle = "#ffb81f";
    ctx.lineWidth = 2;
    ctx.strokeRect(W / 2 - 70, 26, 140, 120);
    ctx.fillStyle = "#ffeecb";
    ctx.font = "700 16px ui-monospace, Menlo, monospace";
    ctx.textAlign = "center";
    ctx.fillText("CONFETTI · 1894", W / 2, 54);
    ctx.font = "500 11px ui-monospace, Menlo, monospace";
    ctx.fillStyle = "#8fb4ff";
    ctx.fillText(Math.abs(wind) > 20 ? (wind > 0 ? "wind →→" : "←← wind") : "calm breeze", W / 2, 74);

    // Sidewalk
    ctx.fillStyle = "#2f3d6b";
    ctx.fillRect(0, H - 32, W, 32);
    ctx.fillStyle = "#cfc4ac";
    ctx.fillRect(0, H - 32, W, 2);

    // Sweeper Noun
    const py = H - 72;
    if (swing > 0) {
      ctx.fillStyle = "rgba(255, 184, 31, 0.25)";
      ctx.beginPath();
      ctx.arc(playerX, py + 24, 58, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#9aa6bd";
    ctx.fillRect(playerX - 14, py, 28, 22);
    ctx.fillStyle = "#5f6b85";
    ctx.fillRect(playerX - 17, py - 4, 34, 5);
    ctx.fillStyle = "#c92c12";
    ctx.fillRect(playerX - 12, py + 6, 10, 7);
    ctx.fillRect(playerX + 2, py + 6, 10, 7);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(playerX - 9, py + 8, 3, 4);
    ctx.fillRect(playerX + 5, py + 8, 3, 4);
    ctx.fillStyle = "#ffb81f";
    ctx.fillRect(playerX - 11, py + 22, 22, 18);
    // Broom
    const broomOff = swing > 0 ? 34 : 18;
    ctx.strokeStyle = "#c98a4a";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(playerX + 6, py + 26);
    ctx.lineTo(playerX + broomOff, py + 42);
    ctx.stroke();
    ctx.fillStyle = "#ffe29a";
    ctx.fillRect(playerX + broomOff - 9, py + 38, 18, 6);

    // Drops
    for (const d of drops) {
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.rotate(d.spin);
      ctx.fillStyle = d.c;
      if (d.gold) {
        ctx.fillRect(-7, -7, 14, 14);
        ctx.fillStyle = "#101e45";
        ctx.font = "700 9px ui-monospace, monospace";
        ctx.textAlign = "center";
        ctx.fillText("27", 0, 3);
      } else {
        ctx.fillRect(-5, -3, 10, 6);
      }
      ctx.restore();
    }
    for (const s of sparks) {
      ctx.fillStyle = s.c;
      ctx.fillRect(s.x, s.y, 4, 4);
    }

    hudScore.textContent = `${score.toLocaleString("en-US")} pts`;
    hudCombo.textContent = `combo ×${combo}`;
    hudTime.textContent = `${Math.ceil(timeLeft)}s`;
  }

  if (typeof requestAnimationFrame === "function") raf = requestAnimationFrame(frame);

  return () => {
    over = true;
    if (typeof cancelAnimationFrame === "function") cancelAnimationFrame(raf);
    detachInputs();
  };
}

/* ---- GAME 2: Midnight Countdown Catch (Open · 4-lane rhythm across 37 midnights) ---- */
const CITIES = ["Kiritimati", "Auckland", "Sydney", "Tokyo", "Shanghai", "Delhi", "Dubai", "Paris", "London", "São Paulo", "New York", "El Segundo", "Honolulu"];

function mountMidnightsGame(stageEl, meta, sfx, renderResultOverlay, replay) {
  const wrap = el("div", "oc-game-wrap");
  const hud = el("div", "oc-game-hud");
  const hudScore = el("strong", "", "0 pts");
  const hudCity = el("span", "oc-pill", "Kiritimati → 2027");
  const hudTime = el("span", "oc-mono", "45s");
  hud.append(hudScore, hudCity, hudTime);

  const canvas = document.createElement("canvas");
  canvas.className = "oc-game-canvas";
  const W = 600;
  const H = 340;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");

  const padRow = el("div", "oc-game-pads");
  const LANE_KEYS = ["D", "F", "J", "K"];
  const LANE_COLORS = ["#ffb81f", "#79d3bd", "#8fb4ff", "#ff7a60"];
  const laneFlash = [0, 0, 0, 0];

  let score = 0;
  let perfects = 0;
  let streak = 0;
  let cityIdx = 0;
  let timeLeft = 45;
  let spawnT = 0.35;
  let over = false;
  let raf = 0;
  let last = 0;
  const notes = [];
  const bursts = [];
  const HIT_Y = H - 58;

  function triggerLane(lane) {
    if (over) return;
    laneFlash[lane] = 0.16;
    let bestIdx = -1;
    let bestDist = 42;
    for (let i = 0; i < notes.length; i++) {
      if (notes[i].lane !== lane) continue;
      const dist = Math.abs(notes[i].y - HIT_Y);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    }
    if (bestIdx >= 0) {
      const hit = notes.splice(bestIdx, 1)[0];
      const perfect = bestDist < 17;
      streak++;
      if (perfect) perfects++;
      score += (perfect ? 50 : 25) * Math.min(5, 1 + Math.floor(streak / 5));
      cityIdx = Math.min(CITIES.length - 1, Math.floor(perfects / 2));
      sfx.hit(lane * 3 + (perfect ? 4 : 0));
      const lx = (lane + 0.5) * (W / 4);
      for (let k = 0; k < (perfect ? 12 : 6); k++) {
        bursts.push({ x: lx, y: HIT_Y, vx: (Math.random() - 0.5) * 180, vy: -40 - Math.random() * 140, life: 0.45, c: LANE_COLORS[lane] });
      }
      if (hit.grape) score += 30;
    } else {
      streak = 0;
      sfx.miss();
    }
  }

  LANE_KEYS.forEach((k, idx) => {
    const b = el("button", "oc-btn oc-btn-plain oc-btn-sm", `${k} · lane ${idx + 1}`);
    b.type = "button";
    b.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      triggerLane(idx);
    });
    padRow.append(b);
  });

  wrap.append(hud, canvas, padRow, el("p", "oc-micro oc-muted", meta.controls));
  stageEl.append(wrap);

  function onKeyDown(e) {
    if (over || isTypingTarget(e?.target)) return;
    const k = e.key.toLowerCase();
    const map = { d: 0, "1": 0, f: 1, "2": 1, j: 2, "3": 2, k: 3, "4": 3 };
    if (k in map) {
      e.preventDefault();
      triggerLane(map[k]);
    }
  }
  function onPointerDown(e) {
    const r = canvas.getBoundingClientRect();
    const lane = Math.max(0, Math.min(3, Math.floor(((e.clientX - r.left) / Math.max(1, r.width)) * 4)));
    triggerLane(lane);
  }

  const win = typeof window !== "undefined" ? window : null;
  function detachInputs() {
    win?.removeEventListener("keydown", onKeyDown);
    canvas.removeEventListener("pointerdown", onPointerDown);
  }
  win?.addEventListener("keydown", onKeyDown);
  canvas.addEventListener("pointerdown", onPointerDown);

  function frame(ts) {
    if (over) return;
    raf = requestAnimationFrame(frame);
    const dt = last ? Math.min(0.05, (ts - last) / 1000) : 0.016;
    last = ts;

    timeLeft -= dt;
    if (timeLeft <= 0) {
      timeLeft = 0;
      over = true;
      detachInputs();
      hudTime.textContent = "0s";
      sfx.chime();
      renderResultOverlay(wrap, {
        game: "midnights",
        title: meta.title,
        score,
        detail: `${perfects} perfect midnight chimes · reached ${CITIES[cityIdx]}!`,
        holder: false,
        onReplay: replay,
      });
      return;
    }

    spawnT -= dt;
    if (spawnT <= 0) {
      notes.push({
        lane: Math.floor(Math.random() * 4),
        y: -16,
        speed: (145 + (45 - timeLeft) * 2.2) * (REDUCED() ? 0.72 : 1),
        grape: Math.random() < 0.18,
      });
      spawnT = Math.max(0.28, 0.56 - (45 - timeLeft) * 0.005);
    }

    for (let i = notes.length - 1; i >= 0; i--) {
      notes[i].y += notes[i].speed * dt;
      if (notes[i].y > H + 12) {
        streak = 0;
        notes.splice(i, 1);
      }
    }
    for (let i = 0; i < 4; i++) if (laneFlash[i] > 0) laneFlash[i] -= dt;
    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vy += 260 * dt;
      b.life -= dt;
      if (b.life <= 0) bursts.splice(i, 1);
    }

    ctx.fillStyle = "#0f193b";
    ctx.fillRect(0, 0, W, H);
    const laneW = W / 4;
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = laneFlash[i] > 0 ? "rgba(255, 184, 31, 0.18)" : i % 2 ? "rgba(255,255,255,0.03)" : "transparent";
      ctx.fillRect(i * laneW, 0, laneW, H);
      ctx.strokeStyle = "rgba(255,255,255,0.08)";
      ctx.beginPath();
      ctx.moveTo(i * laneW, 0);
      ctx.lineTo(i * laneW, H);
      ctx.stroke();

      ctx.fillStyle = "rgba(255,255,255,0.45)";
      ctx.font = "700 13px ui-monospace, monospace";
      ctx.textAlign = "center";
      ctx.fillText(LANE_KEYS[i], (i + 0.5) * laneW, H - 16);
    }

    // Golden midnight line
    ctx.fillStyle = "#ffb81f";
    ctx.fillRect(0, HIT_Y - 3, W, 6);

    for (const n of notes) {
      const cx = (n.lane + 0.5) * laneW;
      ctx.fillStyle = n.grape ? "#94c04e" : LANE_COLORS[n.lane];
      ctx.fillRect(cx - 26, n.y - 10, 52, 20);
      ctx.fillStyle = "#101e45";
      ctx.font = "700 11px ui-monospace, monospace";
      ctx.textAlign = "center";
      ctx.fillText(n.grape ? "GRAPE" : "00:00", cx, n.y + 4);
    }
    for (const b of bursts) {
      ctx.fillStyle = b.c;
      ctx.fillRect(b.x, b.y, 4, 4);
    }

    hudScore.textContent = `${score.toLocaleString("en-US")} pts`;
    hudCity.textContent = `${CITIES[cityIdx]} · streak ${streak}`;
    hudTime.textContent = `${Math.ceil(timeLeft)}s`;
  }

  if (typeof requestAnimationFrame === "function") raf = requestAnimationFrame(frame);

  return () => {
    over = true;
    if (typeof cancelAnimationFrame === "function") cancelAnimationFrame(raf);
    detachInputs();
  };
}

/* ---- GAME 3: Billion-Piece Confetti Cannon (Solana CONFETTI Holder Vault!) ---- */
function mountCannonGame(stageEl, meta, sfx, getHolderState, renderResultOverlay, replay) {
  const wrap = el("div", "oc-game-wrap");
  const hs = typeof getHolderState === "function" ? getHolderState() : null;
  const hud = el("div", "oc-game-hud");
  const hudScore = el("strong", "", "0 pts");
  const hudShots = el("span", "oc-pill oc-pill-ok", `10 volleys · ${hs?.tier?.label || "CONFETTI Holder"}`);
  const hudWind = el("span", "oc-mono", "wind 0");
  hud.append(hudScore, hudShots, hudWind);

  // Holder Cannon style selector
  const loadRow = el("div", "oc-game-pads");
  let loadKind = "times-square";
  const LOADS = [
    ["silkworm", "Silkworm 1875 (wide drift)"],
    ["ticker", "Ticker-Tape 1886 (fast stream)"],
    ["times-square", "45-lb Box (big burst)"],
  ];
  LOADS.forEach(([id, label]) => {
    const b = el("button", "oc-chip", label);
    b.type = "button";
    b.setAttribute("aria-pressed", id === loadKind ? "true" : "false");
    b.addEventListener("click", () => {
      loadKind = id;
      for (const x of loadRow.querySelectorAll("button")) x.setAttribute("aria-pressed", x === b ? "true" : "false");
    });
    loadRow.append(b);
  });

  const canvas = document.createElement("canvas");
  canvas.className = "oc-game-canvas oc-canvas-drag";
  const W = 600;
  const H = 340;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");

  wrap.append(hud, loadRow, canvas, el("p", "oc-micro oc-muted", meta.controls));
  stageEl.append(wrap);

  let angle = -0.75;
  let shotsLeft = 10;
  let score = 0;
  let crowdHits = 0;
  let capHits = 0;
  let wind = 18;
  let over = false;
  let raf = 0;
  let last = 0;

  const particles = [];
  const crowd = { x: 380, w: 112, vx: 65 };
  const cap = { x: 320, y: 74, vx: -52, hit: false };
  const glitter = { x: 260, y: 155, vx: 78 };

  function fireCannon() {
    if (over || shotsLeft <= 0) return;
    shotsLeft--;
    sfx.cannon();
    const count = loadKind === "times-square" ? 26 : loadKind === "silkworm" ? 22 : 16;
    const baseSpd = loadKind === "ticker" ? 390 : loadKind === "silkworm" ? 290 : 340;
    const spread = loadKind === "silkworm" ? 0.34 : loadKind === "ticker" ? 0.14 : 0.24;
    for (let i = 0; i < count; i++) {
      const a = angle + (Math.random() - 0.5) * spread;
      const sp = baseSpd * (0.85 + Math.random() * 0.3);
      particles.push({
        x: 56 + Math.cos(angle) * 28,
        y: H - 54 + Math.sin(angle) * 28,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        c: PALETTE[i % PALETTE.length],
        alive: true,
        glittered: false,
      });
    }
    wind = Math.round((Math.random() - 0.5) * 90);
    hudShots.textContent = `${shotsLeft} volleys left`;
  }

  function aimFromPointer(e) {
    const r = canvas.getBoundingClientRect();
    const px = ((e.clientX - r.left) / Math.max(1, r.width)) * W;
    const py = ((e.clientY - r.top) / Math.max(1, r.height)) * H;
    angle = Math.max(-1.35, Math.min(-0.18, Math.atan2(py - (H - 54), Math.max(20, px - 56))));
  }

  function onKeyDown(e) {
    if (over || isTypingTarget(e?.target)) return;
    if (e.key === "ArrowUp" || e.key === "w") { e.preventDefault(); angle = Math.max(-1.35, angle - 0.08); }
    else if (e.key === "ArrowDown" || e.key === "s") { e.preventDefault(); angle = Math.min(-0.18, angle + 0.08); }
    else if (e.key === " ") { e.preventDefault(); fireCannon(); }
  }
  function onPointerDown(e) {
    aimFromPointer(e);
    fireCannon();
  }

  const win = typeof window !== "undefined" ? window : null;
  function detachInputs() {
    win?.removeEventListener("keydown", onKeyDown);
    canvas.removeEventListener("pointermove", aimFromPointer);
    canvas.removeEventListener("pointerdown", onPointerDown);
  }
  win?.addEventListener("keydown", onKeyDown);
  canvas.addEventListener("pointermove", aimFromPointer);
  canvas.addEventListener("pointerdown", onPointerDown);

  function frame(ts) {
    if (over) return;
    raf = requestAnimationFrame(frame);
    const dt = last ? Math.min(0.05, (ts - last) / 1000) : 0.016;
    last = ts;

    // Move targets
    const slow = REDUCED() ? 0.65 : 1;
    crowd.x += crowd.vx * dt * slow;
    if (crowd.x < 170 || crowd.x + crowd.w > W - 16) crowd.vx *= -1;
    cap.x += cap.vx * dt * slow;
    if (cap.x < 180 || cap.x > W - 50) cap.vx *= -1;
    glitter.x += glitter.vx * dt * slow;
    if (glitter.x < 140 || glitter.x > W - 80) glitter.vx *= -1;

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.vx += wind * 0.55 * dt;
      p.vy += 240 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      // Glitter cloud zaps confetti!
      if (!p.glittered && Math.hypot(p.x - glitter.x, p.y - glitter.y) < 28) {
        p.glittered = true;
        score = Math.max(0, score - 5);
        sfx.miss();
        particles.splice(i, 1);
        continue;
      }
      // Graduation Cap bonus!
      if (Math.abs(p.x - cap.x) < 24 && Math.abs(p.y - cap.y) < 18) {
        score += 40;
        capHits++;
        sfx.chime();
        particles.splice(i, 1);
        continue;
      }
      // Parade crowd landing
      if (p.y >= H - 34) {
        if (p.x >= crowd.x && p.x <= crowd.x + crowd.w) {
          score += 20;
          crowdHits++;
          sfx.pop();
        }
        particles.splice(i, 1);
      } else if (p.x < -20 || p.x > W + 20) {
        particles.splice(i, 1);
      }
    }

    if (shotsLeft === 0 && particles.length === 0) {
      over = true;
      detachInputs();
      sfx.chime();
      renderResultOverlay(wrap, {
        game: "cannon",
        title: meta.title,
        score,
        detail: `10 holder volleys · ${crowdHits} parade hits · ${capHits} graduation cap bonuses.`,
        holder: true,
        onReplay: replay,
      });
      return;
    }

    // Draw
    ctx.fillStyle = "#101b41";
    ctx.fillRect(0, 0, W, H);
    // Rooftop ledge
    ctx.fillStyle = "#29396b";
    ctx.fillRect(0, H - 56, 86, 56);
    // Avenue
    ctx.fillStyle = "#222e54";
    ctx.fillRect(86, H - 34, W - 86, 34);

    // Crowd zone
    ctx.fillStyle = "#0e7a52";
    ctx.fillRect(crowd.x, H - 36, crowd.w, 12);
    ctx.fillStyle = "#fffdf7";
    ctx.font = "700 11px ui-monospace, monospace";
    ctx.textAlign = "center";
    ctx.fillText("PARADE CROWD +20", crowd.x + crowd.w / 2, H - 12);

    // Descending Graduation Cap target
    ctx.strokeStyle = "rgba(255,246,226,0.4)";
    ctx.beginPath();
    ctx.moveTo(cap.x, 0);
    ctx.lineTo(cap.x, cap.y - 10);
    ctx.stroke();
    ctx.fillStyle = "#ffb81f";
    ctx.fillRect(cap.x - 18, cap.y - 6, 36, 8);
    ctx.fillStyle = "#101e45";
    ctx.fillRect(cap.x - 11, cap.y + 2, 22, 8);
    ctx.fillStyle = "#ffeecb";
    ctx.fillText("GRAD CAP +40", cap.x, cap.y - 14);

    // Glitter hazard cloud
    ctx.fillStyle = "rgba(255, 122, 96, 0.25)";
    ctx.beginPath();
    ctx.arc(glitter.x, glitter.y, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#ff7a60";
    ctx.stroke();
    ctx.fillStyle = "#ff9fb0";
    ctx.fillText("NO GLITTER", glitter.x, glitter.y + 4);

    // Cannon barrel
    ctx.save();
    ctx.translate(56, H - 54);
    ctx.rotate(angle);
    ctx.fillStyle = "#ffb81f";
    ctx.fillRect(-6, -9, 36, 18);
    ctx.fillStyle = "#c92c12";
    ctx.fillRect(24, -11, 8, 22);
    ctx.restore();

    for (const p of particles) {
      ctx.fillStyle = p.c;
      ctx.fillRect(p.x - 3, p.y - 2, 6, 4);
    }

    hudScore.textContent = `${score.toLocaleString("en-US")} pts`;
    hudWind.textContent = wind === 0 ? "calm" : wind > 0 ? `wind → ${wind}` : `wind ← ${Math.abs(wind)}`;
  }

  if (typeof requestAnimationFrame === "function") raf = requestAnimationFrame(frame);

  return () => {
    over = true;
    if (typeof cancelAnimationFrame === "function") cancelAnimationFrame(raf);
    detachInputs();
  };
}

/* ---- GAME 4: Confetti Crew Night Shift (Solana CONFETTI Holder Vault · Sort + Research Trivia!) ---- */
function mountCrewShiftGame(stageEl, meta, sfx, renderResultOverlay, replay) {
  const wrap = el("div", "oc-game-wrap");
  const hud = el("div", "oc-game-hud");
  const hudScore = el("strong", "", "0 pts");
  const hudLives = el("span", "oc-pill oc-pill-ok", "♥♥♥ · ×1");
  const hudTime = el("span", "oc-mono", "50s");
  hud.append(hudScore, hudLives, hudTime);

  const stageBox = el("div", "oc-crew-stage");
  const itemCard = el("div", "oc-crew-belt");
  const itemBadge = el("span", "oc-pill", "CONVEYOR BELT");
  const itemIcon = el("div", "oc-crew-item", "●");
  const itemName = el("h3", "", "Get ready…");
  const itemHint = el("p", "oc-micro oc-muted", "Sort Paper Chads left, Italian Almonds right, Zap Glitter!");
  itemCard.append(itemBadge, itemIcon, itemName, itemHint);
  stageBox.append(itemCard);

  const triviaBox = el("div", "oc-crew-trivia");
  triviaBox.hidden = true;
  stageBox.append(triviaBox);

  const controls = el("div", "oc-game-pads");
  const btnChad = el("button", "oc-btn oc-btn-sun oc-btn-sm", "← Paper Chad (A)");
  const btnZap = el("button", "oc-btn oc-btn-plain oc-btn-sm", "↑ Zap Glitter (Space)");
  const btnAlmond = el("button", "oc-btn oc-btn-sun oc-btn-sm", "Italian Almond (D) →");
  btnChad.type = btnZap.type = btnAlmond.type = "button";
  controls.append(btnChad, btnZap, btnAlmond);

  wrap.append(hud, stageBox, controls, el("p", "oc-micro oc-muted", meta.controls));
  stageEl.append(wrap);

  const KINDS = [
    { id: "chad", symbol: "◉", label: "Punched Paper Chad", sub: "1886 hole-punch paper circle" },
    { id: "almond", symbol: "⬭", label: "Italian Sugar Almond", sub: "Traditional wedding confetti" },
    { id: "glitter", symbol: "✦", label: "Micro-Glitter Clump", sub: "Crew #18 rule: NO GLITTER!" },
  ];

  let score = 0;
  let sorted = 0;
  let lives = 3;
  let mult = 1;
  let triviaRight = 0;
  let triviaAsked = 0;
  let timeLeft = 50;
  let inTrivia = false;
  let over = false;
  let current = null;
  let deckIdx = 0;
  const deck = [...CONFETTI_RESEARCH].sort(() => Math.random() - 0.5);

  function updateHud() {
    hudScore.textContent = `${score.toLocaleString("en-US")} pts`;
    hudLives.textContent = `${"♥".repeat(Math.max(0, lives))}${"♡".repeat(Math.max(0, 3 - lives))} · ×${mult}`;
    hudTime.textContent = `${Math.max(0, Math.ceil(timeLeft))}s`;
  }

  const win = typeof window !== "undefined" ? window : null;
  function finish() {
    if (over) return;
    over = true;
    clearInterval(timer);
    win?.removeEventListener("keydown", onKeyDown);
    sfx.chime();
    renderResultOverlay(wrap, {
      game: "crew-shift",
      title: meta.title,
      score,
      detail: `Sorted ${sorted} belt pieces · ${triviaRight}/${triviaAsked} Confetti Research facts right.`,
      holder: true,
      onReplay: replay,
    });
  }

  function nextBeltItem() {
    current = KINDS[Math.floor(Math.random() * KINDS.length)];
    itemBadge.textContent = `BELT #${sorted + 1}`;
    itemIcon.textContent = current.symbol;
    itemIcon.dataset.kind = current.id;
    itemName.textContent = current.label;
    itemHint.textContent = current.sub;
    itemCard.hidden = false;
    triviaBox.hidden = true;
    inTrivia = false;
  }

  function openTrivia() {
    const q = deck[deckIdx % deck.length];
    deckIdx++;
    triviaAsked++;
    inTrivia = true;
    itemCard.hidden = true;
    triviaBox.hidden = false;
    triviaBox.textContent = "";
    triviaBox.append(el("span", "oc-pill oc-pill-ok", `CREW RESEARCH BLITZ · ${q.year.toUpperCase()}`));
    triviaBox.append(el("h3", "", q.question));
    const opts = q.options.map((text, idx) => ({ text, correct: idx === q.answer })).sort(() => Math.random() - 0.5);
    const list = el("div", "oc-stack-sm");
    for (const opt of opts) {
      const b = el("button", "oc-btn oc-btn-plain oc-btn-sm", opt.text);
      b.type = "button";
      b.addEventListener("click", () => {
        if (opt.correct) {
          triviaRight++;
          mult = Math.min(4, mult + 1);
          score += 250;
          sfx.chime();
        } else {
          mult = 1;
          sfx.miss();
        }
        updateHud();
        nextBeltItem();
      });
      list.append(b);
    }
    triviaBox.append(list, el("p", "oc-micro oc-muted", q.crewNote));
  }

  function choose(kind) {
    if (over || inTrivia || !current) return;
    if (kind === current.id) {
      sorted++;
      score += 35 * mult;
      sfx.pop();
      updateHud();
      if (sorted % 7 === 0) openTrivia();
      else nextBeltItem();
    } else {
      lives--;
      mult = 1;
      sfx.miss();
      updateHud();
      if (lives <= 0) finish();
      else nextBeltItem();
    }
  }

  btnChad.addEventListener("click", () => choose("chad"));
  btnZap.addEventListener("click", () => choose("glitter"));
  btnAlmond.addEventListener("click", () => choose("almond"));

  function onKeyDown(e) {
    if (over || inTrivia || isTypingTarget(e?.target)) return;
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") { e.preventDefault(); choose("chad"); }
    else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") { e.preventDefault(); choose("almond"); }
    else if (e.key === " " || e.key === "ArrowUp") { e.preventDefault(); choose("glitter"); }
  }
  win?.addEventListener("keydown", onKeyDown);

  nextBeltItem();
  updateHud();
  const timer = setInterval(() => {
    if (over) return;
    if (!inTrivia) timeLeft -= 1;
    updateHud();
    if (timeLeft <= 0) finish();
  }, 1000);

  return () => {
    over = true;
    clearInterval(timer);
    win?.removeEventListener("keydown", onKeyDown);
  };
}
