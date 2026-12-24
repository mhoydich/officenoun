import {
  LOOM_API,
  POLL_MS,
  buildSpools,
  formatPacificDayLabel,
  formatPacificTime,
  formatQuietAgo,
  isQuietHour,
  mergeMessages,
  pacificMidnightMs,
  planRoomFetches,
  sortRowsChronological,
} from "./cloth-core.js";
import {
  computeLiveLayout,
  drawWoodenSpool,
  hitTestLiveRow,
  renderLiveLoom,
  renderStillPoster,
} from "./cloth-render.js";

const FETCH_TIMEOUT_MS = 10_000;
const MAX_CONCURRENCY = 4;
const DEFAULT_SPOOL_LIMIT = 18;
const MAX_ANIM_BURST = 12;
const SHUTTLE_MS = 620;
const BEAT_MS = 240;

const isStillMode = /(?:^|[?&])still=1(?:&|$)/.test(location.search);
const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

const stillWrap = document.getElementById("still-wrap");
const stillCanvas = document.getElementById("still-canvas");
const appShell = document.getElementById("app-shell");
const dayStamp = document.getElementById("day-stamp");
const statusLine = document.getElementById("status-line");
const btnSound = document.getElementById("btn-sound");
const btnRetry = document.getElementById("btn-retry");
const loomCanvas = document.getElementById("loom-canvas");
const unrollRail = document.getElementById("unroll-rail");
const unrollThumb = document.getElementById("unroll-thumb");
const btnTop = document.getElementById("btn-top");
const unrollHint = document.getElementById("unroll-hint");
const rowAnnounce = document.getElementById("row-announce");
const rowCard = document.getElementById("row-card");
const rowSwatch = document.getElementById("row-swatch");
const rowWho = document.getElementById("row-who");
const rowRole = document.getElementById("row-role");
const rowMeta = document.getElementById("row-meta");
const rowLink = document.getElementById("row-link");
const rowClose = document.getElementById("row-close");
const creelSub = document.getElementById("creel-sub");
const btnClearFilter = document.getElementById("btn-clear-filter");
const spoolList = document.getElementById("spool-list");
const btnMoreSpools = document.getElementById("btn-more-spools");

const state = {
  midnightMs: pacificMidnightMs(Date.now()),
  roomCursors: new Map(), // address -> { updatedAt, seq, count }
  rowMap: new Map(), // canonical id -> sanitized row (never holds post body)
  rows: [], // settled rows sorted oldest -> newest
  spools: [],
  loaded: false,
  polling: false,
  lastPollAt: 0,
  feedError: false,
  feedErrorAt: 0,
  scrollPx: 0,
  selectedId: null,
  filterSender: null,
  showAllSpools: false,
  soundOn: false,
  audioCtx: null,
  weaveQueue: [],
  anim: null,
  rafId: 0,
  layout: null,
};

function prefersReducedMotion() {
  return reducedMotionQuery.matches;
}

/** Optional dry wooden loom clack — NEVER initialized unless the user clicks sound: on. */
function playWoodClack(kind) {
  if (!state.soundOn || prefersReducedMotion()) return;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  if (!state.audioCtx) state.audioCtx = new Ctx();
  const ctx = state.audioCtx;
  if (ctx.state === "suspended") ctx.resume().catch(() => {});

  const now = ctx.currentTime;
  const dur = kind === "beat" ? 0.065 : 0.04;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) {
    const env = Math.pow(1 - i / len, kind === "beat" ? 2.4 : 3.2);
    data[i] = (Math.random() * 2 - 1) * env;
  }

  const src = ctx.createBufferSource();
  src.buffer = buf;

  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = kind === "beat" ? 260 : 880;
  filter.Q.value = kind === "beat" ? 2.2 : 3.5;

  const gain = ctx.createGain();
  gain.gain.value = kind === "beat" ? 0.14 : 0.06;

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start(now);
}

async function fetchJson(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return { ok: false, status: res.status, data: null };
    const data = await res.json();
    return { ok: true, status: res.status, data };
  } catch {
    return { ok: false, status: 0, data: null };
  } finally {
    clearTimeout(timer);
  }
}

