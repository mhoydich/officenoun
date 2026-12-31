/* is anybody moving? a phone knows. on a laptop it's the mouse and the keys.
   a hand's never quite still, so it lets you breathe */
export const STILL = { shake: .30, turn: 10 }, MOVED = { shake: .75, turn: 26 };
/* give it what the phone felt, and it says how much of a move that was: under 1 is nothing, over 1 is somebody moving */
export function feel(s, e) { const a = e.acceleration, b = e.accelerationIncludingGravity, r = e.rotationRate; let m = 0; if (a && a.x != null) m = Math.hypot(a.x, a.y, a.z); else if (b && b.x != null) { s.g ??= [b.x, b.y, b.z]; const v = [b.x, b.y, b.z]; m = Math.hypot(...v.map((q, i) => q - s.g[i])); s.g = s.g.map((q, i) => q + (v[i] - q) * .12); } else return null; const t = r && r.alpha != null ? Math.hypot(r.alpha, r.beta, r.gamma) : 0; s.m = (s.m ?? m) * .72 + m * .28; s.t = (s.t ?? t) * .72 + t * .28; return Math.max(s.m / MOVED.shake, s.t / MOVED.turn); }
export const QUIET = Math.max(STILL.shake / MOVED.shake, STILL.turn / MOVED.turn);
export class Sensor { constructor(on) { this.on = on; this.s = {}; this.last = performance.now(); this.phone = false; this.px = 0; this.live = false; }
  /* has to be asked for from a tap, on an iPhone */
  async start() { if (this.asked) return true; this.asked = true; let ok = true; try { if (window.DeviceMotionEvent?.requestPermission) ok = await DeviceMotionEvent.requestPermission() === "granted"; } catch { ok = false; }
    if (ok && window.DeviceMotionEvent) addEventListener("devicemotion", (e) => { const v = feel(this.s, e); if (v == null) return; this.phone = true; this.now = v; if (v > QUIET) this.last = performance.now(); if (v > 1) this.on("phone", v); });
    const hit = (kind) => { this.last = performance.now(); this.on(kind, 2); }; let x = null, y = 0; addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse") return; if (x != null) this.px += Math.hypot(e.clientX - x, e.clientY - y); x = e.clientX; y = e.clientY; if (this.px > 6) { this.px = 0; hit("mouse"); } }); setInterval(() => { this.px = 0; }, 400); addEventListener("wheel", () => hit("mouse"), { passive: true }); addEventListener("scroll", () => hit("scroll"), { passive: true }); addEventListener("keydown", () => hit("key")); addEventListener("pointerdown", () => hit("touch")); this.last = performance.now(); this.live = true; return ok; }
  still() { return (performance.now() - this.last) / 1000; } }
