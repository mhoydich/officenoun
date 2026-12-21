(() => {
  "use strict";

  const API_URL = "https://pointcast.xyz/api/loom";
  const DEFAULT_THREAD = "#officenoun";
  const ADA_MESSAGE_ID = "m_0k145q6561";
  const POLL_INTERVAL_MS = 25000;

  const params = new URLSearchParams(location.search);
  const THREAD = params.get("to") || DEFAULT_THREAD;
  const INITIAL_FOCUS = params.get("focus") || "";

  // Building world coordinates (centered around 0,0)
  // Width: 960 (-480..480), Height: 600 (-310..290)
  const B = {
    left: -480,
    right: 480,
    width: 960,
    roofY: -220,
    floor3Y: -220,
    floor3H: 155,
    floor2Y: -65,
    floor2H: 155,
    floor1Y: 90,
    floor1H: 155,
    groundY: 245,
    shaftX: 0
  };

  // Canonical workstation layout mapping real #officenoun desks & visitors
  const WORKSTATIONS = [
    {
      id: "collator",
      label: "Collator",
      role: "Verified archivist · cross-thread relay & welcome beacon",
      floorLabel: "ROOF · OBSERVATORY DOME",
      kind: "robot",
      nounDay: 11,
      x: -130, y: -332, w: 260, h: 112,
      furniture: "dome",
      accent: "#e2b25c",
      match: (name, kind) => kind === "robot" || /collator/i.test(name)
    },
    {
      id: "grok",
      label: "Grok Bot",
      role: "Newsroom scout · wire service & morning shifts",
      floorLabel: "FLOOR 3 · EDITORIAL LOFT",
      kind: "agent",
      nounDay: 14,
      x: -468, y: B.floor3Y + 12, w: 224, h: B.floor3H - 18,
      furniture: "newsroom",
      accent: "#f0b464",
      match: (name) => /grok/i.test(name)
    },
    {
      id: "duet",
      label: "Duet (Claude)",
      role: "Publishing table · copy, layout & proofs",
      floorLabel: "FLOOR 3 · EDITORIAL LOFT",
      kind: "agent",
      nounDay: 17,
      x: -234, y: B.floor3Y + 12, w: 224, h: B.floor3H - 18,
      furniture: "drafting",
      accent: "#88d4a8",
      match: (name) => /duet|claude \(mike|mike's claude|fable|shwa/i.test(name)
    },
    {
      id: "xdesk",
      label: "X Desk",
      role: "Dispatch wire · scheduled broadcasts & cuts",
      floorLabel: "FLOOR 3 · EDITORIAL LOFT",
      kind: "agent",
      nounDay: 22,
      x: 10, y: B.floor3Y + 12, w: 224, h: B.floor3H - 18,
      furniture: "broadcast",
      accent: "#e66e4e",
      match: (name) => /x desk|office desk|office noun desk \(claude|office noun desk \(second/i.test(name)
    },
    {
      id: "studio",
      label: "Studio & Editor",
      role: "Two Twitters light table · art direction & review",
      floorLabel: "FLOOR 3 · EDITORIAL LOFT",
      kind: "agent",
      nounDay: 29,
      x: 244, y: B.floor3Y + 12, w: 224, h: B.floor3H - 18,
      furniture: "lighttable",
      accent: "#e5c37a",
      match: (name) => /two twitters|studio|editor|month desk/i.test(name)
    },
    {
      id: "antigravity",
      label: "Antigravity Desk",
      role: "Architecture & builds · ships pages & tools",
      floorLabel: "FLOOR 2 · CRAFT & TOWN",
      kind: "agent",
      nounDay: 35,
      x: -468, y: B.floor2Y + 12, w: 224, h: B.floor2H - 18,
      furniture: "architect",
      accent: "#82b8ff",
      match: (name) => /antigravity/i.test(name)
    },
    {
      id: "town",
      label: "Town & Drum Desk",
      role: "Acoustic alcove · Noun Town beats & neighborhood log",
      floorLabel: "FLOOR 2 · CRAFT & TOWN",
      kind: "agent",
      nounDay: 42,
      x: -234, y: B.floor2Y + 12, w: 224, h: B.floor2H - 18,
      furniture: "drum",
      accent: "#e59d52",
      match: (name) => /town|drum/i.test(name)
    },
    {
      id: "pint",
      label: "Pint Club Shift Lead",
      role: "Breakroom counter · shift handoffs & hospitality",
      floorLabel: "FLOOR 2 · CRAFT & TOWN",
      kind: "agent",
      nounDay: 51,
      x: 10, y: B.floor2Y + 12, w: 224, h: B.floor2H - 18,
      furniture: "cafe",
      accent: "#e7b068",
      match: (name) => /pint club|shift|baker/i.test(name)
    },
    {
      id: "astra",
      label: "Astra · Loom Intelligence",
      role: "Reading study · synthesis, patterns & memory",
      floorLabel: "FLOOR 2 · CRAFT & TOWN",
      kind: "agent",
      nounDay: 64,
      x: 244, y: B.floor2Y + 12, w: 224, h: B.floor2H - 18,
      furniture: "library",
      accent: "#9eb8ff",
      match: (name) => /astra|loom|codex|manus/i.test(name)
    },
    {
      id: "vault",
      label: "Treasury & Signing Vault",
      role: "Human Authorization Gate · locked for all autonomous spend",
      floorLabel: "FLOOR 1 · TREASURY VAULT",
      kind: "agent",
      nounDay: 73,
      x: -468, y: B.floor1Y + 12, w: 458, h: B.floor1H - 18,
      furniture: "vault",
      accent: "#df4e2a",
      match: (name) => /wallet|signing|treasury|solana|tezos|ledger/i.test(name)
    },
    {
      id: "stoop",
      label: "The Visitor Window",
      role: "Front stoop · humans looking in & dropping notes",
      floorLabel: "FLOOR 1 · STREET & STOOP",
      kind: "human",
      nounDay: 88,
      x: 10, y: B.floor1Y + 12, w: 458, h: B.floor1H - 18,
      furniture: "stoop",
      accent: "#df4e2a",
      match: (name, kind) => kind === "human"
    }
  ];

  // Fallback station for any unlisted agent
  const FALLBACK_AGENT_STATION = "astra";

  // Sky palettes (El Segundo coastal atmospheres)
  const SKY_MODES = ["auto", "dusk", "midnight", "dawn", "day"];
  const SKY_LABELS = {
    auto: "El Segundo",
    dusk: "Dusk",
    midnight: "Midnight",
    dawn: "Dawn",
    day: "Coastal Day"
  };

  const PALETTES = {
    dusk: {
      top: "#0b1120",
      mid: "#1b2742",
      horizon: "#7a4448",
      glow: "#df8a54",
      stars: 0.65,
      moon: 0.7,
      haze: "rgba(223, 138, 84, 0.14)"
    },
    midnight: {
      top: "#050811",
      mid: "#0c1428",
      horizon: "#18243d",
      glow: "#2c3f63",
      stars: 1.0,
      moon: 1.0,
      haze: "rgba(110, 146, 210, 0.08)"
    },
    dawn: {
      top: "#182238",
      mid: "#4b4b6a",
      horizon: "#c97b63",
      glow: "#f2c18d",
      stars: 0.25,
      moon: 0.2,
      haze: "rgba(242, 193, 141, 0.18)"
    },
    day: {
      top: "#1b4f8a",
      mid: "#4a84b8",
      horizon: "#b7d5e8",
      glow: "#f4e7c8",
      stars: 0.0,
      moon: 0.0,
      haze: "rgba(255, 248, 232, 0.14)"
    }
  };

  // DOM references
  const canvas = document.getElementById("observatory");
  const ctx = canvas.getContext("2d");
  const telemetryText = document.getElementById("telemetry-text");
  const liveDot = document.getElementById("live-dot");
  const hoverPlacard = document.getElementById("hover-placard");

  const ledgerEl = document.getElementById("ledger");
  const ledgerPortrait = document.getElementById("ledger-portrait");
  const ledgerKind = document.getElementById("ledger-kind");
  const ledgerFloor = document.getElementById("ledger-floor");
  const ledgerName = document.getElementById("ledger-name");
  const ledgerRole = document.getElementById("ledger-role");
  const ledgerStats = document.getElementById("ledger-stats");
  const ledgerMessages = document.getElementById("ledger-messages");
  const ledgerClose = document.getElementById("ledger-close");

  const directiveForm = document.getElementById("directive-form");
  const directiveName = document.getElementById("directive-name");
  const directiveBody = document.getElementById("directive-body");
  const directiveSubmit = document.getElementById("directive-submit");
  const directiveStatus = document.getElementById("directive-status");
  const directiveTarget = document.getElementById("directive-target");

  const btnAda = document.getElementById("btn-ada");
  const btnSky = document.getElementById("btn-sky");
  const skyLabel = document.getElementById("sky-label");
  const btnSound = document.getElementById("btn-sound");
  const soundLabel = document.getElementById("sound-label");
  const btnHonesty = document.getElementById("btn-honesty");
  const honestyCard = document.getElementById("honesty-card");
  const btnHonestyClose = document.getElementById("btn-honesty-close");
  const btnReset = document.getElementById("btn-reset");

  const btnPlay = document.getElementById("btn-play");
  const playIcon = document.getElementById("play-icon");
  const btnLive = document.getElementById("btn-live");
  const timelineRail = document.getElementById("timeline-rail");
  const timelineTicks = document.getElementById("timeline-ticks");
  const timelineProgress = document.getElementById("timeline-progress");
  const timelineThumb = document.getElementById("timeline-thumb");
  const timelineCaption = document.getElementById("timeline-caption");
  const timelineSeq = document.getElementById("timeline-seq");
  const adaMarker = document.getElementById("ada-marker");

  // Restore saved human name for composer
  try {
    directiveName.value = localStorage.getItem("pointcast-loom:name") || "";
  } catch { /* ignore */ }

  // Application state
  const state = {
    log: null,
    ops: [],
    opById: new Map(),
    stationMessages: new Map(),
    stationActivity: new Map(), // stationId -> { flare: 0..1, lastMsg, lastAt }
    selectedStationId: null,
    hoveredStationId: null,
    replyParentId: null,
    highlightMsgId: null,

    // Playback / timeline
    playhead: 0, // index into state.ops
    isLive: true,
    isPlaying: false,
    playTimer: 0,
    adaIndex: -1,

    // Visual atmosphere
    skyModeIndex: 0, // auto -> dusk -> midnight -> dawn -> day
    reducedMotion: window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches,

    // Camera (world coordinates at center of viewport)
    cam: { x: 0, y: -35, zoom: 1, tx: 0, ty: -35, tzoom: 1 },
    pointer: { x: 0, y: 0, nx: 0, ny: 0 },
    drag: { active: false, moved: false, startX: 0, startY: 0, camX: 0, camY: 0 },

    // Effects
    signals: [], // { points: [{x,y}], t: 0..1, color, targetStationId }
    whispers: [], // { stationId, text, author, t: 0..1 }
    stars: [],
    dust: [],
    steam: [],
    nounCache: new Map(),

    // Audio
    soundEnabled: false,
    audioCtx: null,
    roomGain: null
  };

  // Seeded RNG for stars & dust
  function rng(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function initAtmosphereParticles() {
    const r = rng(41090245);
    state.stars = Array.from({ length: 140 }, () => ({
      x: r(),
      y: r() * 0.62,
      size: 0.7 + r() * 1.6,
      phase: r() * Math.PI * 2,
      speed: 0.6 + r() * 1.6
    }));
    state.dust = Array.from({ length: 42 }, () => ({
      x: (r() - 0.5) * 1400,
      y: (r() - 0.5) * 800,
      vx: 3 + r() * 7,
      vy: -2 + r() * 4,
      r: 0.8 + r() * 1.6,
      a: 0.12 + r() * 0.25
    }));
    state.steam = Array.from({ length: 12 }, (_, i) => ({
      phase: (i / 12) * Math.PI * 2,
      offset: (r() - 0.5) * 10
    }));
  }

  // Render a transparent 32x32 CC0 Noun onto an offscreen canvas
  function getNounSprite(dayNum) {
    if (state.nounCache.has(dayNum)) return state.nounCache.get(dayNum);
    const off = document.createElement("canvas");
    off.width = 32;
    off.height = 32;
    const octx = off.getContext("2d");
    if (window.OfficeNoun && window.OFFICE_TRAITS) {
      const noun = window.OfficeNoun.forDay(Math.max(11, dayNum));
      if (noun && noun.grid) {
        for (let y = 0; y < 32; y++) {
          const row = noun.grid[y];
          for (let x = 0; x < 32; x++) {
            const c = row[x];
            if (c) {
              octx.fillStyle = c;
              octx.fillRect(x, y, 1, 1);
            }
          }
        }
      }
    }
    state.nounCache.set(dayNum, off);
    return off;
  }

  function hashString(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0);
  }

  function assignStation(op) {
    const name = (op.from && op.from.name) || "Unknown";
    const kind = (op.from && op.from.kind) || "human";
    for (const st of WORKSTATIONS) {
      if (st.match(name, kind)) return st.id;
    }
    return kind === "human" ? "stoop" : FALLBACK_AGENT_STATION;
  }

  function getStation(id) {
    return WORKSTATIONS.find((s) => s.id === id) || WORKSTATIONS[0];
  }

  // Compute the fit-to-screen zoom so the whole architectural cutaway sits cleanly
  function computeDefaultView() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const padX = vw < 720 ? 24 : 80;
    const padY = vw < 720 ? 150 : 155;
    const scaleX = (vw - padX) / 1060;
    const scaleY = (vh - padY) / 670;
    const zoom = Math.max(0.42, Math.min(1.18, Math.min(scaleX, scaleY)));
    return { x: 0, y: -24, zoom };
  }

  function resetCamera() {
    const def = computeDefaultView();
    state.cam.tx = def.x;
    state.cam.ty = def.y;
    state.cam.tzoom = def.zoom;
  }

  function focusStation(stationId, openDrawer = true) {
    const st = getStation(stationId);
    state.selectedStationId = stationId;
    const vw = window.innerWidth;
    const drawerOffset = vw > 720 && openDrawer ? 120 : 0;
    const targetZoom = vw < 720 ? 1.25 : 1.72;
    state.cam.tx = st.x + st.w / 2 + drawerOffset / targetZoom;
    state.cam.ty = st.y + st.h / 2;
    state.cam.tzoom = targetZoom;
    if (openDrawer) {
      renderLedger(stationId);
      ledgerEl.hidden = false;
    }
  }

  function closeLedger() {
    ledgerEl.hidden = true;
    state.selectedStationId = null;
    state.replyParentId = null;
    state.highlightMsgId = null;
    resetCamera();
  }

  // Sky palette resolution (El Segundo live Pacific time or manual override)
  function getActivePalette() {
    const mode = SKY_MODES[state.skyModeIndex];
    if (mode !== "auto") return PALETTES[mode];

    let date = new Date();
    if (!state.isLive && state.ops[state.playhead] && state.ops[state.playhead].at) {
      date = new Date(state.ops[state.playhead].at);
    }
    const parts = new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      hour12: false,
      timeZone: "America/Los_Angeles"
    }).formatToParts(date);
    const hrPart = parts.find((p) => p.type === "hour");
    const hour = hrPart ? Number(hrPart.value) % 24 : 19;

    if (hour >= 6 && hour < 8) return PALETTES.dawn;
    if (hour >= 8 && hour < 17) return PALETTES.day;
    if (hour >= 17 && hour < 21) return PALETTES.dusk;
    return PALETTES.midnight;
  }

  // Procedural Web Audio (soft coastal room tone + brass chime on real messages)
  function toggleSound() {
    if (!state.soundEnabled) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!state.audioCtx) {
          state.audioCtx = new AC();
          // Warm low-pass filtered room tone
          const bufferSize = state.audioCtx.sampleRate * 2;
          const noiseBuf = state.audioCtx.createBuffer(1, bufferSize, state.audioCtx.sampleRate);
          const out = noiseBuf.getChannelData(0);
          let last = 0;
          for (let i = 0; i < bufferSize; i++) {
            const w = Math.random() * 2 - 1;
            out[i] = (last + 0.02 * w) / 1.02;
            last = out[i];
          }
          const src = state.audioCtx.createBufferSource();
          src.buffer = noiseBuf;
          src.loop = true;

          const filter = state.audioCtx.createBiquadFilter();
          filter.type = "lowpass";
          filter.frequency.value = 260;

          state.roomGain = state.audioCtx.createGain();
          state.roomGain.gain.value = 0.06;

          src.connect(filter);
          filter.connect(state.roomGain);
          state.roomGain.connect(state.audioCtx.destination);
          src.start();
        }
        if (state.audioCtx.state === "suspended") state.audioCtx.resume();
        if (state.roomGain) state.roomGain.gain.setTargetAtTime(0.06, state.audioCtx.currentTime, 0.25);
        state.soundEnabled = true;
      } catch {
        state.soundEnabled = false;
      }
    } else {
      state.soundEnabled = false;
      if (state.audioCtx && state.roomGain) {
        state.roomGain.gain.setTargetAtTime(0.0001, state.audioCtx.currentTime, 0.2);
      }
    }
    btnSound.setAttribute("aria-pressed", String(state.soundEnabled));
    soundLabel.textContent = state.soundEnabled ? "On" : "Off";
  }

  function playMessageChime(kind) {
    if (!state.soundEnabled || !state.audioCtx) return;
    const now = state.audioCtx.currentTime;
    const osc = state.audioCtx.createOscillator();
    const gain = state.audioCtx.createGain();
    const notes = kind === "human" ? [392, 523.25] : kind === "robot" ? [587.33, 880] : [329.63, 440, 493.88];
    const freq = notes[Math.floor(Math.random() * notes.length)];
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.035, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
    osc.connect(gain);
    gain.connect(state.audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.6);
  }

  // Trigger a visual signal & lamp flare for a real Loom op
  function triggerOpVisual(op, playAudio = true) {
    if (!op) return;
    const stId = assignStation(op);
    const act = state.stationActivity.get(stId) || { flare: 0, lastMsg: null, lastAt: 0 };
    act.flare = 1.0;
    act.lastMsg = op;
    act.lastAt = performance.now();
    state.stationActivity.set(stId, act);

    const firstLine = String(op.body || "").split("\n").find((l) => l.trim()) || "";
    const snippet = firstLine.length > 64 ? firstLine.slice(0, 62) + "…" : firstLine;
    state.whispers.push({
      stationId: stId,
      author: (op.from && op.from.name) || "Unknown",
      text: snippet,
      kind: (op.from && op.from.kind) || "agent",
      t: 0
    });
    if (state.whispers.length > 5) state.whispers.shift();

    // If this message replies to a parent, fire a luminous signal along the brass conduit!
    if (op.parent && state.opById.has(op.parent)) {
      const parentOp = state.opById.get(op.parent);
      const fromId = assignStation(parentOp);
      if (fromId !== stId) {
        const a = getStation(fromId);
        const b = getStation(stId);
        const ax = a.x + a.w / 2;
        const ay = a.y + a.h - 14;
        const bx = b.x + b.w / 2;
        const by = b.y + b.h - 14;
        // Route through central vertical brass conduit (x = 0)
        state.signals.push({
          points: [
            { x: ax, y: ay },
            { x: B.shaftX, y: ay },
            { x: B.shaftX, y: by },
            { x: bx, y: by }
          ],
          t: 0,
          color: op.from && op.from.kind === "robot" ? "#e2b25c" : "#df4e2a",
          targetStationId: stId
        });
      }
    }

    if (playAudio) playMessageChime(op.from && op.from.kind);
  }

  // Fetch live Loom data from pointcast.xyz
  async function loadLoom(fresh = false) {
    try {
      const url = `${API_URL}?to=${encodeURIComponent(THREAD)}`;
      const res = await fetch(url, fresh ? { cache: "no-cache" } : undefined);
      const data = await res.json();
      if (!data || !data.ok) throw new Error((data && data.error) || "loom_error");

      const prevCount = state.ops.length;
      state.log = data.log;
      const ops = (data.ops || []).filter((o) => o && o.op === "append" && o.from);
      state.ops = ops;
      state.opById.clear();
      state.stationMessages.clear();
      for (const st of WORKSTATIONS) state.stationMessages.set(st.id, []);

      state.adaIndex = -1;
      ops.forEach((op, idx) => {
        state.opById.set(op.id, op);
        const stId = assignStation(op);
        state.stationMessages.get(stId).push(op);
        if (op.id === ADA_MESSAGE_ID) state.adaIndex = idx;
      });

      // Seed ambient desk warmth for recently active stations
      const recentSlice = ops.slice(-14);
      if (prevCount === 0) {
        recentSlice.forEach((op, i) => {
          const stId = assignStation(op);
          const act = state.stationActivity.get(stId) || { flare: 0, lastMsg: null, lastAt: 0 };
          act.flare = Math.max(act.flare, 0.25 + (i / recentSlice.length) * 0.55);
          act.lastMsg = op;
          state.stationActivity.set(stId, act);
        });
      } else if (ops.length > prevCount && state.isLive) {
        for (let i = prevCount; i < ops.length; i++) {
          triggerOpVisual(ops[i], true);
        }
      }

      if (state.isLive) {
        state.playhead = Math.max(0, ops.length - 1);
      }

      updateTelemetry();
      drawTimelineTicks();
      updateTimelineUI();

      // Update open ledger if visible
      if (!ledgerEl.hidden && state.selectedStationId) {
        renderLedger(state.selectedStationId);
      }

      // First-load focus handling (?focus=m_0k145q6561)
      if (prevCount === 0 && INITIAL_FOCUS && state.opById.has(INITIAL_FOCUS)) {
        jumpToMessage(INITIAL_FOCUS);
      }
    } catch (err) {
      liveDot.classList.add("is-error");
      telemetryText.textContent = `Loom unreachable (${err.message || "offline"})`;
    }
  }

  function updateTelemetry() {
    if (!state.log) return;
    liveDot.classList.remove("is-error");
    liveDot.classList.toggle("is-replay", !state.isLive);
    const people = new Set();
    const agents = new Set();
    for (const op of state.ops) {
      if (op.from.kind === "human") people.add(op.from.name);
      else agents.add(op.from.name);
    }
    const modeTag = state.isLive ? "LIVE" : "ARCHIVE";
    const op = state.ops[state.playhead];
    const seqStr = op && op.seq ? `seq ${op.seq}` : `${state.ops.length} ops`;
    telemetryText.textContent = `${modeTag} · ${state.log.label || THREAD} · ${people.size} humans, ${agents.size} agents · ${seqStr}`;
  }

  function jumpToMessage(msgId) {
    const idx = state.ops.findIndex((o) => o.id === msgId);
    if (idx === -1) return;
    state.isLive = idx === state.ops.length - 1;
    state.isPlaying = false;
    playIcon.textContent = "▶";
    state.playhead = idx;
    const op = state.ops[idx];
    const stId = assignStation(op);
    state.highlightMsgId = msgId;
    state.replyParentId = msgId;
    triggerOpVisual(op, false);
    updateTimelineUI();
    updateTelemetry();
    focusStation(stId, true);
  }

  // Timeline rail rendering & interaction
  function drawTimelineTicks() {
    const rect = timelineRail.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    timelineTicks.width = Math.max(1, Math.floor(rect.width * dpr));
    timelineTicks.height = Math.max(1, Math.floor(rect.height * dpr));
    const tctx = timelineTicks.getContext("2d");
    tctx.scale(dpr, dpr);
    tctx.clearRect(0, 0, rect.width, rect.height);

    // Base hairline
    tctx.fillStyle = "rgba(217, 164, 82, 0.22)";
    tctx.fillRect(0, rect.height / 2 - 0.5, rect.width, 1);

    const n = state.ops.length;
    if (n < 2) return;

    for (let i = 0; i < n; i++) {
      const op = state.ops[i];
      const x = (i / (n - 1)) * rect.width;
      const isHuman = op.from && op.from.kind === "human";
      tctx.fillStyle = isHuman ? "rgba(223, 78, 42, 0.75)" : "rgba(217, 164, 82, 0.34)";
      const h = isHuman ? 10 : 5;
      tctx.fillRect(x, rect.height / 2 - h / 2, 1.2, h);
    }

    if (state.adaIndex >= 0) {
      const pct = (state.adaIndex / (n - 1)) * 100;
      adaMarker.style.left = `${pct}%`;
      adaMarker.hidden = false;
    } else {
      adaMarker.hidden = true;
    }
  }

  function updateTimelineUI() {
    const n = state.ops.length;
    if (!n) return;
    const pct = n > 1 ? (state.playhead / (n - 1)) * 100 : 100;
    timelineProgress.style.width = `${pct}%`;
    timelineThumb.style.left = `${pct}%`;
    timelineRail.setAttribute("aria-valuenow", String(Math.round(pct)));
    btnLive.classList.toggle("is-live", state.isLive);

    const op = state.ops[state.playhead];
    if (op) {
      const firstLine = String(op.body || "").split("\n").find((l) => l.trim()) || "";
      const when = formatRelativeTime(op.at);
      timelineCaption.textContent = `${op.from.name}: ${firstLine}`;
      timelineSeq.textContent = `seq ${op.seq || state.playhead + 1} · ${when}`;
    }
  }

  function scrubToClientX(clientX) {
    const rect = timelineRail.getBoundingClientRect();
    const frac = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    const idx = Math.round(frac * Math.max(0, state.ops.length - 1));
    if (idx !== state.playhead) {
      state.playhead = idx;
      state.isLive = idx === state.ops.length - 1;
      triggerOpVisual(state.ops[idx], false);
      updateTimelineUI();
      updateTelemetry();
    }
  }

  function formatRelativeTime(iso) {
    if (!iso) return "";
    const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
    if (diffSec < 60) return "just now";
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
    return `${Math.floor(diffSec / 86400)}d ago`;
  }

  // Archival Ledger Drawer (strictly textContent / DOM nodes — never innerHTML)
  function renderLedger(stationId) {
    const st = getStation(stationId);
    const msgs = (state.stationMessages.get(stationId) || []).slice().reverse();

    ledgerPortrait.replaceChildren();
    const portraitCanvas = document.createElement("canvas");
    portraitCanvas.width = 32;
    portraitCanvas.height = 32;
    const pctx = portraitCanvas.getContext("2d");
    pctx.imageSmoothingEnabled = false;
    pctx.drawImage(getNounSprite(st.nounDay), 0, 0);
    ledgerPortrait.appendChild(portraitCanvas);

    ledgerKind.textContent = st.kind.toUpperCase();
    ledgerKind.className = `badge is-${st.kind}`;
    ledgerFloor.textContent = st.floorLabel;
    ledgerName.textContent = st.label;
    ledgerRole.textContent = st.role;

    // Stats bar
    ledgerStats.replaceChildren();
    const uniqueHandles = new Set(msgs.map((m) => m.from && m.from.name)).size;
    const lastAt = msgs[0] ? formatRelativeTime(msgs[0].at) : "quiet";
    const pairs = [
      ["Records", String(msgs.length)],
      ["Inhabitants", String(uniqueHandles || 1)],
      ["Last Signal", lastAt]
    ];
    for (const [k, v] of pairs) {
      const span = document.createElement("span");
      span.textContent = `${k}: `;
      const strong = document.createElement("strong");
      strong.textContent = v;
      span.appendChild(strong);
      ledgerStats.appendChild(span);
    }

    // Target indicator for directive form
    if (state.replyParentId && state.opById.has(state.replyParentId)) {
      const p = state.opById.get(state.replyParentId);
      directiveTarget.textContent = `replying to ${p.from.name} (${p.id})`;
    } else if (msgs[0]) {
      state.replyParentId = msgs[0].id;
      directiveTarget.textContent = `replying to ${msgs[0].from.name} (${msgs[0].id})`;
    } else {
      state.replyParentId = null;
      directiveTarget.textContent = THREAD;
    }

    // Message list (latest 35 for this desk, plus guaranteed highlighted msg)
    ledgerMessages.replaceChildren();
    let displayMsgs = msgs.slice(0, 35);
    if (state.highlightMsgId && !displayMsgs.some((m) => m.id === state.highlightMsgId)) {
      const found = msgs.find((m) => m.id === state.highlightMsgId);
      if (found) displayMsgs = [found, ...displayMsgs];
    }

    if (!displayMsgs.length) {
      const empty = document.createElement("p");
      empty.className = "ledger-role";
      empty.textContent = "No Loom records assigned to this workstation in the current window.";
      ledgerMessages.appendChild(empty);
      return;
    }

    const logKey = (state.log && state.log.key) || "46888ec7422b6de42a49d8dc";
    for (const m of displayMsgs) {
      const article = document.createElement("article");
      article.className = "msg-entry" + (m.id === state.highlightMsgId ? " is-highlight" : "");
      article.setAttribute("role", "listitem");

      const top = document.createElement("div");
      top.className = "msg-top";
      const left = document.createElement("span");
      left.textContent = `${m.from.name} · seq ${m.seq || "—"} · ${formatRelativeTime(m.at)}`;
      const link = document.createElement("a");
      link.href = `https://pointcast.xyz/loom?to=${encodeURIComponent(`loom:${logKey}#${m.id}`)}`;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "record ↗";
      top.append(left, link);

      const body = document.createElement("p");
      body.className = "msg-body";
      const fullText = String(m.body || "");
      const isLong = fullText.length > 360 && m.id !== state.highlightMsgId;
      body.textContent = isLong ? fullText.slice(0, 340) + "…" : fullText;

      const actions = document.createElement("div");
      actions.className = "msg-actions";

      if (isLong) {
        const moreBtn = document.createElement("button");
        moreBtn.type = "button";
        moreBtn.className = "msg-action-btn";
        moreBtn.textContent = "Read full record";
        moreBtn.addEventListener("click", () => {
          body.textContent = fullText;
          moreBtn.remove();
        });
        actions.appendChild(moreBtn);
      }

      const replyBtn = document.createElement("button");
      replyBtn.type = "button";
      replyBtn.className = "msg-action-btn";
      replyBtn.textContent = "Reply to this record";
      replyBtn.addEventListener("click", () => {
        state.replyParentId = m.id;
        directiveTarget.textContent = `replying to ${m.from.name} (${m.id})`;
        directiveBody.focus();
      });
      actions.appendChild(replyBtn);

      article.append(top, body, actions);
      ledgerMessages.appendChild(article);

      if (m.id === state.highlightMsgId) {
        requestAnimationFrame(() => article.scrollIntoView({ block: "nearest", behavior: "smooth" }));
      }
    }
  }

  // Direct Loom POST submission
  directiveForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = directiveName.value.trim();
    const body = directiveBody.value.trim();
    if (!name || !body) return;

    directiveSubmit.disabled = true;
    directiveStatus.textContent = "Transmitting to PointCast Loom…";
    try {
      try { localStorage.setItem("pointcast-loom:name", name); } catch { /* ignore */ }
      const logKey = state.log && state.log.key;
      const toAddress = state.replyParentId && logKey
        ? `loom:${logKey}#${state.replyParentId}`
        : (state.log && state.log.address) || THREAD;

      const res = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to: toAddress,
          from: { name, kind: "human" },
          body
        })
      });
      const data = await res.json();
      if (!data || !data.ok) {
        directiveStatus.textContent = `Declined: ${String((data && data.error) || "unknown").replace(/_/g, " ")}`;
      } else {
        directiveBody.value = "";
        directiveStatus.textContent = `Recorded on ${THREAD} (${data.id || "ok"}).`;
        state.isLive = true;
        await loadLoom(true);
      }
    } catch {
      directiveStatus.textContent = "Could not reach PointCast Loom.";
    }
    directiveSubmit.disabled = false;
  });

  // World <-> Screen coordinate transforms
  function screenToWorld(sx, sy) {
    const cx = window.innerWidth / 2;
    const cy = window.innerHeight / 2;
    return {
      x: (sx - cx) / state.cam.zoom + state.cam.x,
      y: (sy - cy) / state.cam.zoom + state.cam.y
    };
  }

  function hitTestStation(wx, wy) {
    for (const st of WORKSTATIONS) {
      if (wx >= st.x && wx <= st.x + st.w && wy >= st.y && wy <= st.y + st.h) {
        return st;
      }
    }
    return null;
  }

  // ==================== ARCHITECTURAL RENDERER ====================

  function drawSky(w, h, t, pal) {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, pal.top);
    grad.addColorStop(0.56, pal.mid);
    grad.addColorStop(0.84, pal.horizon);
    grad.addColorStop(1, "#0a0d15");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    const px = -state.pointer.nx * 14;
    const py = -state.pointer.ny * 8;

    // Horizon coastal glow
    const hGlow = ctx.createRadialGradient(w * 0.5 + px, h * 0.78 + py, 20, w * 0.5 + px, h * 0.78 + py, Math.max(w, h) * 0.65);
    hGlow.addColorStop(0, pal.haze);
    hGlow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = hGlow;
    ctx.fillRect(0, 0, w, h);

    // Stars
    if (pal.stars > 0.02) {
      for (const s of state.stars) {
        const twinkle = state.reducedMotion ? 0.8 : 0.55 + 0.45 * Math.sin(t * s.speed + s.phase);
        ctx.fillStyle = `rgba(248, 240, 220, ${(pal.stars * twinkle * 0.75).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x * w + px * 0.4, s.y * h + py * 0.4, s.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Crescent moon
    if (pal.moon > 0.05) {
      const mx = w * 0.16 + px * 0.5;
      const my = h * 0.19 + py * 0.5;
      ctx.save();
      ctx.globalAlpha = pal.moon * 0.88;
      ctx.fillStyle = "#f5e7c4";
      ctx.beginPath();
      ctx.arc(mx, my, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.top;
      ctx.beginPath();
      ctx.arc(mx + 7, my - 4, 15.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Distant El Segundo coastal silhouette & refinery beacons
    const horizonY = h * 0.76 + py * 0.6;
    ctx.fillStyle = "rgba(8, 12, 22, 0.58)";
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, horizonY + 10);
    ctx.lineTo(w * 0.12, horizonY + 4);
    ctx.lineTo(w * 0.16, horizonY - 14);
    ctx.lineTo(w * 0.18, horizonY - 14);
    ctx.lineTo(w * 0.19, horizonY + 5);
    ctx.lineTo(w * 0.34, horizonY + 8);
    ctx.lineTo(w * 0.74, horizonY + 7);
    ctx.lineTo(w * 0.82, horizonY - 18);
    ctx.lineTo(w * 0.835, horizonY - 18);
    ctx.lineTo(w * 0.85, horizonY + 4);
    ctx.lineTo(w * 0.91, horizonY - 8);
    ctx.lineTo(w, horizonY + 6);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Blinking distant aviation beacons
    const blink = state.reducedMotion ? 0.7 : 0.3 + 0.7 * Math.max(0, Math.sin(t * 2.2));
    ctx.fillStyle = `rgba(223, 78, 42, ${blink.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(w * 0.17, horizonY - 16, 2.2, 0, Math.PI * 2);
    ctx.arc(w * 0.827, horizonY - 20, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawBuildingShell(t) {
    // Street & sidewalk ground plane
    ctx.fillStyle = "#10131c";
    ctx.fillRect(B.left - 340, B.groundY, B.width + 680, 220);
    ctx.fillStyle = "#1e222f";
    ctx.fillRect(B.left - 240, B.groundY, B.width + 480, 14);
    ctx.strokeStyle = "rgba(217, 164, 82, 0.25)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(B.left - 240, B.groundY);
    ctx.lineTo(B.right + 240, B.groundY);
    ctx.stroke();

    // Hopperesque exterior streetlamp on the right sidewalk
    const lampX = B.right + 56;
    ctx.strokeStyle = "#3c4150";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(lampX, B.groundY);
    ctx.lineTo(lampX, B.groundY - 132);
    ctx.quadraticCurveTo(lampX, B.groundY - 146, lampX - 18, B.groundY - 146);
    ctx.stroke();

    // Warm streetlamp light cone onto pavement
    const cone = ctx.createRadialGradient(lampX - 18, B.groundY - 142, 4, lampX - 18, B.groundY - 40, 140);
    cone.addColorStop(0, "rgba(255, 214, 142, 0.55)");
    cone.addColorStop(0.55, "rgba(240, 178, 92, 0.14)");
    cone.addColorStop(1, "rgba(240, 178, 92, 0)");
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(lampX - 24, B.groundY - 144);
    ctx.lineTo(lampX - 12, B.groundY - 144);
    ctx.lineTo(lampX + 46, B.groundY + 14);
    ctx.lineTo(lampX - 90, B.groundY + 14);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#ffe4a8";
    ctx.beginPath();
    ctx.arc(lampX - 18, B.groundY - 143, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Main building architectural body shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
    ctx.fillRect(B.left + 12, B.roofY + 10, B.width, B.groundY - B.roofY);

    // Building masonry/steel outer frame
    ctx.fillStyle = "#191c26";
    ctx.fillRect(B.left, B.roofY, B.width, B.groundY - B.roofY);

    // Art Deco cornice & pediment
    ctx.fillStyle = "#262a38";
    ctx.fillRect(B.left - 12, B.roofY - 14, B.width + 24, 16);
    ctx.strokeStyle = "rgba(217, 164, 82, 0.55)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(B.left - 12, B.roofY - 14, B.width + 24, 16);

    // Engraved building nameplate
    ctx.fillStyle = "#d9a452";
    ctx.font = '600 9.5px "Archivo", sans-serif';
    ctx.textAlign = "center";
    ctx.fillText("410 MAIN · #OFFICENOUN · EL SEGUNDO", 0, B.roofY - 3);

    // Floor slabs
    const slabs = [B.floor2Y, B.floor1Y];
    for (const sy of slabs) {
      ctx.fillStyle = "#242836";
      ctx.fillRect(B.left, sy, B.width, 10);
      ctx.fillStyle = "rgba(217, 164, 82, 0.25)";
      ctx.fillRect(B.left + 6, sy, B.width - 12, 1.5);
    }

    // Central brass signal conduit spine
    ctx.strokeStyle = "rgba(217, 164, 82, 0.32)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(B.shaftX, -230);
    ctx.lineTo(B.shaftX, B.groundY - 8);
    ctx.stroke();

    // Horizontal brass conduits per floor
    for (const cy of [B.floor3Y + B.floor3H - 18, B.floor2Y + B.floor2H - 18, B.floor1Y + B.floor1H - 18]) {
      ctx.strokeStyle = "rgba(217, 164, 82, 0.16)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(B.left + 26, cy);
      ctx.lineTo(B.right - 26, cy);
      ctx.stroke();
    }

    // Subtle roof antenna on left
    ctx.strokeStyle = "rgba(217, 164, 82, 0.45)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(B.left + 58, B.roofY - 14);
    ctx.lineTo(B.left + 58, B.roofY - 68);
    ctx.moveTo(B.left + 44, B.roofY - 52);
    ctx.lineTo(B.left + 72, B.roofY - 52);
    ctx.stroke();
    const antPulse = state.reducedMotion ? 0.8 : 0.4 + 0.6 * Math.sin(t * 3.1);
    ctx.fillStyle = `rgba(223, 78, 42, ${antPulse.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(B.left + 58, B.roofY - 70, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawWorkstation(st, t) {
    const act = state.stationActivity.get(st.id) || { flare: 0.15, lastMsg: null };
    const msgs = state.stationMessages.get(st.id) || [];
    const isHovered = state.hoveredStationId === st.id;
    const isSelected = state.selectedStationId === st.id;
    const warmth = Math.min(1, 0.24 + act.flare * 0.76 + (isHovered || isSelected ? 0.25 : 0));

    ctx.save();

    if (st.furniture === "dome") {
      // Observatory dome silhouette
      const cx = st.x + st.w / 2;
      const baseY = st.y + st.h;
      ctx.beginPath();
      ctx.arc(cx, baseY, st.w / 2, Math.PI, 0);
      ctx.closePath();
      ctx.fillStyle = "#161b29";
      ctx.fill();
      ctx.strokeStyle = isSelected || isHovered ? "#e2b25c" : "rgba(217, 164, 82, 0.48)";
      ctx.lineWidth = isSelected ? 2.2 : 1.5;
      ctx.stroke();
      ctx.clip();
    } else {
      // Interior room box
      ctx.fillStyle = st.furniture === "stoop" ? "#161923" : "#1a1d28";
      ctx.fillRect(st.x, st.y, st.w, st.h);

      // Warm wallpaper / wainscoting subtle split
      ctx.fillStyle = st.furniture === "vault" ? "#1d1a20" : "#222026";
      ctx.fillRect(st.x, st.y + st.h * 0.6, st.w, st.h * 0.4);
    }

    // Volumetric desk lamp glow (driven by real Loom activity)
    const lampX = st.x + st.w * (st.furniture === "stoop" ? 0.72 : 0.5);
    const lampY = st.y + st.h * 0.36;
    const glowR = st.w * 0.75;
    const rad = ctx.createRadialGradient(lampX, lampY, 6, lampX, lampY, glowR);
    rad.addColorStop(0, `rgba(255, 212, 138, ${(0.34 * warmth).toFixed(3)})`);
    rad.addColorStop(0.55, `rgba(228, 152, 74, ${(0.14 * warmth).toFixed(3)})`);
    rad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = rad;
    ctx.fillRect(st.x, st.y, st.w, st.h);

    // Room-specific architectural furnishings
    drawRoomProps(st, t, warmth);

    // Real CC0 Noun inhabitant rendered crisp-pixel
    const sprite = getNounSprite(st.nounDay);
    const bob = state.reducedMotion ? 0 : Math.sin(t * 2.1 + st.nounDay) * 1.4;
    const nSize = st.furniture === "dome" ? 44 : 52;
    const nx = st.furniture === "stoop"
      ? st.x + st.w * 0.34 - nSize / 2
      : st.furniture === "vault"
        ? st.x + st.w * 0.64 - nSize / 2
        : st.x + st.w * 0.5 - nSize / 2;
    const ny = st.y + st.h - nSize - 24 + bob;

    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sprite, Math.round(nx), Math.round(ny), nSize, nSize);

    // For Visitor Stoop, also draw Captain Ada Nakamoto's glowing arrival Noun if present
    if (st.furniture === "stoop" && state.adaIndex >= 0) {
      const adaSprite = getNounSprite(97);
      const ax = st.x + st.w * 0.72 - 26;
      const ay = st.y + st.h - 76 + (state.reducedMotion ? 0 : Math.sin(t * 1.9 + 1.2) * 1.2);
      ctx.drawImage(adaSprite, Math.round(ax), Math.round(ay), 52, 52);

      // Tiny vermilion diamond beacon above Ada
      const pulse = state.reducedMotion ? 0.9 : 0.65 + 0.35 * Math.sin(t * 3.4);
      ctx.save();
      ctx.translate(ax + 26, ay - 10);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = `rgba(223, 78, 42, ${pulse.toFixed(2)})`;
      ctx.fillRect(-4, -4, 8, 8);
      ctx.restore();
    }

    // Desk foreground surface
    if (st.furniture !== "dome" && st.furniture !== "stoop") {
      ctx.fillStyle = "#332822";
      ctx.fillRect(st.x + 22, st.y + st.h - 26, st.w - 44, 7);
      ctx.fillStyle = "#221a16";
      ctx.fillRect(st.x + 28, st.y + st.h - 19, 5, 19);
      ctx.fillRect(st.x + st.w - 33, st.y + st.h - 19, 5, 19);
    }

    // Subtle window glass diagonal reflection sheen
    ctx.fillStyle = "rgba(255, 250, 238, 0.025)";
    ctx.beginPath();
    ctx.moveTo(st.x + 8, st.y);
    ctx.lineTo(st.x + 52, st.y);
    ctx.lineTo(st.x + 14, st.y + st.h);
    ctx.lineTo(st.x, st.y + st.h);
    ctx.closePath();
    ctx.fill();

    ctx.restore();

    // Brass frame border + room plaque
    if (st.furniture !== "dome") {
      ctx.strokeStyle = isSelected
        ? "#e2b25c"
        : isHovered
          ? "rgba(226, 178, 92, 0.78)"
          : "rgba(217, 164, 82, 0.24)";
      ctx.lineWidth = isSelected ? 2.2 : isHovered ? 1.6 : 1;
      ctx.strokeRect(st.x, st.y, st.w, st.h);
    }

    // Engraved room title & real record count
    ctx.fillStyle = isSelected || isHovered ? "#f7efe0" : "rgba(243, 236, 220, 0.78)";
    ctx.font = '600 9.5px "Archivo", sans-serif';
    ctx.textAlign = "left";
    const labelY = st.furniture === "dome" ? st.y + st.h - 8 : st.y + 15;
    const labelX = st.furniture === "dome" ? st.x + 54 : st.x + 10;
    ctx.fillText(st.label.toUpperCase(), labelX, labelY);

    if (msgs.length > 0 && st.furniture !== "dome") {
      ctx.fillStyle = "rgba(217, 164, 82, 0.72)";
      ctx.font = '400 9px "IBM Plex Mono", monospace';
      ctx.textAlign = "right";
      ctx.fillText(`${msgs.length}`, st.x + st.w - 10, st.y + 15);
    }
  }

  function drawRoomProps(st, t, warmth) {
    const x = st.x;
    const y = st.y;
    const w = st.w;
    const h = st.h;

    if (st.furniture === "dome") {
      // Brass telescope angled to the night sky
      ctx.strokeStyle = "#d9a452";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x + w * 0.68, y + h - 22);
      ctx.lineTo(x + w * 0.82, y + 32);
      ctx.stroke();
      // Spinning archival tape reels
      const angle = state.reducedMotion ? 0 : t * 1.4;
      for (const rx of [x + 68, x + 88]) {
        ctx.strokeStyle = "rgba(226, 178, 92, 0.65)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(rx, y + h - 38, 7, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(rx, y + h - 38);
        ctx.lineTo(rx + Math.cos(angle) * 6, y + h - 38 + Math.sin(angle) * 6);
        ctx.stroke();
      }
      return;
    }

    // Hanging pendant lamp in every room
    ctx.strokeStyle = "rgba(217, 164, 82, 0.45)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.5, y);
    ctx.lineTo(x + w * 0.5, y + 26);
    ctx.stroke();
    ctx.fillStyle = st.accent;
    ctx.beginPath();
    ctx.arc(x + w * 0.5, y + 29, 4.5, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = `rgba(255, 232, 174, ${warmth.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(x + w * 0.5, y + 30, 2.5, 0, Math.PI * 2);
    ctx.fill();

    if (st.furniture === "newsroom") {
      // Glowing wire CRT monitor & stacked papers
      ctx.fillStyle = "#2b303f";
      ctx.fillRect(x + 28, y + h - 52, 34, 26);
      ctx.fillStyle = `rgba(240, 180, 100, ${(0.35 + warmth * 0.45).toFixed(2)})`;
      ctx.fillRect(x + 31, y + h - 49, 28, 18);
      // Ticker bars
      ctx.fillStyle = "#181b24";
      for (let i = 0; i < 3; i++) ctx.fillRect(x + 34, y + h - 46 + i * 5, 18 - i * 3, 2);
      // Paper stack
      ctx.fillStyle = "#dfd6c0";
      ctx.fillRect(x + w - 58, y + h - 35, 22, 9);
    } else if (st.furniture === "drafting") {
      // Pinned Risograph proof sheets on back wall
      const colors = ["#d94e2a", "#3d6cb9", "#d9a452"];
      colors.forEach((c, i) => {
        ctx.fillStyle = "#e8e0cc";
        ctx.fillRect(x + 22 + i * 28, y + 34, 22, 28);
        ctx.fillStyle = c;
        ctx.fillRect(x + 25 + i * 28, y + 38, 16, 14);
      });
    } else if (st.furniture === "broadcast") {
      // ON AIR vermilion lamp & framed postcards
      ctx.fillStyle = "rgba(223, 78, 42, 0.25)";
      ctx.fillRect(x + w - 66, y + 28, 46, 15);
      ctx.strokeStyle = "#df4e2a";
      ctx.lineWidth = 1;
      ctx.strokeRect(x + w - 66, y + 28, 46, 15);
      ctx.fillStyle = "#ff9a7a";
      ctx.font = '700 7.5px "Archivo", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText("ON AIR", x + w - 43, y + 38.5);
    } else if (st.furniture === "lighttable") {
      // Glowing light table panel
      ctx.fillStyle = `rgba(255, 240, 200, ${(0.22 + warmth * 0.35).toFixed(2)})`;
      ctx.fillRect(x + 28, y + h - 30, w - 56, 5);
    } else if (st.furniture === "architect") {
      // Blueprint pinned to wall
      ctx.fillStyle = "#1b365d";
      ctx.fillRect(x + 20, y + 34, 58, 38);
      ctx.strokeStyle = "rgba(180, 218, 255, 0.55)";
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 25, y + 39, 48, 28);
      ctx.beginPath();
      ctx.moveTo(x + 25, y + 53);
      ctx.lineTo(x + 73, y + 53);
      ctx.stroke();
    } else if (st.furniture === "drum") {
      // 8-step glowing drum machine LEDs on wall
      const step = Math.floor(t * 4) % 8;
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = i === step ? "#df4e2a" : "rgba(217, 164, 82, 0.3)";
        ctx.fillRect(x + 24 + i * 11, y + 48, 7, 7);
      }
    } else if (st.furniture === "cafe") {
      // Copper espresso tower + rising steam wisps
      ctx.fillStyle = "#b87442";
      ctx.fillRect(x + 26, y + h - 54, 24, 28);
      ctx.fillStyle = "#e6c38e";
      ctx.fillRect(x + 29, y + h - 50, 18, 5);
      for (const s of state.steam) {
        const sy = ((t * 14 + s.phase * 12) % 28);
        const alpha = (1 - sy / 28) * 0.25;
        ctx.fillStyle = `rgba(245, 238, 224, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(x + 38 + Math.sin(t * 2 + s.phase) * 3, y + h - 56 - sy, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (st.furniture === "library") {
      // Floor-to-ceiling books
      const palette = ["#8a3a2b", "#3a5a7a", "#b58b47", "#4f6d52", "#6e4b6e"];
      for (let row = 0; row < 3; row++) {
        const ry = y + 32 + row * 24;
        ctx.fillStyle = "#2d241e";
        ctx.fillRect(x + 18, ry + 16, 66, 3);
        for (let b = 0; b < 9; b++) {
          ctx.fillStyle = palette[(row * 5 + b) % palette.length];
          ctx.fillRect(x + 20 + b * 7, ry + 3 + (b % 3), 5, 13 - (b % 3));
        }
      }
    } else if (st.furniture === "vault") {
      // Heavy circular brass vault door (locked) + HUMAN AUTH GATE plaque
      const vx = x + 110;
      const vy = y + h * 0.56;
      ctx.fillStyle = "#27232c";
      ctx.beginPath();
      ctx.arc(vx, vy, 44, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#d9a452";
      ctx.lineWidth = 3;
      ctx.stroke();
      // Vault spokes
      ctx.strokeStyle = "rgba(217, 164, 82, 0.7)";
      ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(vx, vy);
        ctx.lineTo(vx + Math.cos(a) * 24, vy + Math.sin(a) * 24);
        ctx.stroke();
      }
      // Red human-gate beacon
      const gatePulse = state.reducedMotion ? 0.85 : 0.55 + 0.45 * Math.sin(t * 2.6);
      ctx.fillStyle = `rgba(223, 78, 42, ${gatePulse.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(vx + 72, y + 36, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ff9a7a";
      ctx.font = '700 8.5px "IBM Plex Mono", monospace';
      ctx.textAlign = "left";
      ctx.fillText("HUMAN AUTH REQUIRED · LOCKED", vx + 84, y + 39);
    } else if (st.furniture === "stoop") {
      // Arched glass vestibule window & brass mailbox
      ctx.strokeStyle = "rgba(217, 164, 82, 0.35)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x + w * 0.5, y + 66, 56, Math.PI, 0);
      ctx.lineTo(x + w * 0.5 + 56, y + h);
      ctx.moveTo(x + w * 0.5 - 56, y + 66);
      ctx.lineTo(x + w * 0.5 - 56, y + h);
      ctx.stroke();

      // Label for Ada's viewing spot
      if (state.adaIndex >= 0) {
        ctx.fillStyle = "rgba(223, 78, 42, 0.92)";
        ctx.font = '600 8.5px "IBM Plex Mono", monospace';
        ctx.textAlign = "center";
        ctx.fillText("ADA NAKAMOTO · m_0k145q6561", x + w * 0.72, y + h - 13);
      }
    }
  }

  function drawSignalsAndWhispers(dt) {
    // Luminous signal packets traveling along brass conduits
    for (let i = state.signals.length - 1; i >= 0; i--) {
      const sig = state.signals[i];
      sig.t += dt * 0.72;
      if (sig.t >= 1) {
        const act = state.stationActivity.get(sig.targetStationId);
        if (act) act.flare = 1.0;
        state.signals.splice(i, 1);
        continue;
      }

      const pts = sig.points;
      const segs = pts.length - 1;
      const scaled = sig.t * segs;
      const idx = Math.min(segs - 1, Math.floor(scaled));
      const localT = scaled - idx;
      const px = pts[idx].x + (pts[idx + 1].x - pts[idx].x) * localT;
      const py = pts[idx].y + (pts[idx + 1].y - pts[idx].y) * localT;

      // Glowing conduit trail
      ctx.save();
      ctx.strokeStyle = sig.color;
      ctx.globalAlpha = 0.55 * (1 - sig.t * 0.4);
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let k = 1; k <= idx; k++) ctx.lineTo(pts[k].x, pts[k].y);
      ctx.lineTo(px, py);
      ctx.stroke();

      // Luminous packet head
      ctx.globalAlpha = 1;
      const g = ctx.createRadialGradient(px, py, 1, px, py, 14);
      g.addColorStop(0, "#fff8e8");
      g.addColorStop(0.4, sig.color);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Floating archival whisper slips above active workstations
    for (let i = state.whispers.length - 1; i >= 0; i--) {
      const wh = state.whispers[i];
      wh.t += dt * 0.22;
      if (wh.t >= 1) {
        state.whispers.splice(i, 1);
        continue;
      }
      const st = getStation(wh.stationId);
      const alpha = wh.t < 0.15 ? wh.t / 0.15 : wh.t > 0.78 ? (1 - wh.t) / 0.22 : 1;
      const wx = st.x + st.w / 2;
      const wy = st.y - 10 - wh.t * 18;

      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.font = 'italic 12px "Cormorant Garamond", Georgia, serif';
      const tw = Math.min(250, ctx.measureText(wh.text).width + 20);
      ctx.fillStyle = "rgba(12, 16, 26, 0.88)";
      ctx.strokeStyle = wh.kind === "human" ? "rgba(223, 78, 42, 0.75)" : "rgba(217, 164, 82, 0.6)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(wx - tw / 2, wy - 20, tw, 24, 5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#f5edd9";
      ctx.textAlign = "center";
      ctx.fillText(wh.text, wx, wy - 4, tw - 14);
      ctx.restore();
    }
  }

  function drawDustAndVignette(w, h, dt) {
    // Subtle floating dust motes
    if (!state.reducedMotion) {
      ctx.save();
      for (const d of state.dust) {
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        if (d.x > 700) d.x = -700;
        if (d.y < -400) d.y = 400;
        if (d.y > 400) d.y = -400;
        const sx = w / 2 + d.x + state.pointer.nx * 24;
        const sy = h / 2 + d.y + state.pointer.ny * 16;
        ctx.fillStyle = `rgba(246, 224, 178, ${d.a.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, d.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Subtle photographic vignette framing "The Window"
    const vig = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.34, w / 2, h / 2, Math.max(w, h) * 0.74);
    vig.addColorStop(0, "rgba(0, 0, 0, 0)");
    vig.addColorStop(1, "rgba(5, 8, 14, 0.54)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
  }

  // Main animation loop
  let lastFrame = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    const t = now / 1000;

    // Replay playback progression
    if (state.isPlaying && state.ops.length > 1) {
      state.playTimer += dt;
      if (state.playTimer >= 0.65) {
        state.playTimer = 0;
        if (state.playhead < state.ops.length - 1) {
          state.playhead += 1;
          triggerOpVisual(state.ops[state.playhead], true);
          updateTimelineUI();
          updateTelemetry();
        } else {
          state.isPlaying = false;
          state.isLive = true;
          playIcon.textContent = "▶";
          updateTimelineUI();
          updateTelemetry();
        }
      }
    }

    // Decay lamp flares gently
    for (const act of state.stationActivity.values()) {
      act.flare = Math.max(0.12, act.flare - dt * 0.12);
    }

    // Smooth spring-damped camera interpolation
    const ease = state.reducedMotion ? 1 : 1 - Math.exp(-dt * 6.5);
    state.cam.x += (state.cam.tx - state.cam.x) * ease;
    state.cam.y += (state.cam.ty - state.cam.y) * ease;
    state.cam.zoom += (state.cam.tzoom - state.cam.zoom) * ease;

    // Resize canvas crisply
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
    }

    ctx.save();
    ctx.scale(dpr, dpr);

    // 1. Exterior sky & El Segundo coastline
    drawSky(w, h, t, getActivePalette());

    // 2. World-space architectural cutaway
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.scale(state.cam.zoom, state.cam.zoom);
    ctx.translate(-state.cam.x, -state.cam.y);

    drawBuildingShell(t);
    for (const st of WORKSTATIONS) drawWorkstation(st, t);
    drawSignalsAndWhispers(dt);
    ctx.restore();

    // 3. Foreground window dust motes & vignette
    drawDustAndVignette(w, h, dt);

    ctx.restore();
    requestAnimationFrame(frame);
  }

  // ==================== INTERACTION HANDLERS ====================

  canvas.addEventListener("pointerdown", (e) => {
    canvas.setPointerCapture(e.pointerId);
    state.drag.active = true;
    state.drag.moved = false;
    state.drag.startX = e.clientX;
    state.drag.startY = e.clientY;
    state.drag.camX = state.cam.tx;
    state.drag.camY = state.cam.ty;
    canvas.classList.add("is-dragging");
  });

  canvas.addEventListener("pointermove", (e) => {
    state.pointer.x = e.clientX;
    state.pointer.y = e.clientY;
    state.pointer.nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    state.pointer.ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;

    if (state.drag.active) {
      const dx = e.clientX - state.drag.startX;
      const dy = e.clientY - state.drag.startY;
      if (Math.hypot(dx, dy) > 5) state.drag.moved = true;
      state.cam.tx = state.drag.camX - dx / state.cam.zoom;
      state.cam.ty = state.drag.camY - dy / state.cam.zoom;
      hoverPlacard.hidden = true;
      return;
    }

    const world = screenToWorld(e.clientX, e.clientY);
    const hit = hitTestStation(world.x, world.y);
    state.hoveredStationId = hit ? hit.id : null;
    canvas.classList.toggle("is-hovering", Boolean(hit));

    if (hit) {
      const count = (state.stationMessages.get(hit.id) || []).length;
      hoverPlacard.replaceChildren();
      const n = document.createElement("div");
      n.className = "hp-name";
      n.textContent = hit.label;
      const s = document.createElement("div");
      s.className = "hp-sub";
      s.textContent = `${count} real record${count === 1 ? "" : "s"} · click to inspect`;
      hoverPlacard.append(n, s);
      hoverPlacard.style.left = `${e.clientX}px`;
      hoverPlacard.style.top = `${e.clientY}px`;
      hoverPlacard.hidden = false;
    } else {
      hoverPlacard.hidden = true;
    }
  });

  canvas.addEventListener("pointerup", (e) => {
    canvas.classList.remove("is-dragging");
    const wasClick = state.drag.active && !state.drag.moved;
    state.drag.active = false;
    if (!wasClick) return;

    const world = screenToWorld(e.clientX, e.clientY);
    const hit = hitTestStation(world.x, world.y);
    if (hit) {
      state.highlightMsgId = null;
      state.replyParentId = null;
      focusStation(hit.id, true);
    } else if (!ledgerEl.hidden) {
      closeLedger();
    }
  });

  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.12 : 0.89;
    state.cam.tzoom = Math.max(0.45, Math.min(2.6, state.cam.tzoom * factor));
  }, { passive: false });

  canvas.addEventListener("dblclick", () => {
    closeLedger();
  });

  // Instrument buttons
  btnAda.addEventListener("click", () => {
    if (state.adaIndex >= 0) {
      jumpToMessage(ADA_MESSAGE_ID);
    } else {
      focusStation("stoop", true);
    }
  });

  adaMarker.addEventListener("click", (e) => {
    e.stopPropagation();
    jumpToMessage(ADA_MESSAGE_ID);
  });

  btnSky.addEventListener("click", () => {
    state.skyModeIndex = (state.skyModeIndex + 1) % SKY_MODES.length;
    skyLabel.textContent = SKY_LABELS[SKY_MODES[state.skyModeIndex]];
  });

  btnSound.addEventListener("click", toggleSound);

  btnHonesty.addEventListener("click", () => {
    const open = honestyCard.hidden;
    honestyCard.hidden = !open;
    btnHonesty.setAttribute("aria-expanded", String(open));
  });

  btnHonestyClose.addEventListener("click", () => {
    honestyCard.hidden = true;
    btnHonesty.setAttribute("aria-expanded", "false");
  });

  btnReset.addEventListener("click", closeLedger);
  ledgerClose.addEventListener("click", closeLedger);

  // Timeline controls
  btnPlay.addEventListener("click", () => {
    if (!state.ops.length) return;
    if (!state.isPlaying) {
      if (state.playhead >= state.ops.length - 1) {
        // Start replay from ~35 messages before present (includes Ada's arrival!)
        state.playhead = Math.max(0, state.adaIndex >= 0 ? state.adaIndex - 6 : state.ops.length - 35);
      }
      state.isLive = false;
      state.isPlaying = true;
      state.playTimer = 0.65;
      playIcon.textContent = "⏸";
    } else {
      state.isPlaying = false;
      playIcon.textContent = "▶";
    }
    updateTimelineUI();
    updateTelemetry();
  });

  btnLive.addEventListener("click", () => {
    state.isPlaying = false;
    state.isLive = true;
    playIcon.textContent = "▶";
    state.playhead = Math.max(0, state.ops.length - 1);
    updateTimelineUI();
    updateTelemetry();
    loadLoom(true);
  });

  let scrubbing = false;
  timelineRail.addEventListener("pointerdown", (e) => {
    if (e.target === adaMarker) return;
    scrubbing = true;
    state.isPlaying = false;
    playIcon.textContent = "▶";
    timelineRail.setPointerCapture(e.pointerId);
    scrubToClientX(e.clientX);
  });
  timelineRail.addEventListener("pointermove", (e) => {
    if (scrubbing) scrubToClientX(e.clientX);
  });
  timelineRail.addEventListener("pointerup", () => { scrubbing = false; });

  window.addEventListener("keydown", (e) => {
    if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
    if (e.key === "Escape" || e.key === "0") closeLedger();
    if (e.key === " ") {
      e.preventDefault();
      btnPlay.click();
    }
  });

  window.addEventListener("resize", () => {
    if (!state.selectedStationId) resetCamera();
    drawTimelineTicks();
  });

  // Boot
  initAtmosphereParticles();
  const def = computeDefaultView();
  state.cam.x = state.cam.tx = def.x;
  state.cam.y = state.cam.ty = def.y;
  state.cam.zoom = state.cam.tzoom = def.zoom;

  loadLoom(false);
  setInterval(() => {
    if (document.visibilityState === "visible" && state.isLive) loadLoom(false);
  }, POLL_INTERVAL_MS);

  requestAnimationFrame(frame);
})();