async function runLimited(items, limit, worker) {
  const results = new Array(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const idx = next;
      next += 1;
      results[idx] = await worker(items[idx]);
    }
  });
  await Promise.all(workers);
  return results;
}

function maxScrollPx() {
  if (!state.layout) return 0;
  const totalH = state.rows.length * state.layout.rowH + 56;
  return Math.max(0, totalH - state.layout.visibleHeight);
}

function clampScroll(px) {
  return Math.max(0, Math.min(maxScrollPx(), px));
}

function resizeCanvas() {
  if (isStillMode || !loomCanvas) return;
  const rect = loomCanvas.getBoundingClientRect();
  const width = Math.max(260, Math.round(rect.width));
  const height = Math.max(320, Math.round(rect.height));
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  if (loomCanvas.width !== Math.round(width * dpr) || loomCanvas.height !== Math.round(height * dpr)) {
    loomCanvas.width = Math.round(width * dpr);
    loomCanvas.height = Math.round(height * dpr);
  }
  state.layout = computeLiveLayout(width, height);
  state.scrollPx = clampScroll(state.scrollPx);
}

function drawFrame() {
  if (isStillMode || !loomCanvas) return;
  if (!state.layout) resizeCanvas();
  const ctx = loomCanvas.getContext("2d");
  if (!ctx || !state.layout) return;
  const dpr = loomCanvas.width / state.layout.width;
  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  renderLiveLoom(ctx, state.layout, {
    rows: state.rows,
    scrollPx: state.scrollPx,
    anim: state.anim,
    filterSender: state.filterSender,
    selectedId: state.selectedId,
    loaded: state.loaded,
    feedError: state.feedError,
  });
  ctx.restore();
  updateUnrollChrome();
}

function updateUnrollChrome() {
  const max = maxScrollPx();
  const scrollable = max > 8;
  unrollRail.hidden = !scrollable;
  btnTop.hidden = state.scrollPx < 60;

  if (scrollable && state.layout) {
    const totalH = state.rows.length * state.layout.rowH + 56;
    const thumbPct = Math.max(10, Math.min(92, (state.layout.visibleHeight / totalH) * 100));
    const topPct = (state.scrollPx / max) * (100 - thumbPct);
    unrollThumb.style.height = `${thumbPct.toFixed(1)}%`;
    unrollThumb.style.top = `${topPct.toFixed(1)}%`;
  }

  if (state.rows.length === 0) {
    unrollHint.textContent = "every post since midnight pacific becomes one weft row.";
  } else if (state.filterSender) {
    const sp = state.spools.find((s) => s.senderKey === state.filterSender);
    const label = sp ? `${sp.name} (${sp.count})` : "filtered voice";
    unrollHint.textContent = `tracing ${label} · tap any row to inspect.`;
  } else if (scrollable && state.scrollPx < 20) {
    unrollHint.textContent = "scroll down to unroll earlier hours back to midnight.";
  } else {
    unrollHint.textContent = "tap any row to see who, which room, and when.";
  }
}

function roleLabel(role) {
  if (role === "collator") return "collator · thin grey";
  if (role === "bot") return "desk / bot";
  return "person";
}

function drawRowSwatch(row) {
  const ctx = rowSwatch.getContext("2d");
  if (!ctx) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  if (rowSwatch.width !== 44 * dpr || rowSwatch.height !== 28 * dpr) {
    rowSwatch.width = 44 * dpr;
    rowSwatch.height = 28 * dpr;
  }
  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, 44, 28);
  drawWoodenSpool(ctx, 2, 3, 40, 22, row.color, row.role === "collator" ? 0.5 : 0.85, row.role === "collator");
  ctx.restore();
}

