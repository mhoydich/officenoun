/* Just now: live cloth, stitching into #just-now, "at the same time:" facts,
   tap/arrow inspection, 20-second playback, 7-day folded shelf, and 1080x1350 sharing. */

import * as Q from "./rules.js";
import * as Sky from "./sky.js";
import * as Scene from "./scene.js";
import { playDay } from "./sound.js";

const $ = (id) => document.getElementById(id);
const DRUM_API = "https://pointcast.xyz/api/drum/signal";
const CHAIN_API = "https://pointcast.xyz/api/paper-chain";
const DRAND_DOORS = [
  "https://api.drand.sh",
  "https://api2.drand.sh",
  "https://api3.drand.sh",
  "https://drand.cloudflare.com"
];

const canvas = $("cloth");
const ctx = canvas.getContext("2d");
const calm = matchMedia("(prefers-reduced-motion: reduce)");

/* ---- state ---- */
let state = "idle"; // idle | careful
let todayIso = Sky.pacificParts(Date.now()).iso;
let viewDay = todayIso;
let roomStitches = [];
let localStitches = [];
let allStitches = Q.mergeStitches([], []);
let placedDayStitches = [];
let selectedId = null;
let hoverId = null;
let sewing = null; // { id, startSec }
let player = null;
let playMinute = null;
let birdSinging = null; // { minute, startSec }
let drumData = null;
let paperChainData = null;
const raceHexCache = new Map();
const racePending = new Map();
let layout = Scene.WIDE;
let startEpoch = performance.now();
let dirty = true;
let submitting = false;

/* ---- helpers ---- */
const nowSec = () => (performance.now() - startEpoch) / 1000;

function readUrl() {
  const sp = new URLSearchParams(location.search);
  const dayParam = sp.get("day");
  const stitchParam = sp.get("stitch") || (location.hash ? location.hash.slice(1) : "");
  return {
    day: Sky.isIsoDay(dayParam) ? dayParam : null,
    stitch: stitchParam ? stitchParam.trim() : null
  };
}

function updateUrl(day, stitchId, replace = false) {
  const u = new URL(location.href);
  if (day && day !== todayIso) u.searchParams.set("day", day);
  else if (stitchId) u.searchParams.set("day", day);
  else u.searchParams.delete("day");
  if (stitchId) u.searchParams.set("stitch", stitchId);
  else u.searchParams.delete("stitch");
  u.hash = "";
  const fn = replace ? "replaceState" : "pushState";
  try { history[fn](null, "", u.toString()); } catch {}
}

function currentMinuteFor(dayIso) {
  const p = Sky.pacificParts(Date.now());
  todayIso = p.iso;
  if (dayIso === todayIso) return p.minutesOfDay;
  if (dayIso > todayIso) return 0;
  return 1440;
}

function rebuildDay() {
  const times = Sky.sunTimes(viewDay);
  const displayMinute = currentMinuteFor(viewDay);
  const dayRaw = allStitches.filter((s) => s.day === viewDay);
  placedDayStitches = Q.placeDay(dayRaw, times.up, times.down, window.Cloth, 1440);
  const isToday = viewDay === todayIso;
  $("today-btn").hidden = isToday;
  $("past-note").hidden = isToday;
  const visibleCount = placedDayStitches.filter((s) => s.minute <= displayMinute + 15).length;
  canvas.setAttribute(
    "aria-label",
    `${Sky.dayLabel(viewDay, true)}'s cloth, ${isToday ? `woven from midnight to ${Sky.formatClock(displayMinute)} pacific` : "woven from midnight to midnight"}, with ${visibleCount} ${visibleCount === 1 ? "stitch" : "stitches"}. Tap a stitch or use arrow keys to read.`
  );
  dirty = true;
}

function syncLayout() {
  const narrow = window.innerWidth < 640;
  layout = narrow ? Scene.NARROW : Scene.WIDE;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const targetW = Math.round(layout.W * Math.min(1.5, dpr));
  const targetH = Math.round(layout.H * Math.min(1.5, dpr));
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }
  dirty = true;
}

