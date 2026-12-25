/* "hear the day": plays midnight to now in ~20 seconds.
   Each stitch is a note from the paper chain's scale (../paper-chain/chain.js).
   Birds sing window.SONG from justnow-film.html.
   No AudioContext is ever created until the user asks. */

import { hashStr } from "./rules.js";

/* Exact scale from public/paper-chain/chain.js */
export const SCALE = [55, 57, 60, 62, 64, 67, 69, 72, 74, 76, 79, 81];
export const DAY_SECONDS = 20;

const midiHz = (midi) => 440 * (2 ** ((midi - 69) / 12));

/** Same bell / music-box strike envelope as public/paper-chain/chain.js */
function strike(ctx, out, midi, t, loud, dur) {
  const f = midiHz(midi);
  for (const [h, g, d] of [[1, 1, dur], [2, 0.22, dur * 0.5], [4.02, 0.1, 0.09]]) {
    const o = ctx.createOscillator();
    const v = ctx.createGain();
    o.frequency.value = f * h;
    v.gain.setValueAtTime(0, t);
    v.gain.linearRampToValueAtTime(loud * g, t + 0.006);
    v.gain.exponentialRampToValueAtTime(0.0004, t + d);
    o.connect(v).connect(out);
    o.start(t);
    o.stop(t + d + 0.02);
  }
}

/** Play window.SONG (each part: [start, length, fromHz, toHz]) starting at audio time t0. */
function playBirdSong(ctx, out, t0, song) {
  if (!Array.isArray(song) || !song.length) return;
  const base = song[0][0];
  for (const [start, length, fromHz, toHz] of song) {
    const at = t0 + (start - base);
    const dur = Math.max(0.02, length);
    const o = ctx.createOscillator();
    const v = ctx.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(fromHz, at);
    o.frequency.exponentialRampToValueAtTime(Math.max(40, toHz), at + dur);
    v.gain.setValueAtTime(0.0001, at);
    v.gain.linearRampToValueAtTime(0.24, at + Math.min(0.008, dur * 0.25));
    v.gain.exponentialRampToValueAtTime(0.0004, at + dur);
    o.connect(v).connect(out);
    o.start(at);
    o.stop(at + dur + 0.015);
  }
}

/** Pick a scale note deterministically for a stitch from its column or hash. */
export function stitchNote(stitch) {
  const idx = Number.isFinite(stitch?.col)
    ? Math.floor((stitch.col / 96) * SCALE.length)
    : hashStr(stitch?.id || stitch?.words || "") % SCALE.length;
  return SCALE[Math.max(0, Math.min(SCALE.length - 1, idx))];
}

/** Start playing the day from midnight to endMinute across ~20 seconds. Returns a stop() handle. */
export function playDay({ stitches, endMinute, up, down, onProgress, onStitch, onBird, onEnd }) {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;

  const ctx = new AudioCtx();
  ctx.resume?.();
  const out = ctx.createGain();
  out.gain.value = 0.22;
  out.connect(ctx.destination);

  const spanMin = Math.max(10, Math.min(1440, endMinute || 1440));
  const duration = DAY_SECONDS;
  const t0 = ctx.currentTime + 0.1;
  const timers = [];
  let stopped = false;
  let rafId = 0;

  // Soft anchor chime at midnight, sunrise, and sunset (if reached)
  strike(ctx, out, SCALE[0], t0, 0.35, 1.4);
  if (up > 0 && up <= spanMin) {
    const atUp = t0 + (up / spanMin) * duration;
    strike(ctx, out, 60, atUp, 0.28, 1.6);
    strike(ctx, out, 67, atUp + 0.05, 0.24, 1.6);
  }
  if (down > 0 && down <= spanMin) {
    const atDown = t0 + (down / spanMin) * duration;
    strike(ctx, out, 64, atDown, 0.26, 1.6);
    strike(ctx, out, 57, atDown + 0.06, 0.24, 1.6);
  }

  const song = window.SONG || [];
  let tailSec = 1.2;

  for (const s of stitches || []) {
    if (s.minute > spanMin + 1) continue;
    const rel = (Math.max(0, Math.min(spanMin, s.minute)) / spanMin) * duration;
    const at = t0 + rel;
    const delayMs = Math.max(0, (at - ctx.currentTime) * 1000);

    if (s.motif === "bird" && song.length) {
      playBirdSong(ctx, out, at, song);
      const songLen = (song[song.length - 1][0] - song[0][0]) + song[song.length - 1][1];
      tailSec = Math.max(tailSec, rel + songLen - duration + 0.6);
      timers.push(setTimeout(() => {
        if (!stopped) onBird?.(s);
      }, delayMs));
    } else {
      const midi = stitchNote(s);
      strike(ctx, out, midi + 12, at, 0.72, 1.15);
      strike(ctx, out, midi, at + 0.015, 0.22, 1.4);
    }

    timers.push(setTimeout(() => {
      if (!stopped) onStitch?.(s);
    }, delayMs));
  }

  const endAt = t0 + duration + Math.max(0.8, tailSec);

  function frame() {
    if (stopped) return;
    const elapsed = ctx.currentTime - t0;
    const u = Math.max(0, Math.min(1, elapsed / duration));
    onProgress?.(u * spanMin);
    if (ctx.currentTime < endAt) {
      rafId = requestAnimationFrame(frame);
    }
  }
  rafId = requestAnimationFrame(frame);

  function stop() {
    if (stopped) return;
    stopped = true;
    cancelAnimationFrame(rafId);
    timers.forEach(clearTimeout);
    ctx.close().catch(() => {});
    onEnd?.();
  }

  timers.push(setTimeout(stop, Math.max(200, (endAt - ctx.currentTime) * 1000)));
  return { stop };
}