function updateRowCard() {
  if (!state.selectedId) {
    rowCard.hidden = true;
    return;
  }
  const row = state.rows.find((r) => r.id === state.selectedId);
  if (!row) {
    state.selectedId = null;
    rowCard.hidden = true;
    return;
  }
  drawRowSwatch(row);
  // Plain text only — never post body, never HTML!
  rowWho.textContent = row.name;
  rowRole.textContent = roleLabel(row.role);
  rowMeta.textContent = `${row.roomLabel} · ${formatPacificTime(row.atMs)}`;
  rowLink.href = row.url;
  rowLink.textContent = "open post on the loom ↗";
  rowCard.style.borderLeftColor = row.color.base;
  rowCard.hidden = false;
  rowAnnounce.textContent = `${row.name}, ${row.roomLabel}, ${formatPacificTime(row.atMs)}.`;
}

function updateStatus() {
  const nowMs = Date.now();
  dayStamp.textContent = `${formatPacificDayLabel(nowMs)} · pacific`;

  if (!state.loaded && !state.feedError) {
    statusLine.textContent = "stringing the warp…";
    btnRetry.hidden = true;
    return;
  }

  if (state.feedError && state.rows.length === 0) {
    statusLine.textContent = "the loom feed is unreachable right now. holding the warp steady.";
    btnRetry.hidden = false;
    return;
  }

  const n = state.rows.length;
  if (n === 0) {
    statusLine.textContent = "quiet since midnight pacific. nothing moves until the first thread lands.";
    btnRetry.hidden = true;
    return;
  }

  const newest = state.rows[n - 1];
  const quiet = isQuietHour(state.rows, nowMs);
  const parts = [`${n} ${n === 1 ? "post" : "posts"} since midnight`, `${state.spools.length} ${state.spools.length === 1 ? "spool" : "spools"}`];
  if (quiet) {
    parts.push(`quiet hour · last thread ${formatQuietAgo(newest.atMs, nowMs)}`);
  } else {
    parts.push(`last thread ${formatQuietAgo(newest.atMs, nowMs)}`);
  }
  if (state.feedError) {
    parts.push(`feed paused (${formatPacificTime(state.feedErrorAt)})`);
  }
  statusLine.textContent = parts.join(" · ") + ".";
  btnRetry.hidden = !state.feedError;
}

function renderSpools() {
  const spools = state.spools;
  btnClearFilter.hidden = !state.filterSender;

  if (spools.length === 0) {
    creelSub.textContent = state.feedError
      ? "waiting for the feed to return"
      : "no spools wound yet today";
    const empty = document.createElement("li");
    empty.className = "spool-empty";
    empty.textContent = state.feedError
      ? "spools will fill once the loom answers."
      : "spools stay bare until someone posts.";
    spoolList.replaceChildren(empty);
    btnMoreSpools.hidden = true;
    return;
  }

  creelSub.textContent = `${spools.length} ${spools.length === 1 ? "name" : "names"} · tap a spool to trace its thread`;

  const limit = state.showAllSpools ? spools.length : Math.min(spools.length, DEFAULT_SPOOL_LIMIT);
  const frag = document.createDocumentFragment();
  const dpr = Math.min(2, window.devicePixelRatio || 1);

  for (let i = 0; i < limit; i += 1) {
    const sp = spools[i];
    const item = document.createElement("li");

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "spool-btn" + (state.filterSender === sp.senderKey ? " is-active" : "");
    btn.setAttribute("aria-pressed", String(state.filterSender === sp.senderKey));
    btn.setAttribute(
      "aria-label",
      `${sp.name}, ${sp.count} ${sp.count === 1 ? "post" : "posts"} today${sp.role === "collator" ? ", thin grey thread" : ""}`
    );

    const canvas = document.createElement("canvas");
    canvas.className = "spool-canvas";
    canvas.width = 52 * dpr;
    canvas.height = 28 * dpr;
    canvas.setAttribute("aria-hidden", "true");
    const cctx = canvas.getContext("2d");
    if (cctx) {
      cctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawWoodenSpool(cctx, 2, 3, 48, 22, sp.color, sp.fullness, sp.role === "collator");
    }

    const labelWrap = document.createElement("span");
    labelWrap.className = "spool-label";

    const nameEl = document.createElement("span");
    nameEl.className = "spool-name";
    nameEl.textContent = sp.name; // plain text only, already cut at 40 chars
    labelWrap.append(nameEl);

    if (sp.role === "collator" || sp.role === "human") {
      const tag = document.createElement("span");
      tag.className = "spool-tag";
      tag.textContent = sp.role === "collator" ? "thin grey thread" : "person";
      labelWrap.append(tag);
    }

    const countEl = document.createElement("span");
    countEl.className = "spool-count";
    countEl.textContent = String(sp.count);

    btn.append(canvas, labelWrap, countEl);
    btn.addEventListener("click", () => {
      state.filterSender = state.filterSender === sp.senderKey ? null : sp.senderKey;
      if (state.filterSender && state.layout) {
        // Scroll gently to the newest pick by this sender if it is below the viewport.
        for (let d = 0; d < state.rows.length; d += 1) {
          const r = state.rows[state.rows.length - 1 - d];
          if (r.senderKey === state.filterSender) {
            const targetTop = d * state.layout.rowH;
            if (targetTop < state.scrollPx || targetTop > state.scrollPx + state.layout.visibleHeight - state.layout.rowH) {
              state.scrollPx = clampScroll(Math.max(0, targetTop - state.layout.rowH * 3));
            }
            break;
          }
        }
      }
      renderSpools();
      drawFrame();
    });

    item.append(btn);
    frag.append(item);
  }

  spoolList.replaceChildren(frag);

  if (spools.length > DEFAULT_SPOOL_LIMIT) {
    btnMoreSpools.hidden = false;
    btnMoreSpools.textContent = state.showAllSpools
      ? `show top ${DEFAULT_SPOOL_LIMIT} spools`
      : `show all ${spools.length} spools`;
  } else {
    btnMoreSpools.hidden = true;
  }
}