/* ---- drand race winner lookup for a stitch timestamp ---- */
async function fetchDrandRound(n) {
  if (raceHexCache.has(n)) return raceHexCache.get(n);
  if (racePending.has(n)) return racePending.get(n);
  const R = window.RACE;
  if (!R || n < 1) return null;
  const round = R.round(n);
  const p = (async () => {
    for (const door of DRAND_DOORS) {
      const stop = new AbortController();
      const timer = setTimeout(() => stop.abort(), 3200);
      try {
        const res = await fetch(`${door}/${R.CHAIN}/public/${round}`, {
          signal: stop.signal,
          cache: "force-cache",
          credentials: "omit",
          referrerPolicy: "no-referrer"
        });
        if (res.ok) {
          const j = await res.json();
          if (Number(j.round) === round && R.isNumber(j.randomness)) {
            raceHexCache.set(n, j.randomness);
            return j.randomness;
          }
        }
      } catch {} finally {
        clearTimeout(timer);
      }
    }
    return null;
  })();
  racePending.set(n, p);
  const hex = await p;
  racePending.delete(n);
  return hex;
}

async function ensureRaceForStitch(stitch) {
  const R = window.RACE;
  if (!R || !stitch || !Number.isFinite(stitch.at)) return;
  const candidates = Q.candidateRaces(stitch.at, R);
  if (!candidates.length) return;
  await Promise.all(candidates.map((n) => fetchDrandRound(n)));
}

function sameTimeFactsFor(stitch) {
  const hexObj = Object.fromEntries(raceHexCache.entries());
  return Q.sameTime(stitch, {
    stitches: allStitches,
    race: window.RACE,
    horses: window.HORSES,
    raceHex: hexObj,
    drum: drumData,
    paperChain: paperChainData
  });
}

/* ---- selected stitch card ---- */
function renderDetail(stitch) {
  const box = $("detail");
  if (!stitch || state === "careful") {
    box.hidden = true;
    return;
  }
  const who = stitch.name ? `from ${stitch.name}` : "from somebody";
  $("d-meta").textContent = `${Sky.dayLabel(stitch.day, true)} · ${Sky.formatClock(stitch.minute)} pacific · ${who}`;
  $("d-words").textContent = stitch.words;
  $("d-status").textContent = "";

  const facts = sameTimeFactsFor(stitch);
  const sameEl = $("d-same");
  if (facts.length) {
    sameEl.textContent = `at the same time: ${facts.join("; ")}.`;
    sameEl.hidden = false;
  } else {
    sameEl.textContent = "";
    sameEl.hidden = true;
  }

  const visible = visibleStitches();
  const many = visible.length > 1;
  $("d-prev").disabled = !many;
  $("d-next").disabled = !many;
  box.hidden = false;
}

function visibleStitches() {
  const maxMin = currentMinuteFor(viewDay) + 15;
  return placedDayStitches.filter((s) => s.minute <= maxMin);
}

async function selectStitch(id, { syncHistory = true, scroll = false } = {}) {
  selectedId = id;
  dirty = true;
  const stitch = placedDayStitches.find((s) => s.id === id) || null;
  if (syncHistory) updateUrl(viewDay, stitch ? stitch.id : null, true);
  renderDetail(stitch);
  if (!stitch) return;

  $("say").textContent = `${Sky.formatClock(stitch.minute)}: ${stitch.words}`;
  if (scroll) {
    $("detail").scrollIntoView({ behavior: calm.matches ? "auto" : "smooth", block: "nearest" });
  }
  await ensureRaceForStitch(stitch);
  if (selectedId === stitch.id) renderDetail(stitch);
}

function stepSelection(delta) {
  const list = visibleStitches();
  if (!list.length) return;
  const idx = list.findIndex((s) => s.id === selectedId);
  const nextIdx = idx < 0
    ? (delta > 0 ? 0 : list.length - 1)
    : (idx + delta + list.length) % list.length;
  selectStitch(list[nextIdx].id, { syncHistory: true, scroll: false });
}

