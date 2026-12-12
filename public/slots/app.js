(() => {
  "use strict";

  const NOUN_SYMBOLS = [
    { id: "office", label: "Office Noun", serial: "DAY-110", img: "./nouns/office-noun.svg", note: "laptop head · pink and purple noggles · purple tie" },
    { id: "mint", label: "The Mint", serial: "NM27-00-001", img: "./nouns/mint-noun.svg", note: "goldcoin · dollar-bling · green" },
    { id: "purple", label: "Purple Rain", serial: "NM27-PR-1984", img: "./nouns/purple-rain-noun.svg", note: "cloud · rain · purple" },
    { id: "googol", label: "Googol 10^100", serial: "NM27-GG-1998", img: "./nouns/googol-noun.svg", note: "earth · checker-RGB · computerblue" },
    { id: "bloom", label: "Pacific Bloom", serial: "NM27-01-001", img: "./nouns/pacific-bloom-noun.svg", note: "flower · wave · teal" },
    { id: "gift07", label: "Gift 07", serial: "NM-GO-12182026", img: "./nouns/gift-07-noun.svg", note: "saturn · pocket-pencil · foggrey" }
  ];

  const PRESS_EDITIONS = [
    { id: "pr", label: "NM27 · PURPLE RAIN", tag: "25 EDS · 0 TEZ" },
    { id: "gg", label: "NM27 · GOOGOL 10^100", tag: "25 EDS · 0 TEZ" },
    { id: "on", label: "DAY 110 · OFFICE NOUN", tag: "CC0 BREAKROOM" },
    { id: "pb", label: "PACIFIC BLOOM · 10", tag: "CALIFORNIA PRESS" },
    { id: "g7", label: "GIFT 07 · ANTIGRAVITY", tag: "LOOM CONDUIT" },
    { id: "pc", label: "POINTCAST × LOOM", tag: "PUBLIC LEDGER" }
  ];

  const PRESS_SEALS = [
    { id: "proof", label: "PRESS PROOF", tag: "INTAGLIO PLATE" },
    { id: "signed", label: "SIGNED BY DESK", tag: "OFFICENOUN.TEZ" },
    { id: "loom", label: "LOOM VERIFIED", tag: "READBACK OK" },
    { id: "zero", label: "ZERO CASH VALUE", tag: "COLLECTIBLE ART" },
    { id: "whole", label: "WHOLE NOUNS ONLY", tag: "NO NOGGLES-ONLY" },
    { id: "cc0", label: "CC0 PUBLIC DOMAIN", tag: "COPY THE FORMAT" }
  ];

  const DESK_OPERATORS = [
    { id: "office", label: "Office Noun", tag: "@officenoun" },
    { id: "claude", label: "Claude Desk", tag: "@claude" },
    { id: "anti", label: "Antigravity", tag: "@antigravity" },
    { id: "shwa", label: "Shwa Sites", tag: "@shwa" },
    { id: "sign", label: "Signing Desk", tag: "officenoun.tez" },
    { id: "grok", label: "Grok Scout", tag: "X desk" }
  ];

  const DESK_MISSIONS = [
    { id: "mint", label: "MINT 0 TEZ", tag: "#mint-queue" },
    { id: "loom", label: "SHIP TO LOOM", tag: "readback check" },
    { id: "tidings", label: "GOOD TIDINGS", tag: "#good-tidings" },
    { id: "pass", label: "PASS THE NOTE", tag: "nounsmoney.xyz" },
    { id: "tweet", label: "PROMOTE ON X", tag: "@officenoun" },
    { id: "press", label: "PRESS NEW NOTE", tag: "series 2027" }
  ];

  const DESK_CONSTRAINTS = [
    { id: "cc0", label: "CC0 WHOLE NOUNS", tag: "@nouns/assets" },
    { id: "streak", label: "DAILY STREAK", tag: "keep it warm" },
    { id: "zero", label: "NO CASH VALUE", tag: "honest art" },
    { id: "sha", label: "SHA-256 CHECKED", tag: "zero drops" },
    { id: "free", label: "ALL FREE EDITIONS", tag: "open studio" },
    { id: "break", label: "BREAKROOM APPROVED", tag: "copy the format" }
  ];

  const MACHINES = {
    breakroom: {
      title: "MACHINE 01 · THE BREAKROOM MINT",
      sub: "Match 3 CC0 whole Nouns for a Breakroom Jackpot · Press SPACE or pull the lever",
      allowHold: true,
      reels: [NOUN_SYMBOLS, NOUN_SYMBOLS, NOUN_SYMBOLS]
    },
    press2027: {
      title: "MACHINE 02 · SERIES 2027 NOTE PRESS",
      sub: "Stamp a custom banknote spec: Whole Noun × Edition × Pressroom Seal",
      allowHold: true,
      reels: [NOUN_SYMBOLS, PRESS_EDITIONS, PRESS_SEALS]
    },
    loomdesk: {
      title: "MACHINE 03 · LOOM DESK ROULETTE",
      sub: "Assign the next studio dispatch: Operator × Mission × Constraint",
      allowHold: true,
      reels: [DESK_OPERATORS, DESK_MISSIONS, DESK_CONSTRAINTS]
    }
  };

  const FORTUNES = [
    "Pencil head met Goldcoin at the microwave. Neither blinked.",
    "Facilities approved an extra 10-minute coffee break for the pressroom.",
    "The stapler stayed on the desk. The Loom log stayed clean.",
    "No wagers, no house edge, just crisp CC0 pixels on warm paper.",
    "Another day at the office. Another plate inked for zero tez.",
    "Gary walked faster in the hallway, so Noun pulled the lever twice."
  ];

  const state = {
    machine: "breakroom",
    spinning: false,
    autoRunning: false,
    sound: false,
    held: [false, false, false],
    current: [NOUN_SYMBOLS[0], NOUN_SYMBOLS[2], NOUN_SYMBOLS[3]],
    spins: 0,
    jackpots: 0,
    matches: 0,
    lastSlip: null,
    log: []
  };

  const STORAGE_KEY = "officenoun_nm_slots_v1";
  let audioCtx = null;

  const $ = (id) => document.getElementById(id);
  const cabinetEl = $("cabinet");
  const marqueeTitleEl = $("marqueeTitle");
  const marqueeSubEl = $("marqueeSub");
  const reelEls = [$("reel0"), $("reel1"), $("reel2")];
  const holdBtns = [$("hold0"), $("hold1"), $("hold2")];
  const spinBtn = $("spinBtn");
  const autoBtn = $("autoBtn");
  const soundBtn = $("soundBtn");
  const leverBtn = $("leverBtn");
  const resultBadge = $("resultBadge");
  const resultText = $("resultText");
  const resultSerial = $("resultSerial");
  const statSpins = $("statSpins");
  const statJackpots = $("statJackpots");
  const statMatches = $("statMatches");
  const slipPreview = $("slipPreview");
  const downloadSlipBtn = $("downloadSlipBtn");
  const tweetSlipLink = $("tweetSlipLink");
  const copyLoomBtn = $("copyLoomBtn");
  const runLogEl = $("runLog");
  const logCountEl = $("logCount");
  const loomPulseEl = $("loomPulse");
  const pendingSerial = resultSerial.textContent;
  const pendingPreview = slipPreview.textContent;
  const emptyTweet = tweetSlipLink.href;

  function loadStats() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (saved && typeof saved.spins === "number") {
        state.spins = saved.spins;
        state.jackpots = saved.jackpots || 0;
        state.matches = saved.matches || 0;
        state.log = Array.isArray(saved.log) ? saved.log.slice(0, 18) : [];
      }
    } catch {
      // Ignore storage errors in sandboxed iframes
    }
  }

  function saveStats() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          spins: state.spins,
          jackpots: state.jackpots,
          matches: state.matches,
          log: state.log.slice(0, 18)
        })
      );
    } catch {
      // Ignore storage errors
    }
  }

  function beep(freq, durationMs, type = "square", gainVal = 0.04) {
    if (!state.sound) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.value = gainVal;
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + durationMs / 1000);
    } catch {
      // Audio unavailable
    }
  }

  function renderReel(idx, item, hit = false) {
    const box = reelEls[idx];
    box.replaceChildren();
    box.classList.toggle("held", state.held[idx]);
    box.classList.toggle("hit", hit);

    if (item.img) {
      const img = document.createElement("img");
      img.className = "reel-img";
      img.src = item.img;
      img.width = 96;
      img.height = 96;
      img.alt = item.label + " CC0 whole Noun";
      box.append(img);

      const tag = document.createElement("div");
      tag.className = "reel-tag";
      tag.textContent = item.serial;
      box.append(tag);

      const lbl = document.createElement("div");
      lbl.className = "reel-label";
      lbl.textContent = item.label;
      box.append(lbl);
    } else {
      const card = document.createElement("div");
      card.className = "reel-text-big";
      card.textContent = item.label;
      box.append(card);

      const tag = document.createElement("div");
      tag.className = "reel-tag";
      tag.style.marginTop = "10px";
      tag.textContent = item.tag || "";
      box.append(tag);
    }
  }

  function makeSerial(machineKey, picks, spinNum) {
    const code = picks.map((p) => p.id.slice(0, 2).toUpperCase()).join("");
    const num = String(spinNum).padStart(4, "0");
    const prefix = machineKey === "breakroom" ? "ONM27" : machineKey === "press2027" ? "PR27" : "LOOM";
    return `${prefix}-${code}-${num}`;
  }

  function buildShareUrl() {
    const loc = window.location.href;
    if (loc.startsWith("http://") || loc.startsWith("https://")) return loc;
    return "https://officenoun-slots.mhoydich.workers.dev/";
  }

  function buildTweetText(slip) {
    const url = buildShareUrl();
    return [
      `pulled the lever on the Office Noun × Nouns Money breakroom slot machine (${slip.machineTitle.split("·")[1].trim()}).`,
      `hit: ${slip.combo} — ${slip.tierLabel} [${slip.serial}]`,
      `CC0 whole Nouns · 0 tez · zero cash value. try a spin: ${url}`,
      `@officenoun @NounsMoney`
    ].join("\n\n");
  }

  function buildLoomLine(slip) {
    const url = buildShareUrl();
    return `BREAKROOM SLOTS [${slip.serial}] · ${slip.tierLabel} · ${slip.combo} · ${slip.summary} · play: ${url}`;
  }

  function renderStatsAndLog() {
    statSpins.textContent = String(state.spins);
    statJackpots.textContent = String(state.jackpots);
    statMatches.textContent = String(state.matches);
    logCountEl.textContent = `${state.log.length} slip${state.log.length === 1 ? "" : "s"}`;

    runLogEl.replaceChildren();
    if (!state.log.length) {
      const li = document.createElement("li");
      li.textContent = "No spins recorded yet. Pull the lever or run the 5× machine demo.";
      runLogEl.append(li);
      return;
    }
    for (const entry of state.log.slice(0, 12)) {
      const li = document.createElement("li");
      const strong = document.createElement("strong");
      strong.textContent = `[${entry.serial}] ${entry.tierLabel}`;
      const br = document.createElement("br");
      const span = document.createElement("span");
      span.textContent = `${entry.combo} — ${entry.summary}`;
      li.append(strong, br, span);
      runLogEl.append(li);
    }
  }

  function renderSlip(slip) {
    state.lastSlip = slip;
    slipPreview.replaceChildren();

    const line1 = document.createElement("div");
    const strong = document.createElement("strong");
    strong.textContent = `${slip.serial} · ${slip.tierLabel}`;
    line1.append(strong);

    const line2 = document.createElement("div");
    line2.style.marginTop = "4px";
    line2.textContent = slip.combo;

    const line3 = document.createElement("div");
    line3.style.marginTop = "4px";
    line3.style.color = "#575965";
    line3.textContent = slip.summary;

    slipPreview.append(line1, line2, line3);

    const tweetIntent = "https://x.com/intent/tweet?text=" + encodeURIComponent(buildTweetText(slip));
    tweetSlipLink.href = tweetIntent;
  }

  function evaluateSpin(machineKey, picks) {
    const serial = makeSerial(machineKey, picks, state.spins);
    const combo = picks.map((p) => p.label).join("  ×  ");
    const m = MACHINES[machineKey];

    if (machineKey === "breakroom") {
      const [a, b, c] = picks;
      if (a.id === b.id && b.id === c.id) {
        state.jackpots += 1;
        return {
          tier: "jackpot",
          tierLabel: "BREAKROOM JACKPOT (3 OF A KIND)",
          serial,
          combo,
          machineTitle: m.title,
          summary: `Triple ${a.label}! Breakroom siren rings softly; stamped CC0 Collector Slip ${serial}.`,
          hitReels: [true, true, true]
        };
      }
      if (a.id === b.id || b.id === c.id || a.id === c.id) {
        state.matches += 1;
        const matched = a.id === b.id ? a : c;
        return {
          tier: "match",
          tierLabel: "DESK MATCH (2 OF A KIND)",
          serial,
          combo,
          machineTitle: m.title,
          summary: `Two ${matched.label} plates lined up. Hold those two reels and pull again for triple!`,
          hitReels: [a.id === b.id || a.id === c.id, a.id === b.id || b.id === c.id, a.id === c.id || b.id === c.id]
        };
      }
      const fortune = FORTUNES[state.spins % FORTUNES.length];
      return {
        tier: "normal",
        tierLabel: "OFFICE FORTUNE",
        serial,
        combo,
        machineTitle: m.title,
        summary: fortune,
        hitReels: [false, false, false]
      };
    }

    if (machineKey === "press2027") {
      const [noun, ed, seal] = picks;
      const isSpecial =
        (noun.id === "purple" && ed.id === "pr") ||
        (noun.id === "googol" && ed.id === "gg") ||
        (noun.id === "office" && ed.id === "on") ||
        (noun.id === "bloom" && ed.id === "pb") ||
        (noun.id === "gift07" && ed.id === "g7");
      if (isSpecial) {
        state.jackpots += 1;
        return {
          tier: "jackpot",
          tierLabel: "CANONICAL PLATE MATCH",
          serial,
          combo,
          machineTitle: m.title,
          summary: `Exact Series 2027 plate alignment (${noun.label} on ${ed.label}, ${seal.label}). Ready for #mint-queue!`,
          hitReels: [true, true, true]
        };
      }
      state.matches += 1;
      return {
        tier: "match",
        tierLabel: "CUSTOM REMIX PLATE",
        serial,
        combo,
        machineTitle: m.title,
        summary: `Pressed a fresh CC0 remix plate: ${noun.label} × ${ed.label} (${seal.label}).`,
        hitReels: [true, true, false]
      };
    }

    // loomdesk
    const [op, mission, rule] = picks;
    state.matches += 1;
    return {
      tier: "match",
      tierLabel: "LOOM DISPATCH ASSIGNED",
      serial,
      combo,
      machineTitle: m.title,
      summary: `${op.label} (${op.tag}) assigned to ${mission.label} under ${rule.label}.`,
      hitReels: [true, true, true]
    };
  }

  function randomPick(list) {
    return list[Math.floor(Math.random() * list.length)];
  }

  function spinOnce() {
    if (state.spinning) return Promise.resolve(null);
    state.spinning = true;
    spinBtn.disabled = true;
    cabinetEl.classList.add("spinning");
    cabinetEl.classList.remove("jackpot-flash");
    leverBtn.classList.add("pulled");
    setTimeout(() => leverBtn.classList.remove("pulled"), 260);

    const m = MACHINES[state.machine];
    const finalPicks = [0, 1, 2].map((i) => (state.held[i] ? state.current[i] : randomPick(m.reels[i])));
    const stopTimes = [420, 680, 940];
    const start = performance.now();

    reelEls.forEach((box, i) => {
      if (!state.held[i]) {
        box.classList.add("spinning");
        box.classList.remove("hit");
      }
    });

    return new Promise((resolve) => {
      const interval = setInterval(() => {
        const elapsed = performance.now() - start;
        let allStopped = true;
        for (let i = 0; i < 3; i++) {
          if (state.held[i] || elapsed >= stopTimes[i]) {
            if (reelEls[i].classList.contains("spinning")) {
              reelEls[i].classList.remove("spinning");
              renderReel(i, finalPicks[i], false);
              beep(320 + i * 110, 65, "triangle", 0.05);
            }
          } else {
            allStopped = false;
            renderReel(i, randomPick(m.reels[i]), false);
            beep(180 + Math.random() * 90, 22, "square", 0.02);
          }
        }
        if (allStopped) {
          clearInterval(interval);
          state.current = finalPicks;
          state.spins += 1;
          const slip = evaluateSpin(state.machine, finalPicks);
          // Render the stopped reels with the same released state as the hold buttons.
          state.held = [false, false, false];
          finalPicks.forEach((item, i) => renderReel(i, item, slip.hitReels[i]));

          resultBadge.textContent = slip.tierLabel;
          resultBadge.className = "readout-badge" + (slip.tier === "jackpot" ? " jackpot" : slip.tier === "match" ? " match" : "");
          resultText.textContent = slip.summary;
          resultSerial.textContent = `SLIP: ${slip.serial} · COMBO: ${slip.combo}`;

          if (slip.tier === "jackpot") {
            cabinetEl.classList.add("jackpot-flash");
            [523, 659, 784, 1046].forEach((f, idx) => setTimeout(() => beep(f, 110, "triangle", 0.06), idx * 95));
          } else if (slip.tier === "match") {
            [440, 554].forEach((f, idx) => setTimeout(() => beep(f, 80, "triangle", 0.045), idx * 80));
          }

          state.log.unshift(slip);
          state.log = state.log.slice(0, 18);
          holdBtns.forEach((btn, i) => {
            btn.classList.remove("active");
            btn.setAttribute("aria-pressed", "false");
            btn.textContent = `Hold ${i + 1}`;
          });

          renderSlip(slip);
          renderStatsAndLog();
          saveStats();

          cabinetEl.classList.remove("spinning");
          state.spinning = false;
          spinBtn.disabled = false;
          resolve(slip);
        }
      }, 65);
    });
  }

  async function runFiveSpinDemo() {
    if (state.autoRunning || state.spinning) return;
    state.autoRunning = true;
    autoBtn.disabled = true;
    autoBtn.textContent = "Running Machine (1/5)…";
    for (let i = 1; i <= 5; i++) {
      autoBtn.textContent = `Running Machine (${i}/5)…`;
      await spinOnce();
      if (i < 5) await new Promise((r) => setTimeout(r, 380));
    }
    state.autoRunning = false;
    autoBtn.disabled = false;
    autoBtn.textContent = "Run 5× Machine Demo";
  }

  function downloadSlipSvg() {
    const slip = state.lastSlip || {
      serial: "ONM27-INIT-0000",
      tierLabel: "BREAKROOM SPECIMEN",
      combo: state.current.map((p) => p.label).join(" × "),
      summary: "Office Noun × Nouns Money Breakroom Slip · CC0 · Zero Cash Value"
    };
    const escXml = (str) =>
      String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");

    // The summary has room for two lines of 13px monospace type.
    const lines = [""];
    for (const word of slip.summary.split(/\s+/)) {
      const line = lines.length - 1;
      const next = lines[line] ? lines[line] + " " + word : word;
      if (next.length > 68) lines.push(word);
      else lines[line] = next;
    }

    const svg = [
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 320" width="640" height="320">',
      '<rect width="640" height="320" fill="#f7f3e9" stroke="#17171b" stroke-width="6"/>',
      '<rect x="14" y="14" width="612" height="292" fill="none" stroke="#b5663f" stroke-width="2" stroke-dasharray="6 4"/>',
      '<rect x="26" y="26" width="588" height="44" fill="#17171b"/>',
      '<text x="42" y="54" fill="#ffe89e" font-family="monospace" font-size="18" font-weight="700">OFFICE NOUN × NOUNS MONEY · BREAKROOM SLIP</text>',
      `<text x="34" y="106" fill="#157a4e" font-family="monospace" font-size="16" font-weight="700">${escXml(slip.tierLabel)}</text>`,
      `<text x="34" y="138" fill="#17171b" font-family="monospace" font-size="22" font-weight="700">${escXml(slip.serial)}</text>`,
      `<text x="34" y="182" fill="#17171b" font-family="monospace" font-size="15">${escXml(slip.combo)}</text>`,
      ...lines.map((line, i) =>
        `<text x="34" y="${210 + i * 18}" fill="#575965" font-family="monospace" font-size="13">${escXml(line)}</text>`
      ),
      '<line x1="34" y1="252" x2="606" y2="252" stroke="#17171b" stroke-width="1"/>',
      '<text x="34" y="280" fill="#575965" font-family="monospace" font-size="12">CC0 COLLECTIBLE ART TOY · ZERO CASH VALUE · NO WAGERS · OFFICENOUN.XYZ</text>',
      "</svg>"
    ].join("");

    const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${slip.serial.toLowerCase()}.svg`;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function switchMachine(key) {
    if (!MACHINES[key] || state.spinning) return;
    state.machine = key;
    state.lastSlip = null;
    resultSerial.textContent = pendingSerial;
    slipPreview.textContent = pendingPreview;
    tweetSlipLink.href = emptyTweet;
    copyLoomBtn.textContent = "Copy Loom Line";
    cabinetEl.classList.remove("jackpot-flash");
    state.held = [false, false, false];
    const m = MACHINES[key];
    marqueeTitleEl.textContent = m.title;
    marqueeSubEl.textContent = m.sub;

    document.querySelectorAll(".tab-btn").forEach((btn) => {
      const active = btn.dataset.machine === key;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-selected", active ? "true" : "false");
    });

    state.current = [m.reels[0][0], m.reels[1][1] || m.reels[1][0], m.reels[2][2] || m.reels[2][0]];
    state.current.forEach((item, i) => renderReel(i, item, false));
    holdBtns.forEach((btn, i) => {
      btn.classList.remove("active");
      btn.setAttribute("aria-pressed", "false");
      btn.textContent = `Hold ${i + 1}`;
    });
    resultBadge.textContent = "MACHINE READY";
    resultBadge.className = "readout-badge";
    resultText.textContent = `Switched to ${m.title}. Pull the lever or press SPACE to run.`;
  }

  async function loadLoomPulse() {
    try {
      const res = await fetch("https://pointcast.xyz/api/loom?to=%23officenoun&limit=1");
      if (!res.ok) return;
      const data = await res.json();
      if (typeof data.seq === "number") {
        loomPulseEl.textContent = `#officenoun seq ${data.seq}`;
      }
    } catch {
      // Offline or CORS blocked
    }
  }

  // Event bindings
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchMachine(btn.dataset.machine));
  });

  holdBtns.forEach((btn, idx) => {
    btn.addEventListener("click", () => {
      if (state.spinning) return;
      state.held[idx] = !state.held[idx];
      btn.classList.toggle("active", state.held[idx]);
      btn.setAttribute("aria-pressed", state.held[idx] ? "true" : "false");
      btn.textContent = state.held[idx] ? `HELD ${idx + 1}` : `Hold ${idx + 1}`;
      reelEls[idx].classList.toggle("held", state.held[idx]);
      beep(state.held[idx] ? 620 : 280, 45, "sine", 0.04);
    });
  });

  spinBtn.addEventListener("click", () => spinOnce());
  leverBtn.addEventListener("click", () => spinOnce());
  autoBtn.addEventListener("click", () => runFiveSpinDemo());

  soundBtn.addEventListener("click", () => {
    state.sound = !state.sound;
    soundBtn.textContent = state.sound ? "Sound: On" : "Sound: Off";
    soundBtn.setAttribute("aria-pressed", state.sound ? "true" : "false");
    if (state.sound) beep(523, 70, "triangle", 0.05);
  });

  downloadSlipBtn.addEventListener("click", downloadSlipSvg);

  copyLoomBtn.addEventListener("click", async () => {
    const slip = state.lastSlip || {
      serial: "ONM27-INIT-0000",
      tierLabel: "BREAKROOM READY",
      combo: state.current.map((p) => p.label).join(" × "),
      summary: "Office Noun × Nouns Money Breakroom Slot Machines live!"
    };
    const text = buildLoomLine(slip);
    try {
      await navigator.clipboard.writeText(text);
      copyLoomBtn.textContent = "Copied Loom Line!";
      setTimeout(() => {
        copyLoomBtn.textContent = "Copy Loom Line";
      }, 1800);
    } catch {
      copyLoomBtn.textContent = "Select Slip Above";
    }
  });

  window.addEventListener("keydown", (e) => {
    if (e.code === "Space" && !e.repeat && document.activeElement?.tagName !== "BUTTON" && document.activeElement?.tagName !== "A") {
      e.preventDefault();
      spinOnce();
    }
  });

  // Boot
  loadStats();
  switchMachine("breakroom");
  renderStatsAndLog();
  loadLoomPulse();
})();
