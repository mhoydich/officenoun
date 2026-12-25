// Reads #just-now through public/just-now/rules.js so the sky banner plane can tow the newest short stitch
// on odd minutes. Pure selection + quiet 2-minute polling only while the page is visible. CC0.

import { API, ROOM, HIDE, FIRST_STITCH, read, check } from "../just-now/rules.js";
import { reads } from "../just-now/last-rules.js";
import { pacificParts } from "../just-now/sky.js";
import { planeOk } from "./plane-words.js";

export const MAX_BANNER_LEN = 34;
export const DELAY_MS = 90_000;
export const WINDOW_MS = 24 * 60 * 60 * 1000;
export { planeOk, reads };

const charLen = (s) => [...String(s || "")].length;

function isDec25(ms) {
  const d = new Date(ms);
  if (d.getMonth() === 11 && d.getDate() === 25) return true;
  try {
    return pacificParts(ms).iso === "2026-12-25";
  } catch {
    return false;
  }
}

/**
 * Pure selector: picks the newest qualifying #just-now stitch for an odd minute.
 * - Returns null on even minutes or if the room did not answer (room == null).
 * - Everything goes through read() and check() in public/just-now/rules.js with its HIDE list,
 *   plus the stricter plane-words.js everyday-word allowlist AND reads() from last-rules.js.
 * - Only stitches of 34 letters or fewer, never the name.
 * - Must be at least 90s older than the top of the minute, and within the last 24 hours.
 * - If the newest stitch fails the plane rules, takes the next newest one that passes.
 * - The first stitch ("i just heard a beautiful bird") counts on December 25.
 */
export function pickBannerStitch(room, ms, hide = HIDE) {
  if (!room || typeof room !== "object" || !Number.isFinite(ms)) return null;

  const minuteIndex = Math.floor(ms / 60000);
  if ((((minuteIndex % 2) + 2) % 2) !== 1) return null; // Even minutes keep the built-in banner

  const topOfMinute = minuteIndex * 60000;
  const maxAt = topOfMinute - DELAY_MS;
  const minAt = topOfMinute - WINDOW_MS;
  const down = new Set(hide || HIDE);

  const roomStitches = read(room, hide);
  const eligible = [];

  for (const s of roomStitches) {
    if (!s || !Number.isFinite(s.at)) continue;
    if (s.at > maxAt || s.at < minAt) continue;
    const c = check(s.words, "");
    if (c.why || !c.words || charLen(c.words) > MAX_BANNER_LEN) continue;
    if (!planeOk(c.words) || !reads(c.words)) continue;
    eligible.push({ id: String(s.id || ""), at: s.at, words: c.words });
  }

  // First stitch ("i just heard a beautiful bird") counts on December 25 (and within normal 24h/90s window)
  if (!down.has(FIRST_STITCH.id)) {
    const fc = check(FIRST_STITCH.words, "");
    const inNormalWindow = FIRST_STITCH.at <= maxAt && FIRST_STITCH.at >= minAt;
    const dec25 = isDec25(topOfMinute);
    if (!fc.why && fc.words && charLen(fc.words) <= MAX_BANNER_LEN && planeOk(fc.words) && reads(fc.words) && (inNormalWindow || dec25)) {
      const sortAt = FIRST_STITCH.at <= maxAt ? FIRST_STITCH.at : minAt;
      eligible.push({ id: FIRST_STITCH.id, at: sortAt, words: fc.words });
    }
  }

  if (!eligible.length) return null;
  eligible.sort((a, b) => b.at - a.at || b.id.localeCompare(a.id));
  return eligible[0].words;
}

/**
 * Polls #just-now once every two minutes during the even minute before,
 * and only while the page is showing. Never throws; falls back silently to null.
 */
export function createNewsFeed({ nowFn, onUpdate, hide = HIDE } = {}) {
  const getMs = typeof nowFn === "function" ? nowFn : () => Date.now();
  let lastRoom = null;
  let lastFetchedEvenMin = -1;
  let inflight = false;

  async function fetchRoom() {
    if (inflight || document.hidden || (typeof navigator !== "undefined" && navigator.onLine === false)) return;
    inflight = true;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 4500);
    try {
      const url = `${API}?to=${encodeURIComponent(ROOM)}`;
      const res = await fetch(url, { cache: "no-store", signal: ctrl.signal });
      if (!res.ok) {
        lastRoom = null;
      } else {
        const data = await res.json();
        lastRoom = data && typeof data === "object" ? data : null;
      }
    } catch {
      lastRoom = null;
    } finally {
      clearTimeout(timer);
      inflight = false;
      if (typeof onUpdate === "function") onUpdate();
    }
  }

  function maybeFetch() {
    if (document.hidden || inflight) return;
    const ms = getMs();
    if (!Number.isFinite(ms)) return;
    const min = Math.floor(ms / 60000);
    const sec = (((ms % 60000) + 60000) % 60000) / 1000;
    const evenMin = (((min % 2) + 2) % 2) === 0 ? min : min - 1;

    if (lastFetchedEvenMin === evenMin) return;

    // On initial page load, read once right away so an odd minute has the news.
    // Afterwards, read only once every two minutes, during the even minute before.
    if (lastFetchedEvenMin !== -1) {
      if ((((min % 2) + 2) % 2) !== 0) return;
      if (sec < 15) return; // Calmly read 15s into the even minute (45s before the odd minute)
    }

    lastFetchedEvenMin = evenMin;
    fetchRoom();
  }

  const intervalId = setInterval(maybeFetch, 1000);
  const onVis = () => { if (!document.hidden) maybeFetch(); };
  document.addEventListener("visibilitychange", onVis);
  maybeFetch();

  return {
    getBanner(ms) {
      return pickBannerStitch(lastRoom, ms, hide);
    },
    destroy() {
      clearInterval(intervalId);
      document.removeEventListener("visibilitychange", onVis);
    }
  };
}

if (typeof window !== "undefined") {
  window.DUCKS_NEWS = {
    MAX_BANNER_LEN,
    DELAY_MS,
    WINDOW_MS,
    HIDE,
    planeOk,
    reads,
    pickBannerStitch,
    createNewsFeed
  };
  window.dispatchEvent(new CustomEvent("ducks:news-ready"));
}