/* ---- 7-day folded shelf ---- */
function renderShelf() {
  const shelf = $("shelf");
  const days = Sky.lastDays(todayIso, 7);
  const buttons = days.map((iso) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "folded";
    btn.setAttribute("role", "listitem");
    const active = iso === viewDay;
    if (active) btn.setAttribute("aria-current", "date");

    const times = Sky.sunTimes(iso);
    const dayRaw = allStitches.filter((s) => s.day === iso);
    const dayPlaced = Q.placeDay(dayRaw, times.up, times.down, window.Cloth, 1440);
    const sw = document.createElement("canvas");
    sw.width = 68;
    sw.height = 42;
    sw.setAttribute("aria-hidden", "true");
    Scene.drawFoldedSwatch(sw, { up: times.up, down: times.down, stitches: dayPlaced, active });

    const label = document.createElement("span");
    label.textContent = iso === todayIso ? "today" : Sky.dayLabel(iso, false);

    const count = document.createElement("span");
    count.className = "f-count";
    const n = dayRaw.length;
    count.textContent = n === 0 ? "quiet" : n === 1 ? "1 stitch" : `${n} stitches`;

    btn.append(sw, label, count);
    btn.addEventListener("click", () => hangDay(iso, null, true));
    return btn;
  });
  shelf.replaceChildren(...buttons);

  const totalWeek = days.reduce((sum, d) => sum + allStitches.filter((s) => s.day === d).length, 0);
  $("shelf-count").textContent = totalWeek === 1 ? "1 stitch this week" : `${totalWeek} stitches this week`;
}

function hangDay(iso, stitchId = null, pushUrl = true) {
  if (!Sky.isIsoDay(iso)) return;
  stopPlayback();
  viewDay = iso;
  selectedId = null;
  sewing = null;
  rebuildDay();
  renderShelf();
  if (stitchId && placedDayStitches.some((s) => s.id === stitchId)) {
    selectStitch(stitchId, { syncHistory: false, scroll: false });
  } else {
    renderDetail(null);
  }
  if (pushUrl) updateUrl(viewDay, selectedId, false);
  drawNow();
}

/* ---- Loom + supporting feeds ---- */
async function fetchRoom() {
  try {
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), 8000);
    const r = await fetch(`${Q.API}?to=${encodeURIComponent(Q.ROOM)}`, { signal: stop.signal });
    clearTimeout(timer);
    if (!r.ok) return;
    const j = await r.json();
    roomStitches = Q.read(j, Q.HIDE);
    allStitches = Q.mergeStitches(roomStitches, localStitches, Q.HIDE);
    rebuildDay();
    renderShelf();
    if (selectedId) {
      const cur = placedDayStitches.find((s) => s.id === selectedId);
      if (cur) renderDetail(cur);
    }
  } catch {
    /* If the Loom doesn't answer, the cloth and first stitch still render cleanly. */
  }
}

async function fetchDrum() {
  try {
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), 6000);
    const r = await fetch(DRUM_API, { signal: stop.signal });
    clearTimeout(timer);
    if (r.ok) drumData = await r.json();
  } catch {}
}

async function fetchPaperChain() {
  try {
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), 6000);
    const r = await fetch(CHAIN_API, { signal: stop.signal });
    clearTimeout(timer);
    if (r.ok) paperChainData = await r.json();
  } catch {}
}

/** POST to #just-now. Tests may assign window.__JUST_NOW_POST__ as a stand-in. */
async function postToLoom(payload) {
  if (typeof window.__JUST_NOW_POST__ === "function") {
    return window.__JUST_NOW_POST__(payload);
  }
  const r = await fetch(Q.API, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    keepalive: true
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.ok === false) throw new Error("failed");
  return j;
}

/* ---- careful mode & form submission ---- */
function setState(next) {
  state = next;
  document.body.dataset.state = next;
}

function enterCareful(isUnsafe = false) {
  stopPlayback();
  sewing = null;
  selectedId = null;
  const unsafeLine = $("careful-unsafe");
  if (unsafeLine) unsafeLine.hidden = !isUnsafe;
  setState("careful");
  renderDetail(null);
  drawNow();
  $("say").textContent = isUnsafe
    ? "we're not going to stitch that one. if you're not safe right now, call 911, or the emergency number where you are. if today's been that heavy, please tell somebody today."
    : "we're not going to stitch that one. if today's been that heavy, please tell somebody today.";
  $("careful").focus({ preventScroll: true });
}

function showTold(text, isOk = false, showPlane = false) {
  const el = $("told");
  el.textContent = text;
  if (showPlane) {
    const note = document.createElement("span");
    note.className = "told-plane";
    note.append("look up. in a minute or two it's on the plane at ");
    const link = document.createElement("a");
    link.href = "../ducks/";
    link.textContent = "officenoun.xyz/ducks";
    note.append(link);
    el.append(note);
  }
  el.classList.toggle("ok", isOk);
}