/** Stop any active weave animation and settle queued rows immediately (used for reduced motion). */
function flushWeaveQueueImmediately() {
  if (state.rafId) {
    cancelAnimationFrame(state.rafId);
    state.rafId = 0;
  }
  if (state.anim) {
    state.rows.push(state.anim.row);
    state.anim = null;
  }
  while (state.weaveQueue.length > 0) {
    state.rows.push(state.weaveQueue.shift());
  }
  state.rows.sort((a, b) => (a.atMs - b.atMs) || a.id.localeCompare(b.id));
  state.spools = buildSpools(state.rows);
}

/** Run the shuttle -> beater -> cloth-roll loop ONLY while queued live rows are arriving. */
function pumpWeaveLoop(now) {
  if (prefersReducedMotion()) {
    flushWeaveQueueImmediately();
    renderSpools();
    updateStatus();
    drawFrame();
    return;
  }

  if (!state.anim) {
    const nextRow = state.weaveQueue.shift();
    if (!nextRow) {
      state.rafId = 0;
      drawFrame();
      return;
    }
    state.anim = {
      row: nextRow,
      chronIndex: state.rows.length,
      phase: "shuttle",
      startedAt: now,
      t: 0,
    };
    playWoodClack("shuttle");
  }

  const anim = state.anim;
  const elapsed = Math.max(0, now - anim.startedAt);

  if (anim.phase === "shuttle") {
    const raw = Math.min(1, elapsed / SHUTTLE_MS);
    // Smooth ease-in-out glide like a thrown wooden shuttle.
    anim.t = raw < 0.5 ? 2 * raw * raw : 1 - Math.pow(-2 * raw + 2, 2) / 2;
    if (raw >= 1) {
      anim.phase = "beat";
      anim.startedAt = now;
      anim.t = 0;
      playWoodClack("beat");
    }
  } else {
    const raw = Math.min(1, elapsed / BEAT_MS);
    anim.t = 1 - Math.pow(1 - raw, 3);
    if (raw >= 1) {
      state.rows.push(anim.row);
      state.rows.sort((a, b) => (a.atMs - b.atMs) || a.id.localeCompare(b.id));
      state.spools = buildSpools(state.rows);
      state.anim = null;
      renderSpools();
      updateStatus();
    }
  }

  drawFrame();

  if (state.anim || state.weaveQueue.length > 0) {
    state.rafId = requestAnimationFrame(pumpWeaveLoop);
  } else {
    state.rafId = 0;
  }
}

