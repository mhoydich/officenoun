/* the building on /market/floor/names/. one window for every coin we could count, and the light's on if there's five dollars or more in it.
   the page draws it to be tapped. ?draw=tower and ?draw=card lay it out with its words, for the two pictures: 1600 by 2000 and 1200 by 630 */
export function build(cv, amounts, { W, H, wide = false, cols, box }) {
  let seed = 7; const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }, x = cv.getContext('2d'), n = amounts.length, rows = Math.ceil(n / cols), spare = rows * cols - n;
  const { left, right, base, lobby, top } = box, M = wide ? 8 : (right - left) * 0.02, bw = right - left, pw = (bw - M * 2) / cols, ph = (base - lobby - top - M) / rows, ww = pw * (wide ? 0.68 : 0.77), wh = ph * 0.66, K = bw / 948, by = top;
  /* evening, darkest at the top, the last of the day behind the roofs */
  let g = x.createLinearGradient(0, 0, 0, H); for (const [a, c] of [[0, '#060a1a'], [0.34, '#0d1738'], [0.62, '#24265a'], [0.8, '#5a3f63'], [0.89, '#b06a5a'], [0.93, '#d99a62'], [1, '#2a2030']]) g.addColorStop(a, c); x.fillStyle = g; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 150; i++) { const a = rnd(), b = rnd() * H * 0.45; x.fillStyle = `rgba(255,244,220,${0.08 + rnd() * 0.38 * (1 - b / (H * 0.5))})`; x.beginPath(); x.arc(a * W, b, (rnd() < 0.06 ? 2 : 1.1) * (wide ? 0.8 : 1), 0, 7); x.fill(); }
  /* the other buildings, plain, so nobody counts their windows. each is [left, height, width] in parts of the picture */
  const roofs = (list, a, b) => { const q = x.createLinearGradient(0, H * 0.6, 0, H * 0.94); q.addColorStop(0, a); q.addColorStop(1, b); x.fillStyle = q; for (const [l, h, w] of list) x.fillRect(l * W, H - h * H, w * W + 1, h * H); };
  roofs([[-0.01, 0.25, 0.1], [0.09, 0.205, 0.075], [0.165, 0.275, 0.075], [0.24, 0.19, 0.12], [0.93, 0.285, 0.08]], '#1a1b42', '#6a4658'); roofs([[-0.01, 0.17, 0.075], [0.065, 0.135, 0.09], [0.205, 0.15, 0.08], [0.285, 0.12, 0.09], [0.95, 0.18, 0.06]], '#10112c', '#3a2a42');
  /* the tower */
  x.save(); x.shadowColor = 'rgba(0,0,0,.55)'; x.shadowBlur = 70 * K; x.shadowOffsetX = -10 * K; x.fillStyle = '#0a0e22'; x.fillRect(left, by, bw, base - by); x.restore();
  g = x.createLinearGradient(left, 0, right, 0); for (const [a, c] of [[0, '#2a3563'], [0.03, '#1a2348'], [0.5, '#131a38'], [1, '#0b0f24']]) g.addColorStop(a, c); x.fillStyle = g; x.fillRect(left, by, bw, base - by);
  g = x.createLinearGradient(0, by, 0, base); g.addColorStop(0, 'rgba(90,110,190,.16)'); g.addColorStop(0.75, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(200,120,90,.22)'); x.fillStyle = g; x.fillRect(left, by, bw, base - by);
  const mast = (wide ? 34 : 74 * K), mid = left + bw / 2; x.fillStyle = '#1a2145'; x.fillRect(left - 8 * K, by - 14 * K, bw + 16 * K, 16 * K); x.fillStyle = '#0f1530'; x.fillRect(left + bw * 0.33, by - mast, bw * 0.34, mast - 12 * K); x.fillStyle = '#27305c'; x.fillRect(left + bw * 0.33, by - mast - 2, bw * 0.34, Math.max(2, 5 * K)); x.fillStyle = '#39426f'; x.fillRect(mid - K, by - mast * 2, Math.max(1.5, 3 * K), mast);
  const lit = document.createElement('canvas'); lit.width = W; lit.height = H; const l = lit.getContext('2d'), at = []; l.fillStyle = '#ff4a3a'; l.beginPath(); l.arc(mid, by - mast * 2, Math.max(2.6, 6 * K), 0, 7); l.fill();
  amounts.forEach((a, i) => { /* if a floor's short, it's the top one */
    const k = i + spare, r = Math.floor(k / cols), c = r === 0 ? i + Math.floor(spare / 2) : k % cols, X = left + M + c * pw + (pw - ww) / 2, Y = by + M * 0.6 + r * ph; at.push([X, Y, ww, wh]);
    if (!(a >= 5)) { const t = 0.75 + rnd() * 0.5; g = x.createLinearGradient(X, Y, X + ww, Y + wh); g.addColorStop(0, `rgb(${28 * t},${38 * t},${74 * t})`); g.addColorStop(0.5, `rgb(${18 * t},${25 * t},${52 * t})`); g.addColorStop(1, `rgb(${12 * t},${17 * t},${38 * t})`); x.fillStyle = g; x.fillRect(X, Y, ww, wh); return; }
    const big = Math.min(1, Math.log10(a / 5) / 4.2), h = 36 + rnd() * 8 + big * 6, L = 58 + big * 24; g = l.createLinearGradient(X, Y, X, Y + wh); g.addColorStop(0, `hsl(${h} 100% ${L + 8}%)`); g.addColorStop(1, `hsl(${h - 6} 92% ${L - 10}%)`); l.fillStyle = g; l.fillRect(X, Y, ww, wh);
    /* somebody's left the blind half down, or stayed late, or has a plant */
    const w = wide ? 1 : rnd(), q = ww / 54; if (w < 0.34) { const d = wh * (0.25 + rnd() * 0.35); l.fillStyle = 'rgba(120,60,10,.28)'; l.fillRect(X, Y, ww, d); l.fillStyle = 'rgba(90,40,0,.25)'; for (let y = 3 * q; y < d; y += 4 * q) l.fillRect(X, Y + y, ww, q); }
    else if (w < 0.52) { const p = X + ww * (0.18 + rnd() * 0.5); l.fillStyle = 'rgba(60,26,8,.72)'; l.fillRect(p, Y + wh - 9 * q, 14 * q, 9 * q); l.beginPath(); l.arc(p + 7 * q, Y + wh - 12 * q, 5 * q, 0, 7); l.fill(); }
    else if (w < 0.62) { const p = X + ww * (0.12 + rnd() * 0.6); l.fillStyle = 'rgba(40,60,20,.6)'; for (let j = 0; j < 5; j++) { l.beginPath(); l.ellipse(p + j * 3 * q, Y + wh - 8 * q - (j % 2) * 4 * q, 2.2 * q, 7 * q, (j - 2) * 0.4, 0, 7); l.fill(); } }
  });
  x.save(); x.globalCompositeOperation = 'lighter'; x.filter = `blur(${wide ? 14 : 34 * K}px)`; x.globalAlpha = 0.6; x.drawImage(lit, 0, 0); x.filter = `blur(${wide ? 4 : 9 * K}px)`; x.globalAlpha = 0.55; x.drawImage(lit, 0, 0); x.restore(); x.drawImage(lit, 0, 0);
  /* the lobby, the street, the door, and the light it throws */
  x.fillStyle = '#232c58'; x.fillRect(left, base - lobby + 4 * K, bw, 5 * K); g = x.createLinearGradient(0, base - lobby, 0, base); g.addColorStop(0, '#121939'); g.addColorStop(1, '#1d1a30'); x.fillStyle = g; x.fillRect(left, base - lobby + 9 * K, bw, lobby - 9 * K);
  g = x.createLinearGradient(0, base, 0, H); g.addColorStop(0, '#2b2438'); g.addColorStop(0.12, '#1c1a2c'); g.addColorStop(1, '#0c0c1a'); x.fillStyle = g; x.fillRect(0, base, W, H - base); x.fillStyle = 'rgba(255,220,170,.16)'; x.fillRect(0, base, W, 2);
  const D = lobby / 86; g = x.createRadialGradient(mid, base + 6 * D, 10 * D, mid, base + 30 * D, 330 * D); g.addColorStop(0, 'rgba(255,206,120,.55)'); g.addColorStop(1, 'rgba(255,206,120,0)'); x.save(); x.beginPath(); x.rect(0, base, W, H); x.clip(); x.fillStyle = g; x.fillRect(mid - 420 * D, base, 840 * D, 160 * D); x.restore();
  x.fillStyle = '#0a0d1f'; x.fillRect(mid - 92 * D, base - 66 * D, 184 * D, 66 * D); g = x.createLinearGradient(0, base - 60 * D, 0, base); g.addColorStop(0, '#ffe9b0'); g.addColorStop(1, '#ffc25a'); x.fillStyle = g; x.fillRect(mid - 84 * D, base - 58 * D, 80 * D, 58 * D); x.fillRect(mid + 4 * D, base - 58 * D, 80 * D, 58 * D);
  return at;
}

