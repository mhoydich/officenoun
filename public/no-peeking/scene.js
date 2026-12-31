// A desk in the evening, somebody standing on it, and a tea towel.

import * as THREE from '../hum/vendor/three.module.min.js';
import { Cloth, Solid } from './cloth.js';
import { solidShape } from './noun.js';

export const BESIDE = 96; // the stand-in is this far along the desk
const SKIN = 0.75, FOV = 27, V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = (t) => t * t * (3 - 2 * t);
const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };
const tex = (c, color = true) => { const t = new THREE.CanvasTexture(c); if (color) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const rng = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/** Off-white linen with a woven border, like the one by the office sink. */
function towel(size = 1024) {
  const r = rng(7);
  const face = canvas(size, size, (g, w, h) => {
    g.fillStyle = '#f3ecdc'; g.fillRect(0, 0, w, h);
    const line = (at, wide, c) => { g.fillStyle = c; for (const p of [at, 1 - at - wide]) { g.fillRect(p * w, 0, wide * w, h); g.fillRect(0, p * h, w, wide * h); } };
    g.globalAlpha = 0.82; line(0.075, 0.03, '#c8402f'); line(0.118, 0.007, '#c8402f'); line(0.138, 0.007, '#26407c'); g.globalAlpha = 1;
    for (let y = 0; y < h; y += 2) { g.fillStyle = `rgba(110,92,60,${0.03 + r() * 0.06})`; g.fillRect(0, y, w, 1); }
    for (let x = 0; x < w; x += 2) { g.fillStyle = `rgba(110,92,60,${0.02 + r() * 0.06})`; g.fillRect(x, 0, 1, h); }
    for (let i = 0; i < 260; i += 1) { g.fillStyle = `rgba(150,128,86,${0.08 + r() * 0.14})`; const a = r() < 0.5; g.fillRect(r() * w, r() * h, a ? 6 + r() * 26 : 1.4, a ? 1.4 : 6 + r() * 26); }
  });
  const bump = canvas(256, 256, (g, w, h) => {
    g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4) { const over = ((x + y) / 4) % 2; g.fillStyle = over ? '#b4b4b4' : '#5a5a5a'; g.fillRect(x, y, over ? 4 : 3, over ? 3 : 4); }
  });
  const b = tex(bump, false); b.wrapS = b.wrapT = THREE.RepeatWrapping; b.repeat.set(14, 14);
  return { face: tex(face), bump: b };
}
function wood() {
  const r = rng(21), t = tex(canvas(2048, 512, (g, w, h) => {
    g.fillStyle = '#86552f'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 620; i += 1) { const y = r() * h, a = 0.03 + r() * 0.1, k = r() * 14; g.strokeStyle = r() < 0.55 ? `rgba(52,26,12,${a})` : `rgba(214,160,104,${a})`; g.lineWidth = 0.6 + r() * 2.6; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + k, w * 0.65, y - k, w, y + r() * 8); g.stroke(); }
  }));
  return t;
}
/** The wall behind: the lamp's glow, and what the street light throws through the window. */
const plaster = () => tex(canvas(1440, 720, (g, w, h) => {
  g.fillStyle = '#17303a'; g.fillRect(0, 0, w, h);
  for (const x of [0.433, 0.567]) { const a = g.createRadialGradient(w * x, h * 0.6, 8, w * x, h * 0.6, w * 0.19); a.addColorStop(0, 'rgba(158,204,190,.62)'); a.addColorStop(0.45, 'rgba(92,146,144,.36)'); a.addColorStop(1, 'rgba(23,48,58,0)'); g.fillStyle = a; g.fillRect(0, 0, w, h); }
  g.save(); g.filter = 'blur(3px)'; g.fillStyle = 'rgba(255,210,140,.17)'; // four panes of street light, once behind each of them
  for (const x0 of [0.392, 0.525]) for (const [c, r] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const x = w * x0 + c * 27 - r * 8, y = h * 0.505 + r * 41 + c * 5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 23, y + 4); g.lineTo(x + 16, y + 41); g.lineTo(x - 7, y + 37); g.closePath(); g.fill(); }
  g.restore(); const r = rng(3); for (let i = 0; i < 5200; i += 1) { g.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '0,0,0'},${r() * 0.02})`; g.fillRect(r() * w, r() * h, 2 + r() * 7, 1 + r() * 3); }
}));
/** A wall clock that's right. */
function clock() {
  const face = tex(canvas(256, 256, (g, w) => { g.fillStyle = '#f6efdf'; g.fillRect(0, 0, w, w); g.translate(w / 2, w / 2); for (let i = 0; i < 60; i += 1) { g.save(); g.rotate((i / 60) * Math.PI * 2); g.fillStyle = '#22201c'; const big = i % 5 === 0; g.fillRect(big ? -4 : -1.2, -114, big ? 8 : 2.4, big ? 24 : 9); g.restore(); } }));
  const G = new THREE.Group(), rim = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 2.4, 48), new THREE.MeshStandardMaterial({ color: '#c8402f', roughness: 0.5 })), dial = new THREE.Mesh(new THREE.CircleGeometry(7.9, 48), new THREE.MeshStandardMaterial({ map: face, roughness: 0.9 })); rim.rotation.x = Math.PI / 2; rim.castShadow = true; dial.position.z = 1.25; G.add(rim, dial);
  const hand = (l, w, z, c) => { const p = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(w, l, 0.2), new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 })); m.position.set(0, l / 2 - 0.9, z); p.add(m); G.add(p); return p; };
  const hour = hand(5, 0.95, 1.5, '#22201c'), min = hand(7.2, 0.7, 1.7, '#22201c'), sec = hand(7.4, 0.22, 1.9, '#c8402f');
  G.userData.tell = () => { const d = new Date(), S = d.getSeconds(), M = d.getMinutes() + S / 60, H = (d.getHours() % 12) + M / 60; sec.rotation.z = -(S / 60) * Math.PI * 2; min.rotation.z = -(M / 60) * Math.PI * 2; hour.rotation.z = -(H / 12) * Math.PI * 2; }; return G;
}
/** Somebody's tea. */
function mug() {
  const G = new THREE.Group(), glaze = new THREE.MeshStandardMaterial({ color: '#f0b429', roughness: 0.35, side: THREE.DoubleSide }), add = (g, m, x, y, z) => { const a = new THREE.Mesh(g, m); a.position.set(x, y, z); a.castShadow = true; a.receiveShadow = true; G.add(a); return a; };
  add(new THREE.CylinderGeometry(4.4, 4.1, 9.4, 40, 1, true), glaze, 0, 4.7, 0); add(new THREE.CylinderGeometry(4.1, 4.1, 0.4, 40), glaze, 0, 0.2, 0); add(new THREE.CylinderGeometry(4.2, 4.2, 0.2, 40), new THREE.MeshStandardMaterial({ color: '#7a3f1c', roughness: 0.25 }), 0, 8, 0); add(new THREE.TorusGeometry(2.7, 0.75, 14, 28), glaze, 4.9, 4.9, 0);
  add(new THREE.BoxGeometry(0.16, 5.4, 0.16), new THREE.MeshStandardMaterial({ color: '#f6efdf' }), -2.2, 6.9, 4.05); add(new THREE.BoxGeometry(2.6, 2.6, 0.16), new THREE.MeshStandardMaterial({ color: '#c8402f', roughness: 0.9 }), -2.2, 3.5, 4.35); return G;
}

export class Scene {
  constructor(el, { still = false } = {}) {
    this.el = el; this.calm = still; this.t = 0; this.pan = 0; this.goal = 0; this.hop = 0; this.jump = 0; this.zoom = 1; this.near = 1; this.pull = null; this.lift = null; this.shown = false; this.inset = { b: 0, r: 0 }; this.want = null;
    const R = this.renderer = new THREE.WebGLRenderer({ canvas: el, antialias: true, powerPreference: 'high-performance' });
    R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.12;
    const S = this.scene = new THREE.Scene(); S.background = new THREE.Color('#182a35');
    this.camera = new THREE.PerspectiveCamera(FOV, 1, 10, 900);
    S.add(this.air = new THREE.HemisphereLight('#a9c6d6', '#5a4030', 0.85));
    const K = this.key = new THREE.DirectionalLight('#ffdfae', 3.4); K.castShadow = true; K.shadow.mapSize.set(2048, 2048);
    Object.assign(K.shadow.camera, { left: -64, right: 64, top: 64, bottom: -50, near: 10, far: 240 }); K.shadow.bias = -0.0006; K.shadow.normalBias = 0.55; K.shadow.radius = 5; S.add(K, K.target);
    const rim = this.rim = new THREE.DirectionalLight('#86b7ff', 0.9); S.add(rim, rim.target);
    const desk = new THREE.Mesh(new THREE.BoxGeometry(620, 6, 110), new THREE.MeshStandardMaterial({ map: wood(), roughness: 0.62 })); desk.position.set(40, -3, -9); desk.receiveShadow = true; S.add(desk);
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(720, 360), new THREE.MeshStandardMaterial({ map: plaster(), roughness: 1 })); wall.position.set(48, 60, -66); S.add(wall);
    this.clocks = [25, BESIDE + 25].map((x) => { const k = clock(); k.position.set(x, 50, -64); S.add(k); return k; }); this.mug = mug(); this.mug.position.set(BESIDE / 2 - 4, 0, -34); this.mug.rotation.y = 0.5; S.add(this.mug);
    this._towel(); this.sheet.visible = false; this.ray = new THREE.Raycaster();
  }
  _towel() {
    const { face, bump } = towel(), c = this.cloth = new Cloth(), n = c.n, g = new THREE.BufferGeometry(), uv = new Float32Array(c.count * 2), ix = [];
    for (let j = 0; j < n; j += 1) for (let i = 0; i < n; i += 1) { uv[(j * n + i) * 2] = i / (n - 1); uv[(j * n + i) * 2 + 1] = j / (n - 1); if (i + 1 < n && j + 1 < n) { const a = j * n + i; if ((i + j) % 2) ix.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); else ix.push(a, a + n, a + n + 1, a, a + n + 1, a + 1); } }
    this.nor = new Float32Array(c.count * 3); this.skin = new Float32Array(c.count * 3); // drawn a little outside where it really is, so nothing shows through the weave
    g.setAttribute('position', new THREE.BufferAttribute(this.skin, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(ix);
    const m = new THREE.MeshPhysicalMaterial({ map: face, bumpMap: bump, bumpScale: 0.5, roughness: 0.92, sheen: 0.5, sheenRoughness: 0.6, sheenColor: new THREE.Color('#fff3da'), side: THREE.DoubleSide, shadowSide: THREE.DoubleSide });
    const mesh = this.sheet = new THREE.Mesh(g, m); mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false; this.scene.add(mesh);
  }
  _figure(parts, picks, paper) {
    const { pos, nor, col } = solidShape(parts, picks, { paper }), g = new THREE.BufferGeometry(); if (!paper) for (let i = 0; i < col.length; i += 1) col[i] *= 1.35; // the lamp eats the whites
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 })); m.castShadow = true; m.receiveShadow = true; this.scene.add(m); return m;
  }
  _swap(key, mesh) { const old = this[key]; if (old) { this.scene.remove(old); old.geometry.dispose(); old.material.dispose(); } this[key] = mesh; }

  /** The real one, on the desk, under the cloth if there is one. */
  stand(parts, picks) {
    const any = Object.values(picks).some(Boolean); this._swap('who', any ? this._figure(parts, picks, false) : null);
    this.cloth.solid = any ? new Solid(parts.depths(picks)) : null; this.cloth.still = 0;
  }
  /** The paper stand-in along the desk, trying on whatever's being looked at. */
  tryOn(parts, picks) { this._swap('paper', this._figure(parts, picks, true)); this.paper.position.x = BESIDE; this.hop = this.calm ? 0 : 1; }
  look(where, now = false) { this.goal = where === 'beside' ? BESIDE : 0; if (now || this.calm) this.pan = this.goal; }

  /** Drop the cloth over whoever's there. */
  cover(done) { this.sheet.visible = true; this.peel = false; this.cloth.time = 0; this.cloth.slip = 0.3; this.cloth.hang(50); this.after = done; if (this.calm) this._settle(); }
  /** Lift the middle, do something under there, let go. */
  under(change, done) {
    if (this.calm) { change(); this._settle(); done?.(); return; }
    const c = this.cloth, top = (c.solid?.top || 12) + 1; c.slip = 0.25; c.grab(0, top, 0, 9); this.lift = { t: 0, top, change, done };
  }
  _settle() { for (let i = 0; i < 260; i += 1) this.cloth.step(1 / 60, 7); const f = this.after; this.after = null; f?.(); }

  /** Where a finger is touching the cloth, if it is. */
  reach(px, py) {
    const v = V(0, 0, 0), { p, count } = this.cloth; let best = null, near = 34 * 34;
    for (let i = 0; i < count; i += 1) { v.set(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]).project(this.camera); const dx = ((v.x + 1) / 2) * this.w - px, dy = ((1 - v.y) / 2) * this.h - py, d = dx * dx + dy * dy + (v.z > 1 ? 1e9 : 0) + v.z * 60; if (d < near) { near = d; best = i; } }
    return best;
  }
  _onPlane(px, py) { this.ray.setFromCamera({ x: (px / this.w) * 2 - 1, y: 1 - (py / this.h) * 2 }, this.camera); return this.ray.ray.intersectPlane(this.plane, V(0, 0, 0)); }
  hold(px, py) {
    this.peel = true;
    const i = this.reach(px, py); if (i == null) return false; const { p } = this.cloth, at = V(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]);
    this.plane = new THREE.Plane().setFromNormalAndCoplanarPoint(V(0, 0.12, 1).normalize(), at.clone().add(V(0, 0, 3))); this.cloth.slip = 0.05; this.from = at; return this.cloth.grab(at.x, at.y, at.z, 9);
  }
  move(px, py) { // a little tug is a peek; a good pull and the rest comes with it
    if (this.pull) return true; const at = this.cloth.grip && this._onPlane(px, py); if (!at) return false;
    const x = clamp(at.x, -150, 150), y = clamp(at.y, 1, 120); this.cloth.drag(x, y, clamp(at.z, -30, 60)); if (Math.hypot(x - this.from.x, y - this.from.y) < 18) return false;
    this._away(x, y, at.z, x - this.from.x); return true;
  }
  _away(x, y, z, dx) { const c = this.cloth; c.slip = 0.02; c.grab(x, y, z, 15); this.pull = { t: 0, x, y, z, side: (Math.abs(dx) > 5 ? dx : x) < 0 ? -1 : 1 }; }
  letGo() { if (!this.pull) this.cloth.drop(); }
  /** Something moved under there. */
  twitch() { const { p, q, count } = this.cloth, a = Math.random() * 6.3; for (let i = 0; i < count; i += 1) { const c = i * 3, near = Math.max(0, 1 - Math.hypot(p[c] - Math.cos(a) * 9, p[c + 1] - 14, p[c + 2] - 8) / 15); q[c + 1] -= near * 0.55; q[c] -= Math.cos(a) * near * 0.35; } this.cloth.still = 0; }
  /** Take it off without a finger. */
  whisk() { this.peel = true; const c = this.cloth, y = (c.solid?.top || 30) + 1; c.grab(4, y, 2, 9); this._away(4, y, 2, 9); }
  leap() { this.jump = this.calm ? 0 : 1; }

  size(w, h, dpr, { bottom = 0, right = 0 } = {}) {
    const fresh = this.w !== w || this.h !== h; this.w = w; this.h = h; if (fresh) { this.renderer.setPixelRatio(Math.min(dpr || 1, 2)); this.renderer.setSize(w, h, false); }
    this.want = { b: bottom, r: right }; if (fresh || this.calm) this.inset = { ...this.want }; this._frame();
  }
  _frame() {
    const c = this.camera, { b, r } = this.inset, { w, h } = this, W = w - r, H = h - b, U = Math.max(56 / W, 66 / H); this.far = (U * h) / (2 * Math.tan((FOV * Math.PI) / 360));
    c.aspect = w / h; c.far = this.far + 400; c.setViewOffset(w, h, r / 2, b / 2, w, h); c.updateProjectionMatrix();
  }
  tick(dt) {
    this.t += dt; this.pan += (this.goal - this.pan) * (1 - Math.exp(-dt * 5.2)); if (Math.abs(this.goal - this.pan) < 0.05) this.pan = this.goal;
    const c = this.cloth, k = 1 - Math.exp(-dt * 7), I = this.inset, W = this.want;
    if (W && (Math.abs(I.b - W.b) > 0.3 || Math.abs(I.r - W.r) > 0.3)) { I.b += (W.b - I.b) * k; I.r += (W.r - I.r) * k; this._frame(); }
    this.near = (this.goal || this.shown) && !this.calm ? 0.8 : 1; this.zoom += (this.near - this.zoom) * (1 - Math.exp(-dt * 3));
    if (this.lift) {
      const L = this.lift; L.t += dt; const up = L.t < 0.45 ? ease(L.t / 0.45) : 1; c.drag(0, L.top + up * 13, 0);
      if (L.t > 0.5 && L.change) { L.change(); L.change = null; } if (L.t > 0.72) { c.drop(); this.lift = null; this.after = L.done; }
    }
    if (this.pull) { const P = this.pull; P.t += dt; const k = P.t / 0.8, e = ease(clamp(k * 0.92, 0, 1)); c.drag(P.x + (P.side * 140 - P.x) * e, P.y + (26 - P.y) * e + Math.sin(clamp(k, 0, 1) * Math.PI * 0.85) * 44, P.z + k * 14); if (k >= 1.2) { c.drop(); this.pull = null; } }
    if (this.sheet.visible && c.still < 0.5) {
      this.owed = Math.min((this.owed || 0) + dt, 0.05); while (this.owed >= 1 / 60) { c.step(1 / 60, 8); this.owed -= 1 / 60; }
      let low = true; for (let i = 0; i < c.count; i += 61) if (c.p[i * 3 + 1] > -120) { low = false; break; } if (low) this.sheet.visible = false; // it went over the edge
      if (this.after && !c.grip && (c.still > 0.12 || c.time > (this.since || 0) + 1.5)) { const f = this.after; this.after = null; f(); }
    }
    if (this.after && !this.wait) { this.wait = true; this.since = c.time; } if (!this.after) this.wait = false;
    const glow = this.shown ? 1.45 : 0.85; this.air.intensity += (glow - this.air.intensity) * (1 - Math.exp(-dt * 3));
    this.hop = Math.max(0, this.hop - dt * 3.4); this.jump = Math.max(0, this.jump - dt * 1.7);
    if (this.paper) { const h = Math.sin(this.hop * Math.PI); this.paper.position.y = h * 2.6; this.paper.rotation.y = -0.28 + Math.sin(this.t * 0.7) * 0.05 + h * 0.16; }
    if (this.who) { this.who.visible = !this.sheet.visible || this.shown || !!c.grip && !this.lift || !!this.peel || c.time < 0.5; const j = this.jump, h = Math.abs(Math.sin(j * Math.PI * 2)) * j; this.who.position.y = h * 9; this.who.rotation.y = this.shown && !this.calm ? Math.sin(this.t * 0.8) * 0.16 * (1 - j) : 0; }
  }
  draw() {
    const c = this.camera, x = this.pan; c.position.set(x + 4, 33, this.far * this.zoom); c.lookAt(x, 19, 0); for (const k of this.clocks) k.userData.tell();
    this.key.position.set(x - 62, 84, 58); this.key.target.position.set(x, 4, 0); this.rim.position.set(x + 70, 40, -60); this.rim.target.position.set(x, 10, 0);
    if (this.sheet.visible) { this.cloth.normals(this.nor); const { p } = this.cloth, n = this.nor, o = this.skin; for (let i = 0; i < o.length; i += 1) o[i] = p[i] + n[i] * SKIN; const a = this.sheet.geometry.attributes; a.position.needsUpdate = true; a.normal.needsUpdate = true; }
    this.renderer.render(this.scene, this.camera);
  }
  /** A square photograph of the desk, for the picture people keep. */
  photo(size = 1080) {
    const keep = [this.w, this.h, this.renderer.getPixelRatio(), this.pan, this.goal, this.far], el = document.createElement('canvas'); el.width = el.height = size;
    this.renderer.setPixelRatio(1); this.renderer.setSize(size, size, false); const c = this.camera, off = c.view && { ...c.view }; c.clearViewOffset(); c.aspect = 1; this.far = 65 / (2 * Math.tan((FOV * Math.PI) / 360)); c.updateProjectionMatrix(); this.pan = 0; this.draw(); el.getContext('2d').drawImage(this.el, 0, 0);
    [this.w, this.h] = keep; this.renderer.setPixelRatio(keep[2]); this.renderer.setSize(keep[0], keep[1], false); this.pan = keep[3]; this.goal = keep[4]; this.far = keep[5]; c.aspect = keep[0] / keep[1]; if (off) c.setViewOffset(off.fullWidth, off.fullHeight, off.offsetX, off.offsetY, off.width, off.height); c.updateProjectionMatrix(); this.draw(); return el;
  }
}
