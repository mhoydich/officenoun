(() => {
  "use strict";

  const DESK_URL = "https://pointcast.xyz/api/front-desk";
  const CREW_URL = "https://pointcast.xyz/api/loom?to=%23officenoun-crew";
  const COIN_MINT = "8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UKu";
  const DEX_URL = "https://api.dexscreener.com/token-pairs/v1/solana/" + COIN_MINT;

  const QUIET_MS = 60 * 60 * 1000;
  const POLL_MS = 60 * 1000;
  const TICK_MS = 30 * 1000;
  const FETCH_TIMEOUT_MS = 9000;

  const roofSign = document.getElementById("roof-sign");
  const facade = document.getElementById("facade");
  const caption = document.getElementById("caption");
  const noteCard = document.getElementById("note-card");
  const noteNoun = document.getElementById("note-noun");
  const noteName = document.getElementById("note-name");
  const noteMeta = document.getElementById("note-meta");
  const noteLine = document.getElementById("note-line");
  const noteClose = document.getElementById("note-close");

  const state = {
    deskOk: null,
    crewOk: null,
    dexOk: null,
    boostActive: false,
    bots: [],
    crewExact: new Map(),
    crewNorm: new Map(),
    litKeys: new Set(),
    selectedKey: null,
    cols: window.innerWidth <= 600 ? 3 : 4
  };

  function cleanText(raw) {
    return String(raw ?? "")
      .replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  function cut(raw, max) {
    const chars = [...cleanText(raw)];
    if (chars.length <= max) return chars.join("");
    return chars.slice(0, max - 1).join("").trimEnd() + "…";
  }

  function firstLine(raw) {
    const lines = String(raw ?? "").split(/\r?\n/);
    for (const line of lines) {
      const cleaned = cleanText(line);
      if (cleaned) return cut(cleaned, 120);
    }
    return "";
  }

  function normKey(name) {
    return cleanText(name).replace(/\s*\(.*$/, "").trim().toLowerCase();
  }

  function hashName(name) {
    let h = 2166136261;
    const s = normKey(name) || "bot";
    for (let i = 0; i < s.length; i += 1) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function drawWholeNoun(canvas, name) {
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, 32, 32);
    if (!window.OfficeNoun || !window.OFFICE_TRAITS) return;
    const day = 11 + (hashName(name) % 9000);
    const noun = window.OfficeNoun.forDay(day);
    if (!noun || !noun.grid) return;
    for (let y = 0; y < 32; y += 1) {
      const row = noun.grid[y];
      for (let x = 0; x < 32; x += 1) {
        const color = row[x];
        if (color) {
          ctx.fillStyle = color;
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
  }

  function formatAgo(ms, now) {
    const diff = Math.max(0, now - ms);
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "just now";
    if (mins < 60) return mins + "m ago";
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return hrs + "h ago";
    return Math.floor(hrs / 24) + "d ago";
  }

  async function fetchJson(url) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    try {
      const res = await fetch(url, { cache: "no-store", signal: controller.signal });
      if (!res.ok) return { ok: false, data: null };
      const data = await res.json();
      return { ok: true, data };
    } catch {
      return { ok: false, data: null };
    } finally {
      clearTimeout(timer);
    }
  }

  function parseVisitors(data) {
    if (!data || !Array.isArray(data.visitors)) return null;
    const byKey = new Map();
    for (const v of data.visitors) {
      if (!v || typeof v !== "object" || v.kind === "human") continue;
      const fullName = cleanText(v.name);
      const createdAt = Date.parse(v.created_at);
      if (!fullName || !Number.isFinite(createdAt)) continue;
      const key = normKey(fullName);
      if (!key) continue;
      const name = cut(fullName, 28);
      const purpose = cut(v.purpose, 100);
      const prev = byKey.get(key);
      if (!prev || createdAt > prev.createdAt) {
        byKey.set(key, { key, fullName, name, purpose, createdAt });
      }
    }
    return [...byKey.values()].sort((a, b) => a.createdAt - b.createdAt);
  }

  function parseCrew(data) {
    if (!data || !Array.isArray(data.messages)) return null;
    const exact = new Map();
    const norm = new Map();
    for (const m of data.messages) {
      if (!m || typeof m !== "object" || m.hidden || m.via) continue;
      const rawName = cleanText(m.from && m.from.name);
      const at = Date.parse(m.at);
      if (!rawName || !Number.isFinite(at)) continue;
      const entry = { at, line: firstLine(m.body) };
      const exactKey = rawName.toLowerCase();
      const shortKey = normKey(rawName);
      if (!exact.has(exactKey) || at >= exact.get(exactKey).at) exact.set(exactKey, entry);
      if (shortKey && (!norm.has(shortKey) || at >= norm.get(shortKey).at)) norm.set(shortKey, entry);
    }
    return { exact, norm };
  }

  function parseBoost(data) {
    if (!Array.isArray(data)) return null;
    return data.some(
      (pair) =>
        pair &&
        pair.baseToken &&
        pair.baseToken.address === COIN_MINT &&
        pair.boosts &&
        Number(pair.boosts.active) > 0
    );
  }

  function latestMessageFor(bot) {
    if (!state.crewOk) return null;
    return state.crewExact.get(bot.fullName.toLowerCase()) || state.crewNorm.get(bot.key) || null;
  }

  function buildSlots(now) {
    const activeBots = state.deskOk
      ? state.bots.map((bot) => {
          const msg = latestMessageFor(bot);
          const lastAt = Math.max(bot.createdAt, msg ? msg.at : 0);
          const age = now - lastAt;
          const lit = Number.isFinite(lastAt) && age < QUIET_MS && age >= -300000;
          return { ...bot, msg, lastAt, lit };
        })
      : [];

    const cols = state.cols;
    const minSlots = Math.max(12, activeBots.length + 3);
    const total = Math.ceil(minSlots / cols) * cols;
    const slots = activeBots.slice();
    while (slots.length < total) slots.push(null);
    return { activeBots, slots };
  }

  function updateNote(activeBots, now) {
    if (!state.selectedKey) {
      noteCard.hidden = true;
      return;
    }
    const bot = activeBots.find((b) => b.key === state.selectedKey);
    if (!bot) {
      state.selectedKey = null;
      noteCard.hidden = true;
      return;
    }

    drawWholeNoun(noteNoun, bot.name);
    noteName.textContent = bot.name;
    noteMeta.textContent =
      (bot.lit ? "light on" : "light off") + " · last active " + formatAgo(bot.lastAt, now);

    if (state.crewOk === false) {
      noteLine.textContent = bot.purpose
        ? "couldn't reach #officenoun-crew. front desk: " + bot.purpose
        : "couldn't reach #officenoun-crew.";
    } else if (bot.msg && bot.msg.line) {
      noteLine.textContent = bot.msg.line;
    } else if (bot.purpose) {
      noteLine.textContent = "punched in: " + bot.purpose;
    } else {
      noteLine.textContent = "no note in #officenoun-crew yet.";
    }
    noteCard.hidden = false;
  }

  function renderCaption(activeBots) {
    if (state.deskOk === null) {
      caption.textContent = "looking up at the windows.";
      return;
    }
    if (state.deskOk === false) {
      caption.textContent = "front desk is unreachable. windows stay dark.";
      return;
    }
    if (activeBots.length === 0) {
      caption.textContent =
        state.crewOk === false
          ? "nobody's in tonight. #officenoun-crew is unreachable."
          : "nobody's in tonight.";
      return;
    }
    const litCount = activeBots.filter((b) => b.lit).length;
    const parts = [activeBots.length + " in tonight"];
    if (litCount === 0) parts.push("all lights out");
    else parts.push(litCount + (litCount === 1 ? " light on" : " lights on"));
    if (state.crewOk === false) parts.push("#officenoun-crew unreachable");
    caption.textContent = parts.join(" · ") + ".";
  }

  function render() {
    const now = Date.now();
    roofSign.dataset.boost = state.dexOk && state.boostActive ? "on" : "off";

    const focusedKey =
      document.activeElement &&
      document.activeElement.closest &&
      document.activeElement.closest(".win[data-key]")
        ? document.activeElement.closest(".win[data-key]").dataset.key
        : null;

    const { activeBots, slots } = buildSlots(now);
    const nextLit = new Set();
    const frag = document.createDocumentFragment();

    for (const bot of slots) {
      const item = document.createElement("li");
      item.className = "slot";

      if (!bot) {
        const empty = document.createElement("div");
        empty.className = "win is-empty";
        empty.setAttribute("aria-hidden", "true");

        const pane = document.createElement("div");
        pane.className = "win-pane";
        const sill = document.createElement("div");
        sill.className = "win-sill";
        const label = document.createElement("span");
        label.className = "win-label";

        empty.append(pane, sill, label);
        item.append(empty);
        frag.append(item);
        continue;
      }

      const justLit = bot.lit && !state.litKeys.has(bot.key);
      if (bot.lit) nextLit.add(bot.key);

      const btn = document.createElement("button");
      btn.type = "button";
      btn.dataset.key = bot.key;
      btn.className =
        "win " +
        (bot.lit ? "is-lit" : "is-quiet") +
        (justLit ? " is-walking" : "") +
        (state.selectedKey === bot.key ? " is-selected" : "");
      btn.setAttribute("aria-pressed", String(state.selectedKey === bot.key));
      btn.setAttribute("aria-label", bot.name + (bot.lit ? ", light on" : ", light off"));

      const pane = document.createElement("div");
      pane.className = "win-pane";

      const canvas = document.createElement("canvas");
      canvas.className = "win-noun";
      canvas.width = 32;
      canvas.height = 32;
      canvas.setAttribute("aria-hidden", "true");
      drawWholeNoun(canvas, bot.name);
      pane.append(canvas);

      const sill = document.createElement("div");
      sill.className = "win-sill";

      const label = document.createElement("span");
      label.className = "win-label";
      label.textContent = bot.name;

      btn.append(pane, sill, label);
      btn.addEventListener("click", () => {
        const opening = state.selectedKey !== bot.key;
        state.selectedKey = opening ? bot.key : null;
        render();
        if (opening && !noteCard.hidden) {
          const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          noteCard.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "nearest" });
        }
      });

      item.append(btn);
      frag.append(item);
    }

    state.litKeys = nextLit;
    facade.replaceChildren(frag);
    if (focusedKey) {
      const target = facade.querySelector('.win[data-key="' + CSS.escape(focusedKey) + '"]');
      if (target) target.focus({ preventScroll: true });
    }
    renderCaption(activeBots);
    updateNote(activeBots, now);
  }

  async function refresh() {
    const [deskRes, crewRes, dexRes] = await Promise.all([
      fetchJson(DESK_URL),
      fetchJson(CREW_URL),
      fetchJson(DEX_URL)
    ]);

    const visitors = deskRes.ok ? parseVisitors(deskRes.data) : null;
    if (visitors) {
      state.deskOk = true;
      state.bots = visitors;
    } else {
      state.deskOk = false;
      state.bots = [];
    }

    const crew = crewRes.ok ? parseCrew(crewRes.data) : null;
    if (crew) {
      state.crewOk = true;
      state.crewExact = crew.exact;
      state.crewNorm = crew.norm;
    } else {
      state.crewOk = false;
      state.crewExact = new Map();
      state.crewNorm = new Map();
    }

    const boost = dexRes.ok ? parseBoost(dexRes.data) : null;
    if (boost !== null) {
      state.dexOk = true;
      state.boostActive = boost;
    } else {
      state.dexOk = false;
      state.boostActive = false;
    }

    render();
  }

  noteClose.addEventListener("click", () => {
    state.selectedKey = null;
    render();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && state.selectedKey) {
      state.selectedKey = null;
      render();
    }
  });

  window.addEventListener("resize", () => {
    const cols = window.innerWidth <= 600 ? 3 : 4;
    if (cols !== state.cols) {
      state.cols = cols;
      render();
    }
  });

  render();
  refresh();
  setInterval(() => {
    if (!document.hidden) refresh();
  }, POLL_MS);
  setInterval(() => {
    if (!document.hidden) render();
  }, TICK_MS);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) refresh();
  });
})();
