/* the ring of everybody on our walls. a thread means one of them owns something the other one made. run a finger round the
   rim and each artist comes up in the middle with their threads lit. every thread's a string: long ones are low. CC0 */
const TAU = Math.PI * 2, still = matchMedia("(prefers-reduced-motion: reduce)").matches, $ = (s, e = document) => e.querySelector(s);
const NIGHT = { faint: [255, 240, 214, .10], to: [255, 190, 60], from: [255, 122, 144], edge: "#d4b06e", dim: .5 }, PAPER = { faint: [38, 44, 92, .13], to: [217, 83, 30], from: [42, 85, 201], edge: "#6b5a3a", dim: .62 };
const say = (a) => (a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a.at(-1));
const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

/* the strings: plucked once each when the sound's first turned on, then kept */
let air = null, notes = [];
const SCALE = [0, 2, 4, 7, 9], PITCH = Array.from({ length: 18 }, (_, i) => 130.81 * 2 ** ((SCALE[i % 5] + 12 * Math.floor(i / 5)) / 12)).reverse();
function tune() {
  air = new (window.AudioContext || window.webkitAudioContext)(); const rate = air.sampleRate, out = air.createDynamicsCompressor(); out.connect(air.destination); air.out = out;
  notes = PITCH.map((f) => { const n = Math.round(rate / f), len = Math.round(rate * 1.5), b = air.createBuffer(1, len, rate), d = b.getChannelData(0), s = new Float32Array(n); let last = 0;
    for (let i = 0; i < n; i++) { last = last * .55 + (Math.random() * 2 - 1) * .45; s[i] = last; } const keep = f > 500 ? .993 : .997;
    for (let i = 0, p = 0; i < len; i++) { const q = (p + 1) % n; d[i] = s[p]; s[p] = (s[p] + s[q]) * .5 * keep; p = q; } let top = 0; for (const v of d) top = Math.max(top, Math.abs(v)); for (let i = 0; i < len; i++) d[i] *= (.9 / top) * Math.min(1, (len - i) / 4000); return b; });
}
function pluck(k, when, loud) { const s = air.createBufferSource(), g = air.createGain(); s.buffer = notes[k]; g.gain.value = loud; s.connect(g).connect(air.out); s.start(air.currentTime + when); }