const page = document.getElementById('coins'), $ = (s) => document.querySelector(s);
if (page) {
  const coins = JSON.parse(page.textContent), amounts = coins.map((c) => c[2]), on = amounts.filter((a) => a >= 5).length, how = new URLSearchParams(location.search).get('draw');
  if (how) { /* only for taking the pictures */
    const wide = how === 'card', W = wide ? 1200 : 1600, H = wide ? 630 : 2000, cv = Object.assign(document.createElement('canvas'), { width: W, height: H }); document.body.className = 'draw ' + how; document.body.replaceChildren(cv);
    build(cv, amounts, wide ? { W, H, wide, cols: Math.ceil(amounts.length / 13), box: { left: 468, right: 1156, base: 572, lobby: 40, top: 138 } } : { W, H, cols: 13, box: { left: 600, right: 1548, base: 1846, lobby: 86, top: 226 } });
    const add = (tag, text, c) => { const e = document.createElement(tag); e.textContent = text; if (c) e.className = c; document.body.append(e); return e; };
    const t = add('div', '', 't'); t.innerHTML = '<h1></h1><h2>coins use a famous coin’s name.</h2><p class="p">The light’s on if there’s $5 or more in it.</p><p class="q"><b class="y"></b> on.<br><b class="o"></b> off.</p>'; t.querySelector('h1').textContent = amounts.length.toLocaleString('en-US'); t.querySelector('.y').textContent = on; t.querySelector('.o').textContent = amounts.length - on;
    Object.assign(add('img', '', 'noun'), { src: 'noun.png', alt: '' }); add('span', '@officenoun', 'sig'); add('span', 'counted on Solana, ' + document.documentElement.dataset.day, 'when'); document.fonts.ready.then(() => { document.body.dataset.ready = '1'; });
  } else { /* the one you can tap */
    const cv = $('#tower'), tell = $('#tell'); let at = [], W = 0, now = -1;
    const draw = () => { const wide = cv.clientWidth; if (!wide || wide === W) return; W = wide; const s = Math.min(2, devicePixelRatio || 1), w = Math.round(wide * s), h = Math.round(w * 1.25); cv.width = w; cv.height = h; at = build(cv, amounts, { W: w, H: h, cols: 13, box: { left: w * 0.1, right: w * 0.94, base: h * 0.925, lobby: h * 0.045, top: h * 0.1 } }).map((b) => b.map((v) => v / s)); mark(); };
    const mark = () => { const m = $('#mark'); if (now < 0) { m.hidden = true; return; } const [x, y, w, h] = at[now]; m.hidden = false; Object.assign(m.style, { left: x - 3 + 'px', top: y - 3 + 'px', width: w + 6 + 'px', height: h + 6 + 'px' }); };
    const money = (n) => (n < 0.005 ? '$0' : n < 100 ? '$' + n.toFixed(2) : '$' + Math.round(n).toLocaleString('en-US'));
    const pick = (i) => { now = (i + coins.length) % coins.length; const [id, symbol, n] = coins[now], a = document.createElement('a'); a.href = '/market/floor/#' + id; a.textContent = 'Look at it on the floor'; tell.replaceChildren(Object.assign(document.createElement('b'), { textContent: (symbol || 'A coin') + ' · ' + money(n) }), ' ' + id.slice(0, 4) + '…' + id.slice(-4) + '. ', a); mark(); };
    cv.addEventListener('click', (e) => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let best = -1, near = 26; at.forEach(([a, b, w, h], i) => { const d = Math.hypot(Math.max(a - x, 0, x - a - w), Math.max(b - y, 0, y - b - h)); if (d < near) { near = d; best = i; } }); if (best >= 0) pick(best); });
    cv.addEventListener('keydown', (e) => { const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 13, ArrowUp: -13 }[e.key]; if (!step) return; e.preventDefault(); pick(now < 0 ? 0 : now + step); });
    new ResizeObserver(draw).observe(cv); draw();
  }
}
