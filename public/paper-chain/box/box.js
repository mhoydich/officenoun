/* The paper chain music box.
 * Notes, chords, colors, sound synthesis, and POST refusals are copied verbatim
 * from ../chain.js so chain.js stays untouched and every strip plays the exact
 * same tune on both pages.
 */
(() => {
  const API = "https://pointcast.xyz/api/paper-chain";
  const $ = (id) => document.getElementById(id);

  // ---- Copied from public/paper-chain/chain.js (keep identical) ----
  const INKS = [
    ["#ff5f3f", "#13204d"],
    ["#ffb81f", "#13204d"],
    ["#79d3bd", "#13204d"],
    ["#8fb4ff", "#13204d"],
    ["#ff9fb0", "#13204d"],
    ["#c92c12", "#fff6e2"],
    ["#b79bff", "#13204d"],
    ["#33488f", "#fff6e2"]
  ];
  const CHORDS = [
    [48, 55, 59, 64],
    [53, 57, 60, 64],
    [55, 59, 62, 65],
    [45, 55, 60, 64],
    [50, 57, 60, 65],
    [52, 59, 62, 67],
    [48, 57, 62, 64],
    [43, 55, 59, 64]
  ];
  const SCALE = [55, 57, 60, 62, 64, 67, 69, 72, 74, 76, 79, 81];
  const STEP = 0.27;
  const BAR = STEP * 8;
  const WHY = {
    name: "Put a name on it. Anything, up to 24 letters.",
    line: "Say something, up to 70 letters.",
    words: "Not that one. No links, no addresses and nothing for sale, please.",
    slow: "That’s five from you today. There’s glue again tomorrow."
  };

  function bar(print) {
    const two = (i) => parseInt(print.slice(i * 2, i * 2 + 2), 16);
    const k = two(0) % 8;
    const notes = [];
    let at = 4 + (k % 4);
    for (let i = 0; i < 8; i++) {
      const b = two(i + 1);
      const rest = i > 0 && b % 16 > 11;
      at += i ? ((b >> 4) % 7) - 3 : ((b >> 4) % 3) - 1;
      if (at < 0) at = -at;
      if (at > 11) at = 22 - at;
      if (!rest) {
        notes.push({ step: i, midi: SCALE[at], row: at, loud: i % 4 === 0 ? 1 : 0.62 + (b % 4) * 0.08 });
      }
    }
    return { chord: CHORDS[k], notes };
  }

  function stripColors(print) {
    const b0 = parseInt(print.slice(0, 2), 16) || 0;
    const b1 = parseInt(print.slice(2, 4), 16) || 0;
    return {
      ink: INKS[b0 % 8],
      ring: INKS[((b1 % 7) + b0 + 1) % 8][0]
    };
  }

  function strike(a, out, midi, t, loud, dur) {
    const f = 440 * Math.pow(2, (midi - 69) / 12);
    for (const [h, g, d] of [[1, 1, dur], [2, 0.22, dur * 0.5], [4.02, 0.1, 0.09]]) {
      const o = a.createOscillator();
      const v = a.createGain();
      o.frequency.value = f * h;
      v.gain.setValueAtTime(0, t);
      v.gain.linearRampToValueAtTime(loud * g, t + 0.006);
      v.gain.exponentialRampToValueAtTime(0.0004, t + d);
      o.connect(v).connect(out);
      o.start(t);
      o.stop(t + d + 0.02);
    }
  }
  // ---- End copied block ----

  // Genesis strip fallback when offline so the music box is still a nice picture & playable.
  const FALLBACK_STRIP = {
    n: 0,
    at: 1798136100,
    name: "the office",
    line: "somebody asked about blockchains, so here’s one.",
    print: "cba9500a6c653264872540411eeb0c915288ed16e41eaafd170134f085426a99",
    turned: false
  };

  // Flat midcentury palette from paper-chain-song.html
  const C = {
    cream: "#fff3dc",
    wall: "#123f3a",
    wall2: "#0d322e",
    deep: "#08231f",
    wood: "#b5452c",
    wood2: "#8d3220",
    brass: "#eab24a",
    brass2: "#c08a2b",
    ink: "#13204d",
    paper: "#fbe9c6",
    paper2: "#e8cfa0",
    turnedA: "#e9e2cf",
    turnedB: "#e1d8c0",
    turnedInk: "#6d6650",
    knob: "#ff5f3f",
    knob2: "#c92c12"
  };

  const MAX_WINDOW = 8;
  const MAX_WITH_YOURS = 9;
  const TAU = Math.PI * 2;
  const LEADER_POS = -0.42 * BAR;
  const BLANK_STOP_OFFSET = 0.475;

  const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const ease = (x) => 1 - Math.pow(1 - cl(x), 3);
  const back = (x) => {
    const t = cl(x);
    return 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);
  };
  const shade = (hex, k) =>
    "#" +
    [1, 3, 5]
      .map((i) => Math.round(cl(parseInt(hex.slice(i, i + 2), 16) * k, 0, 255)).toString(16).padStart(2, "0"))
      .join("");

  // Sanitize turned-round strips immediately on ingest so original words can never leak.
  function readStripTuple(a) {
    const turned = a[5] === 1;
    const raw = {
      n: Number(a[0]),
      at: Number(a[1]),
      name: turned ? "" : String(a[2] || ""),
      line: turned ? "" : String(a[3] || ""),
      print: String(a[4] || ""),
      turned
    };
    return enrich(raw);
  }

  function enrich(s) {
    const turned = Boolean(s.turned);
    const print = String(s.print || "").padEnd(64, "0");
    const music = bar(print);
    const col = stripColors(print);
    return {
      n: Number(s.n),
      at: Number(s.at || 0),
      name: turned ? "" : String(s.name || ""),
      line: turned ? "" : String(s.line || ""),
      print,
      turned,
      chord: music.chord,
      notes: music.notes,
      ink: turned ? [C.turnedA, C.turnedInk] : col.ink,
      ring: turned ? C.turnedB : col.ring
    };
  }

  // ---- Deterministic Whole Noun from fingerprint (head, body, glasses, accessory) ----
  const nounCache = new Map();
  let paletteCache = null;

  function getPalette() {
    if (paletteCache) return paletteCache;
    const N = globalThis.NOUNS_ALL;
    if (!N || !Array.isArray(N.palette)) return null;
    paletteCache = N.palette.map((p) => (p ? "#" + String(p).replace(/^#/, "") : ""));
    return paletteCache;
  }

  function decodeTrait(hex, ctx, pal) {
    const len = hex.length;
    const bytes = new Uint8Array(len >> 1);
    for (let i = 0; i < len; i += 2) bytes[i >> 1] = parseInt(hex.slice(i, i + 2), 16);
    const top = bytes[1];
    const right = bytes[2];
    const left = bytes[4];
    let x = left;
    let y = top;
    for (let i = 5; i < bytes.length; i += 2) {
      let run = bytes[i];
      const ci = bytes[i + 1];
      while (run-- > 0) {
        if (ci && pal[ci]) {
          ctx.fillStyle = pal[ci];
          ctx.fillRect(x, y, 1, 1);
        }
        x += 1;
        if (x >= right) {
          x = left;
          y += 1;
        }
      }
    }
  }

  function pickNounTraits(print) {
    const N = globalThis.NOUNS_ALL;
    if (!N || !N.heads || !N.bodies || !N.glasses || !N.accessories) return null;
    const hex = String(print || "").padEnd(64, "0");
    // Use bytes 9..16 (hex 18..34), distinct from music bytes 0..8, 16 bits per part.
    const headIdx = parseInt(hex.slice(18, 22), 16) % N.heads.length;
    const bodyIdx = parseInt(hex.slice(22, 26), 16) % N.bodies.length;
    const glassesIdx = parseInt(hex.slice(26, 30), 16) % N.glasses.length;
    const accIdx = parseInt(hex.slice(30, 34), 16) % N.accessories.length;
    return {
      head: N.heads[headIdx],
      body: N.bodies[bodyIdx],
      glasses: N.glasses[glassesIdx],
      accessory: N.accessories[accIdx]
    };
  }

  function nounSprite(print) {
    const key = String(print || "");
    if (nounCache.has(key)) return nounCache.get(key);
    const parts = pickNounTraits(key);
    const pal = getPalette();
    if (!parts || !pal) return null;
    const cv = document.createElement("canvas");
    cv.width = 32;
    cv.height = 32;
    const cx = cv.getContext("2d");
    // Official Nouns layer order: body, accessory, head, glasses. Never cropped, whole 32x32.
    [parts.body, parts.accessory, parts.head, parts.glasses].forEach((t) => decodeTrait(t[1], cx, pal));
    const entry = { canvas: cv, parts };
    nounCache.set(key, entry);
    return entry;
  }

  // ---- DOM references ----
  const canvas = $("box-canvas");
  const g = canvas.getContext("2d");
  const wordsEl = $("words");
  const badgeEl = $("badge");
  const stripNumEl = $("strip-num");
  const crankBtn = $("crank");
  const prevBtn = $("prev");
  const nextBtn = $("next");
  const posLabel = $("pos-label");
  const newestBtn = $("newest");
  const copyLinkBtn = $("copy-link");
  const muteBtn = $("mute");
  const stillBtn = $("still");
  const statusEl = $("status");
  const nextBarEl = $("next-bar");
  const form = $("glue");
  const lineInput = $("line");
  const nameInput = $("name");
  const lineCountEl = $("line-count");
  const nameCountEl = $("name-count");
  const glueBtn = $("glue-btn");
  const copyYoursBtn = $("copy-yours");
  const saidEl = $("said");

  // ---- Application state ----
  const reduceMedia = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  const state = {
    strips: [],         // oldest first, up to 8 (or 9 right after user glues theirs into the "you" spot)
    long: 0,
    viewingOld: false,  // true when opened on an older #N permalink outside newest 8
    offline: false,
    gluedN: null,       // strip number just glued by user in this session
    playing: false,
    muted: false,
    still: Boolean(reduceMedia.matches),
    // Timeline position in seconds of music:
    // LEADER_POS (< 0): leader paper before strip 0
    // 0 .. strips.length * BAR: playing through strips
    // strips.length * BAR + BLANK_STOP_OFFSET: blank strip parked under the comb ("you're the next bar.")
    pos: LEADER_POS,
    playStartPos: 0,
    playEndPos: 0,
    playWallStart: 0,
    playAudioStart: 0,
    playFromIdx: 0,
    hasPlayedOnce: false,
    garlandCount: 0,    // how many rings are hung up on the garland
    ringLaunchAt: [],   // timestamp/pos when each ring launched
    focusMode: "leader", // "leader" | "strip" | "blank"
    focusIdx: -1,       // index in state.strips when focusMode === "strip"
    audioCtx: null,
    rafId: 0,
    busy: false,
    lastCaptionKey: ""
  };

  // Layout cache updated on resize
  let layout = null;
  let wallCanvas = null;
  let copyResetTimer = 0;

  // ---- Layout & background rosette wall ----
  function computeLayout() {
    const wrap = canvas.parentElement;
    const W = Math.max(296, Math.min(956, Math.floor((wrap ? wrap.clientWidth : 956) - 4)));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const s = cl(W / 960, 0.32, 1);

    const garTop = Math.round(18 * s + 10);
    const garSag = Math.round(48 * s + 14);
    const SH = Math.round(166 * s + 64);
    const railH = Math.round(22 * s + 10);
    const stripY = garTop + garSag + railH + Math.round(34 * s + 16);
    const PX = Math.round(74 * s + 14);
    const L = PX * 8;
    const X0 = W / 2;
    const railW = Math.min(W - 12, Math.round(W * 0.6 + 86));
    const railX = Math.round((W - railW) / 2);
    const combW = Math.round(28 * s + 12);
    const holeR = Math.max(4.5, Math.round(11 * s + 2.5));
    const crankCx = Math.round(railX + railW - (40 * s + 16));
    const crankCy = Math.round(stripY + SH + railH * 0.5);
    const crankR = Math.round(28 * s + 12);

    const hasYouSlot = state.gluedN === null && !state.viewingOld;
    const slots = Math.max(2, state.strips.length + (hasYouSlot ? 1 : 0));
    const padX = W < 440 ? 4 : Math.round(12 * s + 6);
    const slotW = (W - padX * 2) / slots;
    // Crisp integer device-pixel scaling for whole 32x32 Nouns, never cropped, at least 32 CSS px.
    const maxCssNoun = Math.min(96, Math.floor(slotW * 1.02));
    const devPix = Math.max(Math.round(dpr), Math.floor((maxCssNoun * dpr) / 32));
    const nounSize = (32 * devPix) / dpr;
    const hopMax = Math.round(nounSize * 0.3);

    const floorTop = stripY + SH + railH + Math.round(24 * s + 14);
    const feetY = Math.round(floorTop + nounSize + Math.max(12, hopMax * 0.45));
    const H = Math.round(feetY + 24 * s + 18);

    const padTop = Math.round(36 * s + 22);
    const padBot = Math.round(22 * s + 16);
    const rowStep = (SH - padTop - padBot) / 11;

    layout = {
      W,
      H,
      dpr,
      s,
      garTop,
      garSag,
      stripY,
      SH,
      railH,
      railX,
      railW,
      PX,
      L,
      V: L / BAR,
      X0,
      combW,
      holeR,
      crankCx,
      crankCy,
      crankR,
      hasYouSlot,
      slots,
      padX,
      slotW,
      nounSize,
      hopMax,
      floorTop,
      feetY,
      padTop,
      padBot,
      rowStep
    };

    const cw = Math.round(W * dpr);
    const ch = Math.round(H * dpr);
    if (canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw;
      canvas.height = ch;
      canvas.style.height = H + "px";
      buildWall();
    }
  }

  function buildWall() {
    const { W, H, dpr, stripY, SH, floorTop } = layout;
    const cv = document.createElement("canvas");
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    const q = cv.getContext("2d");
    q.scale(dpr, dpr);

    q.fillStyle = C.wall;
    q.fillRect(0, 0, W, H);

    // Quiet banknote rosette from paper-chain-song.html
    q.strokeStyle = "rgba(255,243,220,.055)";
    q.lineWidth = Math.max(1, W / 560);
    const cx = W / 2;
    const cy = stripY + SH / 2;
    const scaleR = W / 1080;
    const rings = W < 480 ? 16 : 24;
    for (let k = 0; k < rings; k++) {
      q.beginPath();
      for (let i = 0; i <= 360; i++) {
        const a = (i / 360) * TAU;
        const r = (240 + k * 20 + (28 + k * 1.3) * Math.cos(12 * a + k * 0.22)) * scaleR;
        const x = cx + r * 1.18 * Math.cos(a);
        const y = cy + r * Math.sin(a);
        if (i) q.lineTo(x, y);
        else q.moveTo(x, y);
      }
      q.stroke();
    }

    // Floor band
    const fy = floorTop - Math.round(layout.nounSize * 0.12);
    q.fillStyle = C.wall2;
    q.fillRect(0, fy, W, H - fy);
    q.fillStyle = "rgba(255,243,220,.10)";
    q.fillRect(0, fy, W, 2);

    wallCanvas = cv;
  }

  // ---- Canvas drawing helpers ----
  function rr(x, y, w, h, r) {
    g.beginPath();
    if (g.roundRect) {
      g.roundRect(x, y, w, h, r);
    } else {
      const rr_ = Math.min(r, w / 2, h / 2);
      g.moveTo(x + rr_, y);
      g.arcTo(x + w, y, x + w, y + h, rr_);
      g.arcTo(x + w, y + h, x, y + h, rr_);
      g.arcTo(x, y + h, x, y, rr_);
      g.arcTo(x, y, x + w, y, rr_);
      g.closePath();
    }
  }

  function hy(r) {
    return layout.stripY + layout.SH - layout.padBot - r * layout.rowStep;
  }

  function hangPoint(u) {
    const pad = Math.round(layout.W * 0.09);
    const span = layout.W - pad * 2;
    const x = pad + span * u;
    const y = layout.garTop + 4 * layout.garSag * u * (1 - u);
    const ang = Math.atan((4 * layout.garSag * (1 - 2 * u)) / span);
    return [x, y, ang];
  }

  function drawGarland(pos) {
    const { s, stripY } = layout;
    const N = state.strips.length;
    const totalSpots = Math.max(2, N + (layout.hasYouSlot ? 1 : 0));

    // String
    g.strokeStyle = "rgba(255,243,220,.5)";
    g.lineWidth = Math.max(2, Math.round(3 * s + 1));
    g.beginPath();
    for (let i = 0; i <= 48; i++) {
      const p = hangPoint(i / 48);
      if (i) g.lineTo(p[0], p[1]);
      else g.moveTo(p[0], p[1]);
    }
    g.stroke();

    const rx = Math.round(28 * s + 10);
    const ry = Math.round(17 * s + 6);
    const lw = Math.round(10 * s + 4);
    const spanStart = 0.09;
    const spanEnd = 0.91;
    const spotU = (i) =>
      totalSpots === 1 ? 0.5 : spanStart + ((spanEnd - spanStart) * i) / (totalSpots - 1);

    const drawArc = (r, a0, a1, col) => {
      g.save();
      g.translate(r[0], r[1]);
      g.rotate(r[2]);
      g.scale(r[5], r[5]);
      g.lineCap = "butt";
      g.strokeStyle = "rgba(4,20,18,.32)";
      g.lineWidth = lw + 2;
      g.beginPath();
      g.ellipse(1, 2.5, rx, ry, 0, a0, a1);
      g.stroke();
      g.strokeStyle = col;
      g.lineWidth = lw;
      g.beginPath();
      g.ellipse(0, 0, rx, ry, 0, a0, a1);
      g.stroke();
      g.restore();
    };

    const rings = [];
    for (let i = 0; i < N; i++) {
      const st = state.strips[i];
      const endOfStrip = (i + 1) * BAR - 0.12;
      let q = 0;
      if (pos >= endOfStrip) {
        q = state.still ? 1 : cl((pos - endOfStrip) / 0.58, 0, 1.5);
      } else if (!state.playing && state.focusMode === "strip" && i <= state.focusIdx) {
        q = 1;
      } else if (!state.playing && state.focusMode === "blank") {
        q = 1;
      }
      if (q <= 0) continue;
      const p = hangPoint(spotU(i));
      const e = state.still ? 1 : ease(cl(q));
      const sx = -rx;
      const sy = stripY + layout.SH * 0.45;
      const sw = !state.still && q > 1 ? 0.08 * Math.exp(-(q - 1) * 1.6) * Math.sin((q - 1) * 7) : 0;
      const x = sx + (p[0] - sx) * e;
      const y = sy + (p[1] - sy) * e - (state.still ? 0 : 75 * s * Math.sin(Math.PI * cl(q)) * (1 - e * 0.3));
      const scale = state.still ? 1 : 0.55 + 0.45 * back(cl(q));
      rings.push([x, y, p[2] * e + (1 - e) * -1.8 + (i % 2 ? 0.16 : -0.16) + sw, st.ink[0], st.ring, scale]);
    }
    rings.forEach((r) => drawArc(r, Math.PI - 0.02, TAU + 0.02, shade(r[4], 0.86)));
    rings.forEach((r) => drawArc(r, -0.02, Math.PI + 0.02, r[3]));

    // Dashed cream ring for "you" when at the blank strip or after playback
    if (layout.hasYouSlot) {
      const showBlankRing =
        (!state.playing && state.focusMode === "blank") || pos >= N * BAR - 0.05;
      if (showBlankRing) {
        const p = hangPoint(spotU(N));
        const q = state.still ? 1 : cl((pos - (N * BAR - 0.05)) / 0.35, 0, 1);
        const k = state.still ? 1 : back(q);
        g.save();
        g.translate(p[0], p[1]);
        g.rotate(p[2] + 0.16);
        g.scale(k, k);
        g.setLineDash([Math.max(5, 8 * s), Math.max(4, 6 * s)]);
        g.strokeStyle = C.cream;
        g.lineWidth = Math.max(2.5, 4 * s);
        g.beginPath();
        g.ellipse(0, 0, rx, ry, 0, 0, TAU);
        g.stroke();
        g.setLineDash([]);
        g.restore();
      }
    }

    // Brass pins on both ends
    const pinR = Math.max(5, Math.round(9 * s + 3));
    for (const u of [0, 1]) {
      const p = hangPoint(u);
      g.fillStyle = C.brass2;
      g.beginPath();
      g.arc(p[0], p[1] + 2, pinR, 0, TAU);
      g.fill();
      g.fillStyle = C.brass;
      g.beginPath();
      g.arc(p[0], p[1], pinR, 0, TAU);
      g.fill();
    }
  }

  function drawStrip(x, sObj, kind) {
    const { W, stripY: y, SH, L, PX, s, holeR } = layout;
    if (x > W + 30 || x + L < -30) return;

    const bg = sObj ? sObj.ink[0] : C.paper;
    const fg = sObj ? sObj.ink[1] : C.ink;

    g.save();
    g.beginPath();
    g.rect(0, y - 1, W, SH + 2);
    g.clip();

    // Base paper fill
    g.fillStyle = bg;
    g.fillRect(x, y, L, SH);

    // Turned-round strip gets flat midcentury paper-back stripes (matches chain.css)
    if (sObj && sObj.turned) {
      g.fillStyle = C.turnedB;
      const stripeW = Math.max(8, Math.round(14 * s + 4));
      for (let sx = x; sx < x + L; sx += stripeW * 2) {
        g.fillRect(sx, y, stripeW, SH);
      }
    }

    // Left glue seam
    const seamW = Math.max(6, Math.round(10 * s + 3));
    g.fillStyle = shade(bg, 0.84);
    g.fillRect(x, y, seamW, SH);
    g.fillStyle = "rgba(255,255,255,.2)";
    g.fillRect(x + seamW, y, 2, SH);

    if (sObj) {
      // Top strip words (NEVER show original words if turned round)
      const labelText = sObj.turned ? "(this one’s been turned round)" : sObj.line;
      const numText = String(sObj.n);
      const maxTextW = L - seamW - Math.round(64 * s + 34);
      let fz = Math.round(20 * s + 11);
      g.font = `700 ${fz}px Jost, Futura, sans-serif`;
      while (g.measureText(labelText).width > maxTextW && fz > 12) {
        fz -= 1;
        g.font = `700 ${fz}px Jost, Futura, sans-serif`;
      }
      g.fillStyle = fg;
      g.textAlign = "left";
      g.textBaseline = "alphabetic";
      g.fillText(labelText, x + seamW + Math.round(14 * s + 6), y + Math.round(24 * s + 13));

      const numFz = Math.round(18 * s + 10);
      g.font = `700 ${numFz}px Jost, Futura, sans-serif`;
      g.textAlign = "right";
      g.fillText(numText, x + L - Math.round(14 * s + 6), y + Math.round(24 * s + 13));

      // Fingerprint hex along the bottom edge
      g.globalAlpha = 0.58;
      const monoFz = Math.max(9, Math.round(12 * s + 6));
      g.font = `400 ${monoFz}px "IBM Plex Mono", ui-monospace, Menlo, monospace`;
      g.textAlign = "left";
      const chunks = (sObj.print.match(/.{1,8}/g) || []).slice(0, W < 440 ? 3 : 5).join(" ");
      g.fillText(chunks, x + seamW + Math.round(14 * s + 6), y + SH - Math.round(8 * s + 5));
      g.globalAlpha = 1;

      // 12 staff lines
      g.strokeStyle = fg === C.ink || sObj.turned ? "rgba(19,32,77,.13)" : "rgba(255,246,226,.16)";
      g.lineWidth = Math.max(1, Math.round(1.5 * s));
      for (let r = 0; r < 12; r++) {
        const yy = hy(r);
        g.beginPath();
        g.moveTo(x + seamW + 4, yy);
        g.lineTo(x + L - 4, yy);
        g.stroke();
      }

      // Punched holes for the 8-step bar
      for (const n of sObj.notes) {
        const hx = x + PX * (n.step + 0.5);
        const hY = hy(n.row);
        g.fillStyle = C.deep;
        g.beginPath();
        g.arc(hx, hY, holeR, 0, TAU);
        g.fill();
      }
    } else if (kind === "leader") {
      // Cream leader strip with gentle feed arrows
      const fz = Math.round(20 * s + 11);
      g.font = `700 ${fz}px Jost, Futura, sans-serif`;
      g.fillStyle = "rgba(19,32,77,.52)";
      g.textAlign = "right";
      g.textBaseline = "middle";
      g.fillText("office noun · paper chain", x + L - Math.round(20 * s + 12), y + SH / 2);

      g.fillStyle = "rgba(19,32,77,.16)";
      const chev = Math.round(8 * s + 4);
      for (let i = 0; i < 3; i++) {
        for (const yy of [y + Math.round(24 * s + 12), y + SH - Math.round(24 * s + 12)]) {
          const cx = x + L - Math.round(28 * s + 18) - i * (chev * 2.4);
          g.beginPath();
          g.moveTo(cx, yy - chev);
          g.lineTo(cx - chev * 1.4, yy);
          g.lineTo(cx, yy + chev);
          g.lineTo(cx - chev * 0.5, yy);
          g.closePath();
          g.fill();
        }
      }
    } else if (kind === "blank") {
      // Dashed blank strip matching paper-chain-song.html (big caption above says "you're the next bar.")
      const pad = Math.round(18 * s + 10);
      g.setLineDash([Math.max(8, 14 * s), Math.max(6, 10 * s)]);
      g.strokeStyle = "rgba(19,32,77,.45)";
      g.lineWidth = Math.max(2.5, 4 * s);
      rr(x + seamW + pad * 0.7, y + pad * 0.85, L - seamW - pad * 1.6, SH - pad * 1.7, Math.round(12 * s + 6));
      g.stroke();
      g.setLineDash([]);
    }

    g.restore();
  }

  function drawBox(pos) {
    const { W, stripY: y, SH, railH, railX, railW, X0, combW, crankCx, crankCy, crankR, s } = layout;

    // Flat shadow lip beneath slot
    g.fillStyle = "rgba(4,20,18,.26)";
    g.fillRect(0, y + SH, W, 6);

    // Top & bottom terracotta wooden rails (flat midcentury color, no 3D gloss)
    const rail = (yy, h) => {
      g.fillStyle = C.wood2;
      rr(railX, yy + 4, railW, h, Math.round(10 * s + 6));
      g.fill();
      g.fillStyle = C.wood;
      rr(railX, yy, railW, h, Math.round(10 * s + 6));
      g.fill();
    };
    rail(y - railH, railH);
    rail(y + SH, railH + 3);

    // Vertical brass comb down the center
    const combY = y - Math.round(railH * 0.72);
    const combH = SH + Math.round(railH * 1.5);
    g.fillStyle = C.brass2;
    rr(X0 - combW / 2 + 2, combY + 3, combW, combH, Math.round(8 * s + 4));
    g.fill();
    g.fillStyle = C.brass;
    rr(X0 - combW / 2, combY, combW, combH, Math.round(8 * s + 4));
    g.fill();

    // 12 comb pins: glow cream when a hole passes under the comb
    const pinR = Math.max(2.6, Math.round(4.4 * s + 1.4));
    for (let r = 0; r < 12; r++) {
      let k = 0;
      if (state.playing) {
        state.strips.forEach((st, i) => {
          st.notes.forEach((n) => {
            if (n.row !== r) return;
            const d = pos - (i * BAR + n.step * STEP);
            if (d >= 0 && d < 0.34) k = Math.max(k, 1 - d / 0.34);
          });
        });
      }
      const yy = hy(r);
      g.fillStyle = C.brass2;
      g.beginPath();
      g.arc(X0, yy, pinR, 0, TAU);
      g.fill();

      if (k > 0) {
        g.fillStyle = C.deep;
        g.beginPath();
        g.arc(X0, yy, layout.holeR, 0, TAU);
        g.fill();
        g.fillStyle = C.cream;
        g.beginPath();
        g.arc(X0, yy, pinR + (layout.holeR - pinR) * 0.75 * k, 0, TAU);
        g.fill();
        if (!state.still) {
          g.strokeStyle = C.cream;
          g.globalAlpha = k * 0.85;
          g.lineWidth = Math.max(2, 3.5 * s);
          g.beginPath();
          g.arc(X0, yy, layout.holeR + (24 * s + 10) * (1 - k), 0, TAU);
          g.stroke();
          g.globalAlpha = 1;
        }
      }
    }

    // Brass-and-coral crank mounted on lower-right wood rail
    const angle = state.still ? -0.9 : (pos / BAR) * TAU - 1.1;
    const hx = crankCx + crankR * Math.cos(angle);
    const hyy = crankCy + crankR * Math.sin(angle);
    const armW = Math.max(6, Math.round(11 * s + 4));
    const hubR = Math.max(6, Math.round(11 * s + 4));
    const knobR = Math.max(10, Math.round(15 * s + 6));

    g.lineCap = "round";
    g.strokeStyle = "rgba(4,20,18,.28)";
    g.lineWidth = armW + 2;
    g.beginPath();
    g.moveTo(crankCx + 2, crankCy + 4);
    g.lineTo(hx + 2, hyy + 4);
    g.stroke();

    g.strokeStyle = C.brass;
    g.lineWidth = armW;
    g.beginPath();
    g.moveTo(crankCx, crankCy);
    g.lineTo(hx, hyy);
    g.stroke();

    g.fillStyle = C.brass2;
    g.beginPath();
    g.arc(crankCx, crankCy, hubR, 0, TAU);
    g.fill();
    g.fillStyle = C.brass;
    g.beginPath();
    g.arc(crankCx, crankCy, hubR * 0.62, 0, TAU);
    g.fill();

    g.fillStyle = C.knob2;
    g.beginPath();
    g.arc(hx, hyy + 3, knobR, 0, TAU);
    g.fill();
    g.fillStyle = C.knob;
    g.beginPath();
    g.arc(hx, hyy, knobR, 0, TAU);
    g.fill();
  }

  function floorSlotCenter(i) {
    return layout.padX + layout.slotW * (i + 0.5);
  }

  function drawPeople(pos) {
    const { feetY, nounSize, hopMax, hasYouSlot, s } = layout;
    const N = state.strips.length;
    const activeIdx = getActiveStripIndex(pos);
    const te = N * BAR;

    for (let i = 0; i < N; i++) {
      const st = state.strips[i];
      const cx = floorSlotCenter(i);
      let hop = 0;

      if (state.playing && !state.still) {
        // Hop on own notes (higher on step 0 downbeat)
        for (const n of st.notes) {
          const d = pos - (i * BAR + n.step * STEP);
          if (d >= 0 && d < 0.25) {
            const u = d / 0.25;
            const peak = n.step === 0 ? hopMax : hopMax * 0.62;
            hop = Math.max(hop, peak * 4 * u * (1 - u));
          }
        }
        // Gentle bob on other bars' downbeats
        for (let b = 0; b < N; b++) {
          const d = pos - b * BAR;
          if (b !== i && d >= 0 && d < 0.22) {
            const u = d / 0.22;
            hop = Math.max(hop, hopMax * 0.22 * 4 * u * (1 - u));
          }
        }
        // Small wave hop as the blank strip comes to rest
        const endWave = pos - te - 0.15 - i * 0.08;
        if (endWave >= 0 && endWave < 0.3) {
          const u = endWave / 0.3;
          hop = Math.max(hop, hopMax * 0.8 * 4 * u * (1 - u));
        }
      }

      const isActive = i === activeIdx;
      const shRx = Math.max(10, nounSize * 0.36 - hop * 0.2);
      const shRy = Math.max(3, nounSize * 0.065 - hop * 0.03);
      g.fillStyle = "rgba(3,18,16,.46)";
      g.beginPath();
      g.ellipse(cx, feetY, shRx, shRy, 0, 0, TAU);
      g.fill();

      // Colored floor dot under the active Noun
      if (isActive) {
        g.fillStyle = st.ink[0];
        g.beginPath();
        g.ellipse(cx, feetY + Math.max(9, Math.round(12 * s + 5)), Math.max(6, nounSize * 0.12), Math.max(2.5, nounSize * 0.045), 0, 0, TAU);
        g.fill();
      }

      // Draw whole 32x32 CC0 Noun, uncropped, crisp pixel art
      const sprite = nounSprite(st.print);
      if (sprite) {
        g.imageSmoothingEnabled = false;
        const dx = Math.round(cx - nounSize / 2);
        const dy = Math.round(feetY - nounSize - hop);
        g.drawImage(sprite.canvas, dx, dy, nounSize, nounSize);
      }
    }

    // Dashed cream "you" oval on the right
    if (hasYouSlot) {
      const cx = floorSlotCenter(N);
      const atBlank = (!state.playing && state.focusMode === "blank") || pos >= te - 0.04;
      const pulse = !state.still && atBlank ? 0.5 + 0.5 * Math.sin(performance.now() * 0.005) : 0;
      const rx = Math.max(13, nounSize * 0.36 + pulse * 2);
      const ry = Math.max(4, nounSize * 0.095);

      g.save();
      g.translate(cx, feetY);
      g.setLineDash([Math.max(4, 7 * s), Math.max(3, 6 * s)]);
      g.strokeStyle = C.cream;
      g.globalAlpha = atBlank ? 0.95 : 0.42;
      g.lineWidth = Math.max(2, 3 * s);
      g.beginPath();
      g.ellipse(0, 0, rx, ry, 0, 0, TAU);
      g.stroke();
      g.setLineDash([]);

      if (atBlank) {
        const fz = Math.max(13, Math.round(18 * s + 9));
        const lift = Math.round(nounSize * 0.28 + pulse * 4);
        g.font = `700 ${fz}px Jost, Futura, sans-serif`;
        g.fillStyle = C.cream;
        g.textAlign = "center";
        g.textBaseline = "alphabetic";
        g.fillText("you", 0, -lift - 8);
        g.beginPath();
        g.moveTo(-5, -lift - 3);
        g.lineTo(5, -lift - 3);
        g.lineTo(0, -lift + 4);
        g.closePath();
        g.fill();
      }
      g.restore();
    }
  }

  function getActiveStripIndex(pos) {
    const N = state.strips.length;
    if (!N) return -1;
    if (!state.playing) {
      return state.focusMode === "strip" ? state.focusIdx : -1;
    }
    if (pos < -0.08 || pos >= N * BAR) return -1;
    return cl(Math.floor(pos / BAR), 0, N - 1);
  }

  function effectiveTapePos(pos) {
    const N = state.strips.length;
    if (!state.still) return pos;
    // In reduced motion mode, snap cleanly to each bar instead of continuous scrolling
    if (pos < 0) return LEADER_POS;
    if (pos >= N * BAR) return N * BAR + BLANK_STOP_OFFSET;
    const idx = cl(Math.floor(pos / BAR), 0, N - 1);
    return idx * BAR + 3.5 * STEP;
  }

  function render() {
    if (!layout) computeLayout();
    const { W, H, dpr, stripY, SH, L, PX, V, X0 } = layout;
    const pos = state.pos;
    const drawPos = effectiveTapePos(pos);

    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (wallCanvas) g.drawImage(wallCanvas, 0, 0, W, H);
    else {
      g.fillStyle = C.wall;
      g.fillRect(0, 0, W, H);
    }

    drawGarland(pos);

    // Dark paper slot
    const x0 = X0 - PX / 2 - drawPos * V;
    g.fillStyle = C.deep;
    g.fillRect(0, stripY - 3, W, SH + 6);

    // Leader strips to the left
    for (let k = -2; k < 0; k++) drawStrip(x0 + k * L, null, "leader");
    // Loaded strips
    state.strips.forEach((st, i) => drawStrip(x0 + i * L, st, "strip"));
    // Blank strip(s) to the right
    for (let k = 0; k < 2; k++) drawStrip(x0 + (state.strips.length + k) * L, null, k === 0 ? "blank" : "tail");

    drawBox(pos);
    drawPeople(pos);
    syncCaptionAndControls(pos);
  }

  // ---- Caption & UI synchronization ----
  function syncCaptionAndControls(pos) {
    const N = state.strips.length;
    let mode = state.focusMode;
    let idx = state.focusIdx;
    if (state.playing) {
      if (pos < -0.06) {
        mode = "leader";
        idx = -1;
      } else if (pos < N * BAR) {
        mode = "strip";
        idx = cl(Math.floor(pos / BAR), 0, N - 1);
      } else {
        mode = "blank";
        idx = -1;
      }
    }

    const key = `${mode}:${idx}:${N}:${state.playing ? 1 : 0}:${state.offline ? 1 : 0}:${state.viewingOld ? 1 : 0}`;
    if (key !== state.lastCaptionKey) {
      state.lastCaptionKey = key;

      if (mode === "strip" && state.strips[idx]) {
        const st = state.strips[idx];
        wordsEl.textContent = st.turned ? "(this one’s been turned round)" : st.line;
        badgeEl.textContent = st.turned ? "it still holds" : st.name;
        badgeEl.style.background = st.ink[0];
        badgeEl.style.color = st.ink[1];
        badgeEl.hidden = false;
        stripNumEl.textContent = "#" + st.n;
        stripNumEl.hidden = false;
        nextBarEl.classList.remove("active");
        copyLinkBtn.hidden = false;
        copyLinkBtn.textContent = "Copy link to #" + st.n;
        copyLinkBtn.dataset.n = String(st.n);
      } else if (mode === "blank") {
        wordsEl.textContent = "you’re the next bar.";
        badgeEl.hidden = true;
        stripNumEl.hidden = true;
        nextBarEl.classList.add("active");
        copyLinkBtn.hidden = true;
      } else {
        wordsEl.textContent = "office noun’s paper chain plays a tune.";
        badgeEl.hidden = true;
        stripNumEl.hidden = true;
        nextBarEl.classList.remove("active");
        copyLinkBtn.hidden = true;
      }

      // Position readout
      if (!N) {
        posLabel.textContent = "No strips yet";
      } else if (mode === "strip" && state.strips[idx]) {
        posLabel.textContent = `Strip #${state.strips[idx].n} (${idx + 1} of ${N})`;
      } else if (mode === "blank") {
        posLabel.textContent = "Your bar";
      } else {
        posLabel.textContent = state.viewingOld ? `${N} strips ready` : `Newest ${N} ready`;
      }

      prevBtn.disabled = !N || state.playing || (mode === "leader");
      nextBtn.disabled = !N || state.playing || (mode === "blank");
      newestBtn.hidden = !state.viewingOld;
    }
  }

  // ---- Audio playback (NEVER initialized until user asks) ----
  function closeAudio() {
    if (state.audioCtx) {
      try {
        state.audioCtx.close();
      } catch {
        // ignore close errors
      }
      state.audioCtx = null;
    }
  }

  function scheduleBars(a, fromIdx, t0) {
    const out = a.createGain();
    out.gain.value = 0.2;
    out.connect(a.destination);
    for (let i = fromIdx; i < state.strips.length; i++) {
      const st = state.strips[i];
      const t = t0 + (i - fromIdx) * BAR;
      strike(a, out, st.chord[0] - 12, t, 0.9, 1.9);
      st.chord.forEach((m, j) => strike(a, out, m, t + 0.012 * j, 0.2, 1.8));
      st.notes.forEach((x) => {
        strike(a, out, x.midi + 12, t + x.step * STEP, 0.55 * x.loud, 0.8);
      });
    }
  }

  function stopPlayback(parkMode, parkIdx) {
    if (state.rafId) {
      cancelAnimationFrame(state.rafId);
      state.rafId = 0;
    }
    state.playing = false;
    closeAudio();
    crankBtn.setAttribute("aria-pressed", "false");
    crankBtn.textContent = state.hasPlayedOnce ? "Wind it up again" : "Wind it up";

    if (parkMode === "blank") {
      state.focusMode = "blank";
      state.focusIdx = -1;
      state.pos = state.strips.length * BAR + BLANK_STOP_OFFSET;
    } else if (parkMode === "strip" && typeof parkIdx === "number" && state.strips[parkIdx]) {
      state.focusMode = "strip";
      state.focusIdx = parkIdx;
      state.pos = parkIdx * BAR + 3.5 * STEP;
    } else if (parkMode === "leader") {
      state.focusMode = "leader";
      state.focusIdx = -1;
      state.pos = LEADER_POS;
    } else {
      // Keep wherever playback stopped
      const idx = getActiveStripIndex(state.pos);
      if (idx >= 0) {
        state.focusMode = "strip";
        state.focusIdx = idx;
      } else if (state.pos >= state.strips.length * BAR) {
        state.focusMode = "blank";
        state.focusIdx = -1;
      } else {
        state.focusMode = "leader";
        state.focusIdx = -1;
      }
    }
    state.lastCaptionKey = "";
    render();
  }

  function startPlayback(fromIdx, prewarmedCtx) {
    if (!state.strips.length) return;
    if (state.playing) stopPlayback();

    const startIdx = cl(fromIdx, 0, state.strips.length - 1);
    const rollIn = startIdx === 0 && state.focusMode === "leader" ? 0.35 * BAR : 0.12;
    const startPos = startIdx * BAR - rollIn;
    const endPos = state.strips.length * BAR + BLANK_STOP_OFFSET;

    state.playing = true;
    state.hasPlayedOnce = true;
    state.playFromIdx = startIdx;
    state.playStartPos = startPos;
    state.playEndPos = endPos;
    state.pos = startPos;

    crankBtn.setAttribute("aria-pressed", "true");
    crankBtn.textContent = "Stop";

    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!state.muted && AudioCtor) {
      const a = prewarmedCtx || new AudioCtor();
      if (a.state === "suspended" && a.resume) a.resume().catch(() => {});
      state.audioCtx = a;
      const t0 = a.currentTime + rollIn;
      state.playAudioStart = a.currentTime;
      scheduleBars(a, startIdx, t0);
    } else if (prewarmedCtx) {
      try {
        prewarmedCtx.close();
      } catch {
        // ignore
      }
    }

    state.playWallStart = performance.now();
    state.lastCaptionKey = "";

    const tick = () => {
      if (!state.playing) return;
      const useAudioClock = state.audioCtx && state.audioCtx.state === "running";
      const elapsed = useAudioClock
        ? Math.max(0, state.audioCtx.currentTime - state.playAudioStart)
        : (performance.now() - state.playWallStart) / 1000;

      const rawPos = state.playStartPos + elapsed;
      const te = state.strips.length * BAR;

      if (rawPos <= te) {
        state.pos = rawPos;
      } else {
        // Decelerate smoothly onto the blank strip just like paper-chain-song.html
        const e = rawPos - te;
        const decelDur = BLANK_STOP_OFFSET * 2;
        if (e < decelDur) {
          state.pos = te + (e - (e * e) / (2 * decelDur));
        } else {
          state.pos = te + BLANK_STOP_OFFSET;
        }
      }

      render();

      const totalDur = te - state.playStartPos + BLANK_STOP_OFFSET * 2 + 0.35;
      if (elapsed >= totalDur) {
        stopPlayback("blank");
        return;
      }
      state.rafId = requestAnimationFrame(tick);
    };

    render();
    state.rafId = requestAnimationFrame(tick);
  }

  // ---- Focus helpers ----
  function parkOnStrip(idx, updateHash) {
    if (!state.strips[idx]) return;
    if (state.playing) stopPlayback("strip", idx);
    else {
      state.focusMode = "strip";
      state.focusIdx = idx;
      state.pos = idx * BAR + 3.5 * STEP;
      state.lastCaptionKey = "";
      render();
    }
    if (updateHash) {
      history.replaceState(null, "", "#" + state.strips[idx].n);
    }
  }

  function parkOnBlank() {
    if (state.playing) stopPlayback("blank");
    else {
      state.focusMode = "blank";
      state.focusIdx = -1;
      state.pos = state.strips.length * BAR + BLANK_STOP_OFFSET;
      state.lastCaptionKey = "";
      render();
    }
  }

  function parkOnLeader() {
    if (state.playing) stopPlayback("leader");
    else {
      state.focusMode = "leader";
      state.focusIdx = -1;
      state.pos = LEADER_POS;
      state.lastCaptionKey = "";
      render();
    }
  }

  // ---- Status banner ----
  function setStatus(message, withRetry) {
    statusEl.replaceChildren();
    if (!message) {
      statusEl.hidden = true;
      return;
    }
    const span = document.createElement("span");
    span.textContent = message;
    statusEl.append(span);
    if (withRetry) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "retry-btn";
      btn.textContent = "Try again";
      btn.onclick = () => loadChain();
      statusEl.append(btn);
    }
    statusEl.hidden = false;
  }

  // ---- API loading & #N deep link support ----
  async function fetchApi(q = "") {
    const r = await fetch(API + q);
    const j = await r.json();
    if (!j || !j.ok) throw new Error((j && j.why) || "load_failed");
    return j;
  }

  function parseHashNumber() {
    return /^#\d{1,9}$/.test(location.hash) ? Number(location.hash.slice(1)) : null;
  }

  async function applyHashTarget(targetN, allFromLatest) {
    if (targetN === null) {
      state.viewingOld = false;
      state.strips = allFromLatest.slice(-MAX_WINDOW);
      computeLayout();
      parkOnLeader();
      return;
    }

    if (targetN >= state.long) {
      state.viewingOld = false;
      state.strips = allFromLatest.slice(-MAX_WINDOW);
      computeLayout();
      parkOnLeader();
      setStatus(`Strip #${targetN} isn’t on the chain yet — showing the newest ones.`, false);
      return;
    }

    // Check if targetN is already inside the newest 8
    const newest = allFromLatest.slice(-MAX_WINDOW);
    const inNewest = newest.findIndex((s) => s.n === targetN);
    if (inNewest >= 0) {
      state.viewingOld = false;
      state.strips = newest;
      computeLayout();
      parkOnStrip(inNewest, false);
      setStatus("", false);
      return;
    }

    // Otherwise fetch a page containing targetN (older strip permalink)
    const before = Math.min(state.long, targetN + MAX_WINDOW);
    const older = await fetchApi("?before=" + before);
    const parsed = older.strips.map(readStripTuple);
    const at = parsed.findIndex((s) => s.n === targetN);
    if (at < 0) {
      state.viewingOld = false;
      state.strips = newest;
      computeLayout();
      parkOnLeader();
      setStatus(`Couldn’t find strip #${targetN} — showing the newest ones.`, false);
      return;
    }

    // Center a window of up to 8 strips around targetN (starting at targetN if room, or ending near it)
    const start = Math.max(0, Math.min(at, parsed.length - MAX_WINDOW));
    state.strips = parsed.slice(start, start + MAX_WINDOW);
    state.viewingOld = true;
    const localIdx = state.strips.findIndex((s) => s.n === targetN);
    computeLayout();
    parkOnStrip(Math.max(0, localIdx), false);
    setStatus("", false);
  }

  async function loadChain() {
    setStatus("", false);
    try {
      const j = await fetchApi();
      const all = (j.strips || []).map(readStripTuple);
      state.long = Number(j.long || all.length);
      state.offline = false;
      state.gluedN = null;
      await applyHashTarget(parseHashNumber(), all);
    } catch {
      // Offline / error fallback: still a nice picture & playable with Strip 0
      state.offline = true;
      state.viewingOld = false;
      state.long = 1;
      state.strips = [enrich(FALLBACK_STRIP)];
      computeLayout();
      parkOnStrip(0, false);
      setStatus("Couldn’t reach the chain right now — here’s strip 0. Try again in a minute.", true);
    }
  }

  // ---- Glue form (POST https://pointcast.xyz/api/paper-chain) ----
  function updateCounts() {
    const lLen = [...lineInput.value.trim()].length;
    const nLen = [...nameInput.value.trim()].length;
    lineCountEl.textContent = `${lLen} / 70`;
    lineCountEl.classList.toggle("over", lLen > 70);
    nameCountEl.textContent = `${nLen} / 24`;
    nameCountEl.classList.toggle("over", nLen > 24);
  }

  lineInput.addEventListener("input", updateCounts);
  nameInput.addEventListener("input", updateCounts);

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (state.busy) return;
    state.busy = true;
    glueBtn.disabled = true;
    copyYoursBtn.hidden = true;
    saidEl.textContent = "Holding it down.";

    // Pre-warm AudioContext inside the user's submit gesture so your new bar plays straight away.
    let prewarmed = null;
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!state.muted && AudioCtor) {
      try {
        prewarmed = new AudioCtor();
        if (prewarmed.state === "suspended" && prewarmed.resume) prewarmed.resume().catch(() => {});
      } catch {
        prewarmed = null;
      }
    }

    try {
      const r = await fetch(API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: nameInput.value, line: lineInput.value })
      });
      const j = await r.json();

      if (!j || !j.ok) {
        if (prewarmed) {
          try { prewarmed.close(); } catch { /* ignore */ }
        }
        saidEl.textContent = (j && WHY[j.why]) || "It isn’t sticking right now. Try again in a minute.";
      } else {
        const added = enrich({ ...j.strip, turned: false });

        // If we were viewing an older permalink slice or fell behind, refresh newest strips first
        if (
          state.viewingOld ||
          state.offline ||
          (state.strips.length && added.n > state.strips[state.strips.length - 1].n + 1)
        ) {
          try {
            const latest = await fetchApi();
            const parsed = (latest.strips || []).map(readStripTuple);
            state.strips = parsed.filter((x) => x.n !== added.n).slice(-MAX_WINDOW);
          } catch {
            // Keep what we have if reload fails right after POST
          }
        }

        if (!state.strips.some((x) => x.n === added.n)) {
          if (state.strips.length >= MAX_WITH_YOURS) {
            state.strips = state.strips.slice(-(MAX_WINDOW));
          }
          state.strips.push(added);
        }

        state.viewingOld = false;
        state.offline = false;
        state.long = Math.max(state.long, added.n + 1);
        state.gluedN = added.n;
        setStatus("", false);

        const newIdx = state.strips.findIndex((x) => x.n === added.n);
        computeLayout();

        lineInput.value = "";
        updateCounts();
        saidEl.textContent = `It’s on. You’re strip ${added.n.toLocaleString("en-US")}.`;
        history.replaceState(null, "", "#" + added.n);

        copyYoursBtn.hidden = false;
        copyYoursBtn.textContent = "Copy link to #" + added.n;
        copyYoursBtn.dataset.n = String(added.n);

        // Play your newly glued bar straight away, with your whole Noun hopping on its notes!
        startPlayback(Math.max(0, newIdx), prewarmed);
      }
    } catch {
      if (prewarmed) {
        try { prewarmed.close(); } catch { /* ignore */ }
      }
      saidEl.textContent = "It isn’t sticking right now. Try again in a minute.";
    }

    glueBtn.disabled = false;
    state.busy = false;
  });

  // ---- Interactive buttons & canvas clicks ----
  crankBtn.addEventListener("click", () => {
    if (state.playing) {
      stopPlayback();
      return;
    }
    if (!state.strips.length) return;
    if (state.focusMode === "strip" && state.focusIdx >= 0) {
      startPlayback(state.focusIdx);
    } else {
      startPlayback(0);
    }
  });

  prevBtn.addEventListener("click", () => {
    if (!state.strips.length || state.playing) return;
    if (state.focusMode === "blank") {
      parkOnStrip(state.strips.length - 1, true);
    } else if (state.focusMode === "strip") {
      if (state.focusIdx > 0) parkOnStrip(state.focusIdx - 1, true);
      else parkOnLeader();
    }
  });

  nextBtn.addEventListener("click", () => {
    if (!state.strips.length || state.playing) return;
    if (state.focusMode === "leader") {
      parkOnStrip(0, true);
    } else if (state.focusMode === "strip") {
      if (state.focusIdx < state.strips.length - 1) parkOnStrip(state.focusIdx + 1, true);
      else parkOnBlank();
    }
  });

  newestBtn.addEventListener("click", () => {
    history.replaceState(null, "", location.pathname + location.search);
    loadChain();
  });

  async function copyPermalink(btn, n) {
    const url = location.origin + location.pathname + "#" + n;
    const orig = "Copy link to #" + n;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url);
        btn.textContent = "Copied #" + n;
      } else {
        history.replaceState(null, "", "#" + n);
        btn.textContent = "Link is in address bar";
      }
    } catch {
      history.replaceState(null, "", "#" + n);
      btn.textContent = "Link is in address bar";
    }
    clearTimeout(copyResetTimer);
    copyResetTimer = setTimeout(() => {
      btn.textContent = orig;
    }, 2200);
  }

  copyLinkBtn.addEventListener("click", () => {
    const n = Number(copyLinkBtn.dataset.n);
    if (Number.isInteger(n)) copyPermalink(copyLinkBtn, n);
  });

  copyYoursBtn.addEventListener("click", () => {
    const n = Number(copyYoursBtn.dataset.n);
    if (Number.isInteger(n)) copyPermalink(copyYoursBtn, n);
  });

  muteBtn.addEventListener("click", () => {
    state.muted = !state.muted;
    muteBtn.setAttribute("aria-pressed", String(state.muted));
    muteBtn.textContent = state.muted ? "Sound’s off" : "Sound’s on";
    if (state.muted && state.audioCtx) {
      // Keep visual playback running silently from wall clock
      const elapsed = Math.max(0, state.audioCtx.currentTime - state.playAudioStart);
      state.playWallStart = performance.now() - elapsed * 1000;
      closeAudio();
    }
  });

  function syncStillBtn() {
    stillBtn.setAttribute("aria-pressed", String(state.still));
    stillBtn.textContent = state.still ? "Holding still" : "Hold still";
  }
  syncStillBtn();

  stillBtn.addEventListener("click", () => {
    state.still = !state.still;
    syncStillBtn();
    render();
  });

  if (reduceMedia.addEventListener) {
    reduceMedia.addEventListener("change", (ev) => {
      state.still = Boolean(ev.matches);
      syncStillBtn();
      render();
    });
  }

  // Click/tap directly on crank handle, Nouns on the floor, or "you" oval
  function canvasPoint(ev) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((ev.clientX - rect.left) / rect.width) * layout.W,
      y: ((ev.clientY - rect.top) / rect.height) * layout.H
    };
  }

  function hitTarget(pt) {
    if (!layout) return null;
    const distCrank = Math.hypot(pt.x - layout.crankCx, pt.y - layout.crankCy);
    if (distCrank <= layout.crankR + 26) return { type: "crank" };

    if (pt.y >= layout.floorTop - 10) {
      for (let i = 0; i < state.strips.length; i++) {
        const cx = floorSlotCenter(i);
        if (Math.abs(pt.x - cx) <= Math.max(layout.slotW * 0.48, 22)) {
          return { type: "noun", idx: i };
        }
      }
      if (layout.hasYouSlot) {
        const cx = floorSlotCenter(state.strips.length);
        if (Math.abs(pt.x - cx) <= Math.max(layout.slotW * 0.48, 26)) {
          return { type: "you" };
        }
      }
    }
    return null;
  }

  canvas.addEventListener("pointermove", (ev) => {
    const hit = hitTarget(canvasPoint(ev));
    canvas.style.cursor = hit ? "pointer" : "default";
  });

  canvas.addEventListener("click", (ev) => {
    const hit = hitTarget(canvasPoint(ev));
    if (!hit) return;
    if (hit.type === "crank") {
      crankBtn.click();
    } else if (hit.type === "noun") {
      parkOnStrip(hit.idx, true);
    } else if (hit.type === "you") {
      parkOnBlank();
      lineInput.focus();
    }
  });

  window.addEventListener("hashchange", () => {
    const target = parseHashNumber();
    if (target === null) return;
    const localIdx = state.strips.findIndex((s) => s.n === target);
    if (localIdx >= 0) {
      parkOnStrip(localIdx, false);
    } else {
      loadChain();
    }
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden && state.playing) stopPlayback();
  });

  let resizeTimer = 0;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      computeLayout();
      render();
    }, 60);
  });

  // Re-render once fonts settle so canvas strip text uses Jost & IBM Plex Mono
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => render()).catch(() => {});
  }

  // Initial paint (still a nice picture immediately while chain loads)
  computeLayout();
  render();
  loadChain();
})();