function startWeaveIfNeeded() {
  if (state.rafId || (!state.anim && state.weaveQueue.length === 0)) return;
  if (prefersReducedMotion()) {
    flushWeaveQueueImmediately();
    renderSpools();
    updateStatus();
    drawFrame();
    return;
  }
  state.rafId = requestAnimationFrame(pumpWeaveLoop);
}

/**
 * Gentle poll of the Loom API:
 * 1) One GET /api/loom?compact=1 request to list rooms with updatedAt.
 * 2) Diff updatedAt against known cursors.
 * 3) Fetch ONLY rooms that changed, using since=<seq>&only=new.
 */
async function pollLoom(isInitial = false) {
  if (state.polling) return;
  state.polling = true;
  state.lastPollAt = Date.now();

  try {
    // Handle midnight Pacific rollover cleanly while the page stays open.
    const todayMidnight = pacificMidnightMs(Date.now());
    if (todayMidnight !== state.midnightMs) {
      state.midnightMs = todayMidnight;
      state.roomCursors.clear();
      state.rowMap.clear();
      state.rows = [];
      state.spools = [];
      state.weaveQueue = [];
      state.anim = null;
      state.selectedId = null;
      state.filterSender = null;
      isInitial = true;
    }

    const dirRes = await fetchJson(`${LOOM_API}?compact=1`);
    if (!dirRes.ok || !dirRes.data || !Array.isArray(dirRes.data.logs)) {
      state.feedError = true;
      state.feedErrorAt = Date.now();
      state.loaded = true;
      if (isStillMode) {
        await drawStill();
      } else {
        updateStatus();
        renderSpools();
        drawFrame();
      }
      return;
    }

    const plan = planRoomFetches(dirRes.data.logs, state.roomCursors, state.midnightMs, {
      initial: isInitial,
    });

    let anyRoomFailed = false;
    const allAddedIds = [];

    if (plan.length > 0) {
      const results = await runLimited(plan, MAX_CONCURRENCY, async (job) => {
        const res = await fetchJson(job.url);
        return { job, res };
      });

      for (const { job, res } of results) {
        if (!res.ok || !res.data || !Array.isArray(res.data.messages)) {
          anyRoomFailed = true;
          continue;
        }
        const nextSeq = Number(res.data.seq) || job.since || 0;
        state.roomCursors.set(job.address, {
          updatedAt: job.updatedAt,
          seq: nextSeq,
          count: job.count,
        });
        const merged = mergeMessages(state.rowMap, res.data.log || { address: job.address, key: job.key }, res.data.messages, state.midnightMs);
        for (const id of merged.addedIds) allAddedIds.push(id);
      }
    }

    if (isInitial) {
      const planned = new Set(plan.map((j) => j.address));
      for (const entry of dirRes.data.logs) {
        if (!entry || !entry.address || planned.has(entry.address)) continue;
        if (entry.kind === "topic" || (Number(entry.count) || 0) > 1) {
          state.roomCursors.set(entry.address, {
            updatedAt: entry.updatedAt,
            seq: 0,
            count: Number(entry.count) || 0,
          });
        }
      }
    }

    state.feedError = anyRoomFailed && state.rowMap.size === 0;
    if (state.feedError) state.feedErrorAt = Date.now();
    state.loaded = true;

    if (isStillMode) {
      state.rows = sortRowsChronological(state.rowMap);
      state.spools = buildSpools(state.rows);
      await drawStill();
      return;
    }

    const allSorted = sortRowsChronological(state.rowMap);

    if (isInitial || prefersReducedMotion() || allAddedIds.length === 0) {
      flushWeaveQueueImmediately();
      state.rows = allSorted;
      state.spools = buildSpools(state.rows);
      updateStatus();
      renderSpools();
      updateRowCard();
      drawFrame();
    } else {
      // Queue newly arrived live posts so the shuttle weaves each one in!
      const addedSet = new Set(allAddedIds);
      const newlyArrived = allSorted.filter((r) => addedSet.has(r.id));
      const settled = allSorted.filter((r) => !addedSet.has(r.id));

      // Keep any huge sudden burst bounded so animation finishes crisply.
      if (newlyArrived.length > MAX_ANIM_BURST) {
        const instant = newlyArrived.slice(0, newlyArrived.length - MAX_ANIM_BURST);
        for (const r of instant) settled.push(r);
        newlyArrived.splice(0, newlyArrived.length - MAX_ANIM_BURST);
      }

      const queuedIds = new Set(state.weaveQueue.map((r) => r.id));
      if (state.anim) queuedIds.add(state.anim.row.id);

      state.rows = settled.filter((r) => !queuedIds.has(r.id));
      for (const r of newlyArrived) {
        if (!queuedIds.has(r.id)) state.weaveQueue.push(r);
      }
      state.spools = buildSpools(state.rows);
      updateStatus();
      renderSpools();
      drawFrame();
      startWeaveIfNeeded();
    }
  } finally {
    state.polling = false;
  }
}