async function handleSubmit(e) {
  e.preventDefault();
  if (submitting || state === "careful") return;

  for (const id of ["words", "name"]) $(id).removeAttribute("aria-invalid");
  showTold("");

  const c = Q.check($("words").value, $("name").value);
  if (c.why === "heavy") return enterCareful(false);
  if (c.why === "unsafe") return enterCareful(true);
  if (c.why) {
    showTold(Q.SAY[c.why] || Q.SAY.other);
    const field = c.why === "name" ? $("name") : $("words");
    field.setAttribute("aria-invalid", "true");
    field.focus();
    return;
  }

  submitting = true;
  $("stitch-btn").disabled = true;
  document.activeElement?.blur();
  stopPlayback();

  const at = Date.now();
  const pac = Sky.pacificParts(at);
  todayIso = pac.iso;
  viewDay = todayIso;

  const tempId = `local_${at.toString(36)}`;
  const entry = {
    id: tempId,
    day: pac.iso,
    at,
    minute: pac.minutesOfDay,
    words: c.words,
    name: c.name
  };

  localStitches.push(entry);
  allStitches = Q.mergeStitches(roomStitches, localStitches, Q.HIDE);
  rebuildDay();
  renderShelf();

  const placed = placedDayStitches.find((s) => s.id === tempId);
  if (placed) {
    sewing = calm.matches ? null : { id: placed.id, startSec: nowSec() };
    selectedId = placed.id;
    renderDetail(placed);
    canvas.scrollIntoView({ behavior: calm.matches ? "auto" : "smooth", block: "nearest" });
  }

  $("words").value = "";
  showTold("stitching it in…", true);
  dirty = true;
  drawNow();

  // Refresh live context for "at the same time:" in parallel with posting
  const contextWork = Promise.allSettled([
    fetchDrum(),
    fetchPaperChain(),
    placed ? ensureRaceForStitch(placed) : Promise.resolve()
  ]);

  let postedOk = false;
  let realId = tempId;
  try {
    const res = await postToLoom(Q.line(c));
    postedOk = true;
    const returnedId = res?.message?.id || res?.id;
    if (returnedId && typeof returnedId === "string") {
      realId = returnedId;
      entry.id = realId;
      if (sewing && sewing.id === tempId) sewing.id = realId;
      if (selectedId === tempId) selectedId = realId;
      allStitches = Q.mergeStitches(roomStitches, localStitches, Q.HIDE);
      rebuildDay();
      renderShelf();
    }
  } catch {
    postedOk = false;
  }

  await contextWork;

  const finalStitch = placedDayStitches.find((s) => s.id === realId) || placed;
  if (finalStitch && selectedId === finalStitch.id) {
    renderDetail(finalStitch);
    updateUrl(viewDay, finalStitch.id, true);
  }

  const onPlane = postedOk && [...c.words].length <= 34;
  showTold(
    postedOk
      ? "stitched into today's cloth."
      : "stitched on your cloth here. the loom didn't answer right now.",
    true,
    onPlane
  );
  $("say").textContent = postedOk
    ? (onPlane ? "stitched into today's cloth. look up. in a minute or two it's on the plane at officenoun.xyz/ducks" : "stitched into today's cloth.")
    : "stitched locally.";
  submitting = false;
  $("stitch-btn").disabled = false;
  dirty = true;
}

/* ---- "hear the day" playback ---- */
function stopPlayback() {
  if (player) {
    const p = player;
    player = null;
    p.stop();
  }
  playMinute = null;
  birdSinging = null;
  $("hear").setAttribute("aria-pressed", "false");
  $("hear").textContent = "hear the day";
  $("play-note").hidden = true;
  $("play-note").textContent = "";
  dirty = true;
}