export async function ring(root, { paper = false, spin = false } = {}) {
  const [{ people, links }, sheet] = await Promise.all([fetch("/by/ring.json").then((r) => r.json()), load("/by/faces.webp")]);
  const c = $("canvas", root), g = c.getContext("2d"), rim = $(".rim", root), hub = $(".hub", root), words = root.parentElement.querySelector(".words"), look = paper ? PAPER : NIGHT, n = people.length, mine = people.map(() => []);
  links.forEach((l, k) => { mine[l[0]].push(k); mine[l[1]].push(k); });
  let w = 0, R = 0, at = Math.max(0, people.findIndex((p) => p.slug === root.dataset.who)), lit = people.map((_, i) => (i === at ? 1 : 0)), hit = links.map(() => -9), going = false, loud = false;
  const spot = (i, r = R) => { const a = (i / n) * TAU - TAU / 4; return [w / 2 + Math.cos(a) * r, w / 2 + Math.sin(a) * r]; };
  const near = (k, i) => links[k][0] === i || links[k][1] === i, other = (k, i) => (links[k][0] === i ? links[k][1] : links[k][0]);
  /* l is [a, b, who]: 1 when a owns one by b, 2 when b owns one by a, 3 when it's both */
  const owns = (k, i) => (links[k][0] === i ? links[k][2] & 1 : links[k][2] & 2) > 0, owned = (k, i) => (links[k][0] === i ? links[k][2] & 2 : links[k][2] & 1) > 0;
  const span = (k) => { const d = Math.abs(links[k][0] - links[k][1]) / n; return Math.min(d, 1 - d) * 2; };
  function thread(k, now) {
    const [a, b] = links[k], [x1, y1] = spot(a, R - 11), [x2, y2] = spot(b, R - 11), pull = .08 + .5 * (1 - span(k)), mx = (x1 + x2) / 2 - w / 2, my = (y1 + y2) / 2 - w / 2, t = (now - hit[k]) / 1000;
    const shake = t >= 0 && t < 1.6 && !still ? Math.sin(t * (34 + 40 * (1 - span(k)))) * Math.exp(-t * 3.4) * w * .022 : 0, len = Math.hypot(x2 - x1, y2 - y1) || 1;
    g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo(w / 2 + mx * pull * 1.6 - ((y2 - y1) / len) * shake * 2, w / 2 + my * pull * 1.6 + ((x2 - x1) / len) * shake * 2, x2, y2);
  }
  const frame = (i, size, alpha) => { const [sx, sy, sw, sh] = people[i].at, q = size / Math.max(sw, sh), W = sw * q, H = sh * q, [x, y] = spot(i, R + (size - R * .085) * .32); g.globalAlpha = alpha; g.fillStyle = look.edge; g.fillRect(x - W / 2 - 1.2, y - H / 2 - 1.2, W + 2.4, H + 2.4); g.drawImage(sheet, sx, sy, sw, sh, x - W / 2, y - H / 2, W, H); g.globalAlpha = 1; };
  function draw(now) {
    let busy = false; people.forEach((_, i) => { const to = i === at ? 1 : 0, d = to - lit[i]; if (Math.abs(d) > .01) { lit[i] += still ? d : d * .22; busy = true; } else lit[i] = to; });
    g.clearRect(0, 0, w, w); g.lineCap = "round"; g.lineWidth = 1; g.strokeStyle = `rgba(${look.faint})`; links.forEach((l, k) => { thread(k, now); g.stroke(); });
    links.forEach((l, k) => { for (const i of [l[0], l[1]]) if (lit[i] > .02) { const v = lit[i], both = l[2] === 3, col = owned(k, i) ? look.to : look.from; if (now - hit[k] < 1600 && now >= hit[k] - 1200) busy = true;
      thread(k, now); if (!paper) { g.strokeStyle = `rgba(${col},${.16 * v})`; g.lineWidth = 6; g.stroke(); } g.strokeStyle = `rgba(${col},${v})`; g.lineWidth = both ? 2.6 : 1.7; g.stroke(); if (both) { g.setLineDash([5, 7]); g.strokeStyle = `rgba(${look.from},${v})`; g.stroke(); g.setLineDash([]); } } });
    const s = R * .085, on = people.map((_, i) => Math.max(lit[i] * 1.0, ...mine[i].map((k) => lit[other(k, i)] * .72), 0));
    people.map((_, i) => i).sort((a, b) => on[a] - on[b]).forEach((i) => frame(i, s * (1 + on[i] * (n > 40 ? 1.5 : .9)), look.dim + (1 - look.dim) * Math.min(1, on[i] * 1.5)));
    if (busy) requestAnimationFrame(draw); else going = false;
  }
  const wake = () => { if (!going) { going = true; requestAnimationFrame(draw); } };
  function size() { const r = root.getBoundingClientRect().width, d = Math.min(3, devicePixelRatio || 1); w = r; R = r * .435; c.width = c.height = Math.round(r * d); g.setTransform(d, 0, 0, d, 0, 0); g.imageSmoothingQuality = "high"; wake(); }
  function play(few) {
    const ks = [...mine[at]].sort((a, b) => span(b) - span(a)), some = few ? ks.filter((_, i) => i % Math.ceil(ks.length / 5) === 0) : ks, gap = Math.min(.07, 1.3 / ks.length), now = performance.now();
    some.forEach((k, i) => { hit[k] = now + i * gap * 1000; if (loud && air) pluck(Math.max(0, Math.min(17, Math.round((1 - span(k)) * 17) )), i * gap, .5 / Math.sqrt(1 + some.length * .35)); });
  }
  function tell() {
    const p = people[at], to = mine[at].filter((k) => owned(k, at)).map((k) => people[other(k, at)]), from = mine[at].filter((k) => owns(k, at)).map((k) => people[other(k, at)]), a = $("a", hub), img = $("img", hub);
    a.href = "/by/" + p.slug + "/"; $("b", hub).textContent = p.name; if (img.dataset.src !== p.pic) { img.dataset.src = p.pic; img.src = "/wall/art/" + p.pic; }
    const t = $("[data-tell]", root.parentElement); if (t) { t.hidden = !p.tell; if (p.tell) { t.textContent = "Tell " + p.name; t.href = "https://x.com/intent/tweet?text=" + encodeURIComponent(p.tell) + "&url=" + encodeURIComponent("https://officenoun.xyz/by/" + p.slug + "/"); } }
    rim.setAttribute("aria-valuenow", at + 1); rim.setAttribute("aria-valuetext", p.name); const pick = $("select", root.parentElement); if (pick) pick.value = p.slug; if (!words) return;
    const line = (cls, list, before, after) => { if (!list.length) return null; const e = document.createElement("p"); e.className = cls; e.append(before); list.forEach((q, i) => { const l = document.createElement("a"); l.href = "/by/" + q.slug + "/"; l.textContent = q.name; if (i) e.append(i === list.length - 1 ? " and " : ", "); e.append(l); }); e.append(after === "." && list.at(-1).name.endsWith(".") ? "" : after); return e; };
    words.replaceChildren(...[line("to", to, "", (to.length === 1 ? " owns" : " own") + " something by " + p.name + (p.name.endsWith(".") ? "" : ".")), line("from", from, p.name + " owns something by ", ".")].filter(Boolean));
  }
  const go = (i, few = false) => { i = (i + n) % n; if (i !== at) { at = i; tell(); } play(few); wake(); };
  const under = (e) => { const r = root.getBoundingClientRect(), a = Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) + TAU / 4; return Math.round((((a % TAU) + TAU) % TAU) / TAU * n) % n; };
  let held = false; const move = (e) => { const i = under(e); if (i !== at) { go(i, true); navigator.vibrate?.(4); } };
  rim.onpointerdown = (e) => { held = true; try { rim.setPointerCapture(e.pointerId); } catch {} touched(); if (loud) air.resume(); const i = under(e); go(i, i !== at); };
  rim.onpointermove = (e) => { if (held || e.pointerType === "mouse") { if (!held) touched(); move(e); } }; rim.onpointerup = () => { if (held) play(false); held = false; wake(); }; rim.onpointercancel = () => { held = false; };
  rim.onkeydown = (e) => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (d) { e.preventDefault(); touched(); go(at + d); } else if (e.key === "Enter") $("a", hub).click(); };
  const pick = $("select", root.parentElement); if (pick) pick.onchange = () => { touched(); go(people.findIndex((p) => p.slug === pick.value)); };
  const bell = $("[data-strings]", root.parentElement); if (bell) bell.onclick = () => { loud = !loud; if (loud) { if (!air) tune(); air.resume(); play(false); wake(); } bell.textContent = loud ? "Turn the strings off" : "Turn the strings on"; bell.setAttribute("aria-pressed", loud); };
  rim.setAttribute("aria-valuemin", 1); rim.setAttribute("aria-valuemax", n);
  let turn = 0; function touched() { clearInterval(turn); turn = 0; } if (spin && !still) turn = setInterval(() => { if (!document.hidden && root.getBoundingClientRect().bottom > 0) go(at + 1); }, 2600);
  new ResizeObserver(size).observe(root); size(); tell(); if (!still) play(false); root.dataset.ready = "1"; return { go, people, size };
}
for (const e of document.querySelectorAll(".ring:not([data-later])")) ring(e, { spin: "spin" in e.dataset }).catch(() => { e.hidden = true; });