async function drawStill() {
  if (!stillCanvas) return;
  stillWrap.hidden = false;
  if (appShell) appShell.hidden = true;
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      /* fallback system fonts still render cleanly */
    }
  }
  renderStillPoster(stillCanvas, {
    rows: state.rows,
    spools: state.spools,
    feedError: state.feedError,
    nowMs: Date.now(),
  });
  document.documentElement.dataset.stillReady = "true";
}

function selectRowByDisplayIndex(displayIdx, focusCard = false) {
  if (state.rows.length === 0 || !state.layout) return;
  const clamped = Math.max(0, Math.min(state.rows.length - 1, displayIdx));
  const row = state.rows[state.rows.length - 1 - clamped];
  if (!row) return;
  state.selectedId = row.id;

  // Ensure the selected row stays smoothly inside the loom window.
  const rowTop = clamped * state.layout.rowH;
  const rowBot = rowTop + state.layout.rowH;
  if (rowTop < state.scrollPx + state.layout.rowH) {
    state.scrollPx = clampScroll(rowTop - state.layout.rowH);
  } else if (rowBot > state.scrollPx + state.layout.visibleHeight - state.layout.rowH) {
    state.scrollPx = clampScroll(rowBot - state.layout.visibleHeight + state.layout.rowH);
  }

  updateRowCard();
  drawFrame();
  if (focusCard && !rowCard.hidden) {
    rowLink.focus({ preventScroll: true });
  }
}

function selectedDisplayIndex() {
  if (!state.selectedId) return -1;
  const idx = state.rows.findIndex((r) => r.id === state.selectedId);
  return idx === -1 ? -1 : state.rows.length - 1 - idx;
}