function toggleHear() {
  if (state === "careful") return;
  if (player) return stopPlayback();
  const times = Sky.sunTimes(viewDay);
  const endMinute = currentMinuteFor(viewDay);
  const list = visibleStitches();

  $("hear").setAttribute("aria-pressed", "true");
  $("hear").textContent = "stop";
  $("play-note").hidden = false;
  $("play-note").textContent = `listening to ${Sky.dayLabel(viewDay, true)}…`;

  player = playDay({
    stitches: list,
    endMinute: Math.max(15, endMinute),
    up: times.up,
    down: times.down,
    onProgress: (m) => {
      playMinute = calm.matches ? null : m;
      dirty = true;
    },
    onStitch: (s) => {
      selectedId = s.id;
      $("play-note").textContent = `${Sky.formatClock(s.minute)} · ${s.words}`;
      dirty = true;
    },
    onBird: (s) => {
      birdSinging = { minute: s.minute, startSec: nowSec() };
      dirty = true;
    },
    onEnd: () => {
      player = null;
      playMinute = null;
      birdSinging = null;
      $("hear").setAttribute("aria-pressed", "false");
      $("hear").textContent = "hear the day";
      $("play-note").hidden = true;
      $("play-note").textContent = "";
      dirty = true;
    }
  });

  if (!player) {
    $("hear").setAttribute("aria-pressed", "false");
    $("hear").textContent = "hear the day";
    $("play-note").textContent = "sound isn't available in this browser.";
  }
}

/* ---- sharing: 1080 x 1350 picture + direct stitch link ---- */
async function shareCurrentStitch() {
  const stitch = placedDayStitches.find((s) => s.id === selectedId);
  if (!stitch) return;
  const times = Sky.sunTimes(viewDay);
  const displayMinute = currentMinuteFor(viewDay);
  const cv = Scene.sharePicture({
    dayKey: viewDay,
    isToday: viewDay === todayIso,
    displayMinute,
    up: times.up,
    down: times.down,
    stitches: visibleStitches(),
    stitch
  });

  const url = Q.stitchUrl(stitch);
  const text = `just now: ${stitch.words}`;
  const blob = await new Promise((resolve) => cv.toBlob(resolve, "image/png"));
  if (!blob) return;
  const file = new File([blob], `just-now-${viewDay}.png`, { type: "image/png" });

  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], text, url });
      $("d-status").textContent = "shared.";
      return;
    } catch (err) {
      if (err?.name === "AbortError") return;
    }
  }

  const a = document.createElement("a");
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  $("d-status").textContent = "saved the 1080 × 1350 picture.";
}

async function copyStitchLink() {
  const stitch = placedDayStitches.find((s) => s.id === selectedId);
  if (!stitch) return;
  const url = Q.stitchUrl(stitch);
  try {
    await navigator.clipboard.writeText(url);
    $("d-status").textContent = "link copied.";
  } catch {
    $("d-status").textContent = url;
  }
}

/* ---- render loop ---- */
function drawNow() {
  const times = Sky.sunTimes(viewDay);
  const displayMinute = currentMinuteFor(viewDay);
  const t = nowSec();
  if (sewing && (calm.matches || t - sewing.startSec >= 1.9)) sewing = null;
  if (birdSinging && t - birdSinging.startSec > 3.2) birdSinging = null;

  const scaleX = canvas.width / layout.W;
  const scaleY = canvas.height / layout.H;
  ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
  Scene.drawScene(ctx, layout, {
    dayKey: viewDay,
    isToday: viewDay === todayIso,
    displayMinute,
    up: times.up,
    down: times.down,
    stitches: visibleStitches(),
    selectedId,
    hoverId,
    sewing,
    nowSec: t,
    reducedMotion: calm.matches,
    playMinute,
    birdSinging
  });
  dirty = false;
}

let lastPaint = 0;
function loop(ms) {
  requestAnimationFrame(loop);
  if (document.hidden) return;
  const animating = !calm.matches && (viewDay === todayIso || sewing || player || birdSinging);
  if (!dirty && (!animating || ms - lastPaint < 33)) return;
  lastPaint = ms;
  drawNow();
}

/* ---- midnight Pacific rollover check ---- */
function checkClock() {
  const p = Sky.pacificParts(Date.now());
  if (p.iso !== todayIso) {
    const wasToday = viewDay === todayIso;
    todayIso = p.iso;
    if (wasToday) {
      viewDay = todayIso;
      selectedId = null;
      renderDetail(null);
      updateUrl(viewDay, null, true);
    }
    rebuildDay();
    renderShelf();
  } else if (viewDay === todayIso) {
    dirty = true;
  }
}

