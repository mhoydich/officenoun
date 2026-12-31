// The same desk without 3D, for the few screens that can't. The towel lifts straight up.
export class Flat {
  constructor(el) { this.el = el; this.g = el.getContext('2d'); this.sheet = { visible: false }; this.cloth = { count: 0, time: 9, solid: null, covering: () => (this.sheet.visible && this.up < 0.5 ? 1 : 0) }; this.up = 0; this.goal = 0; this.shown = false; this.key = null; this.picks = null; this.mine = null; this.parts = null; }
  stand(parts, picks) { this.parts = parts; this.picks = { ...picks }; }
  tryOn(parts, picks) { this.parts = parts; this.mine = { ...picks }; }
  look(where) { this.beside = where === 'beside'; }
  cover(done) { this.sheet.visible = true; this.up = 1; this.goal = 0; this.after = done; }
  under(change, done) { change(); this.up = 0.25; this.goal = 0; this.after = done; }
  whisk() { this.goal = 1.3; }
  hold() { this.held = true; return this.sheet.visible; }
  move() { this.goal = 1.3; return true; }
  letGo() {} twitch() {} leap() {}
  size(w, h, dpr, { bottom = 0, right = 0 } = {}) { this.w = w; this.h = h; this.b = bottom; this.r = right; const k = Math.min(dpr || 1, 2); this.el.width = w * k; this.el.height = h * k; this.g.setTransform(k, 0, 0, k, 0, 0); }
  tick(dt) { this.up += (this.goal - this.up) * (1 - Math.exp(-dt * 6)); if (this.up > 1.1) this.sheet.visible = false; if (this.after && Math.abs(this.up - this.goal) < 0.03) { const f = this.after; this.after = null; f(); } }
  draw(g = this.g, W = this.w - (this.r || 0), H = this.h - (this.b || 0), full = [this.w, this.h]) {
    const px = Math.floor(Math.min(W / 44, H / 46)), x = Math.round(W / 2 - 16 * px), foot = Math.round(H * 0.84), y = foot - 32 * px; g.fillStyle = '#33585f'; g.fillRect(0, 0, ...full); g.fillStyle = '#86552f'; g.fillRect(0, foot - px, full[0], full[1]); g.fillStyle = '#a9653a'; g.fillRect(0, foot - px, full[0], px / 2);
    const who = this.beside ? this.mine : this.picks; if (who && (this.beside || !this.sheet.visible || this.up > 0.2)) this.parts.paint(g, who, px, { x, y, paper: this.beside });
    if (this.sheet.visible && !this.beside) { const t = y + 3 * px - this.up * H, a = 15 * px, m = W / 2; g.beginPath(); g.moveTo(m - a * 0.5, t); g.lineTo(m + a * 0.5, t); g.lineTo(m + a, foot + 2 - this.up * H); g.lineTo(m - a, foot + 2 - this.up * H); g.closePath(); g.fillStyle = '#f3ecdc'; g.fill(); g.save(); g.clip(); g.fillStyle = '#c8402f'; g.fillRect(m - a, foot - 5 * px - this.up * H, a * 2, 1.6 * px); g.fillStyle = '#26407c'; g.fillRect(m - a, foot - 2.6 * px - this.up * H, a * 2, 0.6 * px); g.restore(); }
  }
  photo(size = 1080) { const c = document.createElement('canvas'); c.width = c.height = size; const keep = this.sheet.visible; this.sheet.visible = false; this.beside = false; this.draw(c.getContext('2d'), size, size, [size, size]); this.sheet.visible = keep; return c; }
}