function bindLiveInteractions() {
  // Mouse wheel unrolling on the loom canvas.
  loomCanvas.addEventListener(
    "wheel",
    (e) => {
      const max = maxScrollPx();
      if (max <= 0) return;
      const next = clampScroll(state.scrollPx + e.deltaY);
      if (next !== state.scrollPx) {
        e.preventDefault();
        state.scrollPx = next;
        drawFrame();
      }
    },
    { passive: false }
  );

  // Pointer tap (select row) vs vertical drag (unroll cloth on touch & trackpad).
  let drag = null;
  loomCanvas.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    loomCanvas.setPointerCapture(e.pointerId);
    drag = {
      id: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startScroll: state.scrollPx,
      moved: false,
    };
  });

  loomCanvas.addEventListener("pointermove", (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const dy = e.clientY - drag.startY;
    const dx = e.clientX - drag.startX;
    if (!drag.moved && Math.hypot(dx, dy) > 8) {
      drag.moved = true;
    }
    if (drag.moved && maxScrollPx() > 0) {
      state.scrollPx = clampScroll(drag.startScroll - dy);
      drawFrame();
    }
  });

  loomCanvas.addEventListener("pointerup", (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const wasDrag = drag.moved;
    drag = null;
    if (wasDrag || !state.layout) return;
    const rect = loomCanvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const tapped = hitTestLiveRow(state.layout, state.rows, state.scrollPx, x, y);
    if (tapped) {
      state.selectedId = state.selectedId === tapped.id ? null : tapped.id;
      updateRowCard();
      drawFrame();
      if (state.selectedId && !rowCard.hidden) {
        rowCard.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "nearest" });
      }
    }
  });

  loomCanvas.addEventListener("pointercancel", () => {
    drag = null;
  });

  // Keyboard navigation across woven rows.
  loomCanvas.addEventListener("keydown", (e) => {
    if (state.rows.length === 0) return;
    const cur = selectedDisplayIndex();
    if (e.key === "ArrowDown") {
      e.preventDefault();
      selectRowByDisplayIndex(cur === -1 ? 0 : cur + 1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      selectRowByDisplayIndex(cur === -1 ? 0 : cur - 1);
    } else if (e.key === "PageDown") {
      e.preventDefault();
      selectRowByDisplayIndex((cur === -1 ? 0 : cur) + 15);
    } else if (e.key === "PageUp") {
      e.preventDefault();
      selectRowByDisplayIndex((cur === -1 ? 0 : cur) - 15);
    } else if (e.key === "Home") {
      e.preventDefault();
      selectRowByDisplayIndex(0);
    } else if (e.key === "End") {
      e.preventDefault();
      selectRowByDisplayIndex(state.rows.length - 1);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      selectRowByDisplayIndex(cur === -1 ? 0 : cur, true);
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (state.selectedId) {
        state.selectedId = null;
        updateRowCard();
        drawFrame();
        loomCanvas.focus({ preventScroll: true });
      } else if (state.filterSender) {
        state.filterSender = null;
        renderSpools();
        drawFrame();
      }
    }
  });

  rowClose.addEventListener("click", () => {
    state.selectedId = null;
    updateRowCard();
    drawFrame();
  });

  btnTop.addEventListener("click", () => {
    state.scrollPx = 0;
    drawFrame();
  });

  btnClearFilter.addEventListener("click", () => {
    state.filterSender = null;
    renderSpools();
    drawFrame();
  });

  btnMoreSpools.addEventListener("click", () => {
    state.showAllSpools = !state.showAllSpools;
    renderSpools();
  });

  btnSound.addEventListener("click", () => {
    state.soundOn = !state.soundOn;
    btnSound.setAttribute("aria-pressed", String(state.soundOn));
    btnSound.textContent = state.soundOn ? "sound: on" : "sound: off";
  });

  btnRetry.addEventListener("click", () => {
    pollLoom(state.roomCursors.size === 0);
  });

  reducedMotionQuery.addEventListener("change", () => {
    if (prefersReducedMotion()) {
      flushWeaveQueueImmediately();
      renderSpools();
      updateStatus();
      drawFrame();
    }
  });

  window.addEventListener("resize", () => {
    resizeCanvas();
    drawFrame();
  });

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && Date.now() - state.lastPollAt >= POLL_MS) {
      pollLoom(state.roomCursors.size === 0);
    }
  });
}

// ---- Boot ----
if (isStillMode) {
  stillWrap.hidden = false;
  if (appShell) appShell.hidden = true;
  pollLoom(true);
} else {
  resizeCanvas();
  updateStatus();
  renderSpools();
  drawFrame();
  bindLiveInteractions();
  pollLoom(true);

  // Ask for the room list once a minute, then only fetch changed rooms with since=.
  setInterval(() => {
    if (!document.hidden) pollLoom(false);
  }, POLL_MS);

  // Refresh the "last thread Xm ago / quiet hour" text gently once a minute without network calls.
  setInterval(() => {
    if (!document.hidden && state.loaded) updateStatus();
  }, POLL_MS);
}