/* ---- events ---- */
$("f").addEventListener("submit", handleSubmit);
$("f").addEventListener("input", (e) => {
  showTold("");
  e.target.removeAttribute("aria-invalid");
});

$("back").addEventListener("click", () => {
  $("words").value = "";
  $("name").value = "";
  showTold("");
  const unsafeLine = $("careful-unsafe");
  if (unsafeLine) unsafeLine.hidden = true;
  $("say").textContent = "";
  setState("idle");
  dirty = true;
  drawNow();
  $("words").focus({ preventScroll: true });
});

$("hear").addEventListener("click", toggleHear);
$("today-btn").addEventListener("click", () => hangDay(todayIso, null, true));
$("d-prev").addEventListener("click", () => stepSelection(-1));
$("d-next").addEventListener("click", () => stepSelection(1));
$("d-close").addEventListener("click", () => selectStitch(null, { syncHistory: true }));
$("d-share").addEventListener("click", shareCurrentStitch);
$("d-copy").addEventListener("click", copyStitchLink);

canvas.addEventListener("click", (e) => {
  if (state === "careful") return;
  const hit = Scene.hitStitch(canvas, layout, visibleStitches(), e.clientX, e.clientY, currentMinuteFor(viewDay));
  if (hit) selectStitch(hit.id, { syncHistory: true, scroll: true });
  else if (selectedId) selectStitch(null, { syncHistory: true });
});

canvas.addEventListener("pointermove", (e) => {
  if (e.pointerType !== "mouse" || state === "careful") return;
  const hit = Scene.hitStitch(canvas, layout, visibleStitches(), e.clientX, e.clientY, currentMinuteFor(viewDay));
  const nextId = hit ? hit.id : null;
  if (nextId !== hoverId) {
    hoverId = nextId;
    canvas.style.cursor = nextId ? "pointer" : "default";
    dirty = true;
  }
});

canvas.addEventListener("pointerleave", () => {
  if (hoverId) {
    hoverId = null;
    dirty = true;
  }
});

document.addEventListener("keydown", (e) => {
  if (state === "careful") return;
  const tag = document.activeElement?.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA") return;
  if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
    e.preventDefault();
    stepSelection(-1);
  } else if (e.key === "ArrowRight" || e.key === "ArrowDown") {
    e.preventDefault();
    stepSelection(1);
  } else if (e.key === "Escape" && selectedId) {
    e.preventDefault();
    selectStitch(null, { syncHistory: true });
  }
});

window.addEventListener("popstate", () => {
  const u = readUrl();
  const targetDay = u.day || todayIso;
  hangDay(targetDay, u.stitch, false);
});

window.addEventListener("resize", () => {
  syncLayout();
  drawNow();
});

calm.addEventListener("change", () => {
  sewing = null;
  playMinute = null;
  birdSinging = null;
  dirty = true;
  drawNow();
});

document.addEventListener("visibilitychange", () => {
  if (document.hidden) stopPlayback();
  else {
    checkClock();
    fetchRoom();
  }
});

/* ---- boot ---- */
async function start() {
  try {
    await Promise.all([
      document.fonts.load("700 38px Jost"),
      document.fonts.load("500 18px Jost")
    ]);
  } catch {}

  const u = readUrl();
  todayIso = Sky.pacificParts(Date.now()).iso;
  viewDay = u.day || todayIso;

  syncLayout();
  rebuildDay();
  renderShelf();
  drawNow();
  requestAnimationFrame(loop);

  // Load room, drum, and paper chain in parallel; page works even if any fail
  await Promise.allSettled([fetchRoom(), fetchDrum(), fetchPaperChain()]);

  // Re-check deep link after room messages arrive
  if (u.stitch) {
    let target = placedDayStitches.find((s) => s.id === u.stitch);
    if (!target) {
      const found = allStitches.find((s) => s.id === u.stitch);
      if (found) {
        viewDay = found.day;
        rebuildDay();
        renderShelf();
        target = placedDayStitches.find((s) => s.id === u.stitch);
      }
    }
    if (target) {
      await selectStitch(target.id, { syncHistory: false, scroll: true });
    }
  }

  setInterval(checkClock, 20_000);
  setInterval(() => { if (!document.hidden && !submitting) fetchRoom(); }, 45_000);
}

start();
