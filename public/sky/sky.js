/* the office tonight: every light in a building with a billion desks, seen from a long way off.
   desk 1's in the middle, and desk one billion's at the end of the arm. reads one list, sends nothing, keeps nothing. */
(() => {
  "use strict";
  const API = "https://pointcast.xyz/api/desks?sky", LINK = "https://pointcast.xyz/d/", $ = (i) => document.getElementById(i);
  const W = {
    en: { h1: ["the office tonight.", "the office today."], count: (n) => `a billion desks. ${n} of them ${n === 1 ? "has" : "have"} a light on.`, far: "can’t see it from here right now. it’s still there.", leave: "leave a lamp on for somebody", sit: "pick a desk", all: "everybody’s name", k1: "a lamp left on for somebody", k2: "somebody with a desk", k3: "desk 1’s in the middle. desk one billion’s at the end of the arm.", go: "go over there", desk: (n) => `desk ${n}`, by: (w, b) => `left on by ${w || "somebody"}. ${b}`, why: ["working tonight.", "on the road.", "a long way off.", "had a long year.", "thank you.", "missed.", "no reason."], new: (w) => `a light just came on: ${w}.`, in: "closer", out: "further away", x: "close", kept: "this one’s kept for them.", pic: (n) => `a night sky with a spiral of dark desks in it, and ${n} lights. the names are in a list under it.` },
    es: { h1: ["la oficina esta noche.", "la oficina hoy."], count: (n) => `mil millones de escritorios. ${n} con la luz encendida.`, far: "ahora mismo no se ve desde aquí. sigue ahí.", leave: "déjale una luz a alguien", sit: "elige un escritorio", all: "todos los nombres", k1: "una luz que alguien dejó para otra persona", k2: "alguien con escritorio", k3: "el escritorio 1 está en el centro. el mil millones, al final del brazo.", go: "ir hasta allí", desk: (n) => `escritorio ${n}`, by: (w, b) => `la dejó ${w || "alguien"}. ${b}`, why: ["trabaja esta noche.", "está de camino.", "está lejos.", "tuvo un año largo.", "gracias.", "se le echa de menos.", "porque sí."], new: (w) => `se acaba de encender una luz: ${w}.`, in: "más cerca", out: "más lejos", x: "cerrar", kept: "este se lo guardamos.", pic: (n) => `un cielo de noche con una espiral de escritorios a oscuras y ${n} luces. los nombres están en la lista de abajo.` },
    pt: { h1: ["o escritório hoje à noite.", "o escritório hoje."], count: (n) => `um bilhão de mesas. ${n} com a luz acesa.`, far: "agora não dá pra ver daqui. continua lá.", leave: "deixe uma luz acesa pra alguém", sit: "escolha uma mesa", all: "todos os nomes", k1: "uma luz que alguém deixou pra outra pessoa", k2: "alguém com mesa", k3: "a mesa 1 fica no meio. a mesa um bilhão, na ponta do braço.", go: "ir até lá", desk: (n) => `mesa ${n}`, by: (w, b) => `quem deixou foi ${w || "alguém"}. ${b}`, why: ["trabalha hoje à noite.", "está na estrada.", "está longe.", "teve um ano comprido.", "obrigado.", "faz falta.", "sem motivo."], new: (w) => `uma luz acabou de acender: ${w}.`, in: "mais perto", out: "mais longe", x: "fechar", kept: "essa está guardada.", pic: (n) => `um céu à noite com uma espiral de mesas no escuro e ${n} luzes. os nomes estão na lista embaixo.` },
    zh: { h1: ["今晚的办公室。", "今天的办公室。"], count: (n) => `十亿张桌子，亮着 ${n} 盏灯。`, far: "现在这里看不见，灯都还在。", leave: "给某个人留一盏灯", sit: "挑一张桌子", all: "所有的名字", k1: "有人给别人留的灯", k2: "有桌子的人", k3: "1 号桌在正中间，第十亿号在最外面。", go: "过去看看", desk: (n) => `${n} 号桌`, by: (w, b) => `${w || "有人"}留的灯。${b}`, why: ["今晚在上班。", "在路上。", "离得很远。", "这一年很长。", "谢谢。", "想念。", "没有理由。"], new: (w) => `刚亮起一盏灯：${w}。`, in: "近一点", out: "远一点", x: "关上", kept: "这张给他留着。", pic: (n) => `夜空里有一条由黑着的桌子组成的旋臂，亮着 ${n} 盏灯。名字在下面的列表里。` },
    ja: { h1: ["今夜のオフィス。", "今日のオフィス。"], count: (n) => `机は十億台。灯りがついているのは ${n} 台。`, far: "今はここから見えません。灯りはついています。", leave: "だれかに灯りを残す", sit: "机をえらぶ", all: "みんなの名前", k1: "だれかのために残した灯り", k2: "机のある人", k3: "1番の机がまんなか。十億番はいちばん外。", go: "行ってみる", desk: (n) => `${n}番の机`, by: (w, b) => `${w || "だれか"}が残した灯り。${b}`, why: ["今夜も仕事。", "移動中。", "遠くにいる。", "長い一年だった。", "ありがとう。", "会いたい。", "理由なし。"], new: (w) => `灯りがひとつつきました。${w}。`, in: "近づく", out: "離れる", x: "閉じる", kept: "この机はとってあります。", pic: (n) => `夜空に、暗い机の渦巻きと ${n} の灯り。名前は下のリストにあります。` },
  };
  const ask = new URLSearchParams(location.search).get("l"), mine = (navigator.language || "en").slice(0, 2);
  let L = W[ask] ? ask : W[mine] ? mine : "en"; const t = (k, ...a) => (typeof W[L][k] === "function" ? W[L][k](...a) : W[L][k]);
  const c = $("c"), g = c.getContext("2d"), far = document.createElement("canvas"), fg = far.getContext("2d"), calm = matchMedia("(prefers-reduced-motion: reduce)");
  const AMB = "#ffb81f", WHITE = "#ffffff", TURN = 2.15, START = -2.2, commas = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, ",");
  /* where a desk is. each arm-third is ten times as many desks as the last */
  const at = (n) => { const u = Math.log10(Math.max(n, 1)) / 9, a = START + u * 2 * Math.PI * TURN, r = .074 + .926 * Math.pow(u, 1.02); return [r * Math.cos(a), r * Math.sin(a) * .96, a]; };
  let seed = 1224; const rnd = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
  const dust = Array.from({ length: 3000 }, () => { const n = Math.pow(10, 9 * Math.pow(rnd(), .62)), [x, y, a] = at(n), r = Math.hypot(x, y), s = (rnd() + rnd() + rnd() - 1.5) * 1.2 * (.016 + r * .058); return [x + s * Math.cos(a), y + s * Math.sin(a), .7 + rnd() * 1.3, ["#2b3f85", "#35509f", "#22336e", "#4a66c4"][Math.floor(rnd() * 4)]]; });
  let S = [], kept = [], view = { x: 0, y: 0, k: 1 }, w = 0, h = 0, d = 1, R = 1, ox = 0, oy = 0, tags = [], pick = null, dirty = true, seen = null, flash = [], ok = true;
  const px = (s) => [ox + (s[0] + view.x) * R * view.k, oy + (s[1] + view.y) * R * view.k];
  function size() { d = Math.min(devicePixelRatio || 1, 2); w = innerWidth; h = innerHeight; for (const e of [c, far]) { e.width = w * d; e.height = h * d; } const wide = w > 860 && h > 560, top = wide || h < 560 ? 22 : $("count").getBoundingClientRect().bottom || 110, bot = h - (h < 560 ? 58 : wide ? 104 : 176); R = Math.max(90, Math.min(w * (wide ? .4 : .47), (bot - top) / 2)); ox = w * (wide || h < 560 ? .6 : .5); oy = (top + bot) / 2; back(); }
  /* people who sit next to each other still get a star each */
  function place(rows) {
    const out = [], grid = new Map(), key = (x, y) => `${Math.floor(x / .06)},${Math.floor(y / .06)}`;
    for (const [n, name, kind, when, inn, by, why] of rows) {
      let [x, y, a] = at(n);
      for (let k = 0; k < 10; k += 1) { let near = null; const gx = Math.floor(x / .06), gy = Math.floor(y / .06); for (let i = -1; i < 2; i += 1) for (let j = -1; j < 2; j += 1) for (const s of grid.get(`${gx + i},${gy + j}`) || []) if (Math.hypot(s[0] - x, s[1] - y) < .05) near = s; if (!near) break; const b = near[0] === x && near[1] === y ? a + Math.PI / 2 : Math.atan2(y - near[1], x - near[0]); x = near[0] + .052 * Math.cos(b); y = near[1] + .052 * Math.sin(b); }
      const s = [x, y]; s.n = n; s.name = String(name); s.lamp = kind === "lamp"; s.at = when; s.in = inn; s.by = by; s.why = why; s.t = rnd() * 7; out.push(s); const q = key(x, y); grid.set(q, [...(grid.get(q) || []), s]);
    }
    return out;
  }
  function star(q, x, y, z, col) { const b = z * .14; q.fillStyle = col; q.beginPath(); q.moveTo(x, y - z); q.quadraticCurveTo(x + b, y - b, x + z, y); q.quadraticCurveTo(x + b, y + b, x, y + z); q.quadraticCurveTo(x - b, y + b, x - z, y); q.quadraticCurveTo(x - b, y - b, x, y - z); q.fill(); }
  const big = () => Math.max(.62, Math.min(1.5, R / 330)) * Math.min(1.5, .82 + view.k * .18);
  function back() {
    fg.setTransform(d, 0, 0, d, 0, 0); fg.fillStyle = "#060b1f"; fg.fillRect(0, 0, w, h); const m = Math.min(2.2, Math.sqrt(view.k)) * Math.max(.7, Math.min(1.2, R / 380));
    for (const p of dust) { const [x, y] = px(p); if (x < -4 || y < -4 || x > w + 4 || y > h + 4) continue; fg.fillStyle = p[3]; fg.beginPath(); fg.arc(x, y, p[2] * m, 0, 7); fg.fill(); }
    for (const s of kept) { const [x, y] = px(s); if (x < 0 || y < 0 || x > w || y > h) continue; fg.fillStyle = "#cfe0ff30"; fg.beginPath(); fg.arc(x, y, 4.4 * m, 0, 7); fg.fill(); fg.fillStyle = "#eaf1ff"; fg.beginPath(); fg.arc(x, y, 1.7 * m, 0, 7); fg.fill(); }
    /* names go wherever there's room. the newest first */
    const used = S.map((s) => { const [x, y] = px(s); return [x - 11, y - 11, x + 11, y + 11]; }), box = (r) => $(r) && !$(r).hidden ? $(r).getBoundingClientRect() : null; tags = [];
    for (const e of [(() => { const r = document.createRange(); r.selectNodeContents($("h1")); return r.getBoundingClientRect(); })(), $("count").getBoundingClientRect(), document.querySelector(".do").getBoundingClientRect(), document.querySelector(".zoom").getBoundingClientRect(), box("one")]) if (e) used.push([e.left - 6, e.top - 6, e.right + 6, e.bottom + 6]);
    const hit = (b) => used.some((u) => b[0] < u[2] && b[2] > u[0] && b[1] < u[3] && b[3] > u[1]), z = Math.round(Math.max(13, Math.min(19, R / 20)));
    const line = [...S].sort((a, b) => (b === pick) - (a === pick) || b.lamp - a.lamp || b.at - a.at), more = view.k > 3 ? kept.filter((s) => s.n > 9) : [];                 // the first few are on top of each other
    for (const s of [...line, ...more].slice(0, 260)) {
      const [x, y] = px(s); if (x < 0 || y < 0 || x > w || y > h) continue; const f = `${s.lamp ? 700 : 500} ${s.lamp ? z : z - 2}px Jost,"Hiragino Sans","PingFang SC","Noto Sans CJK SC",system-ui,sans-serif`; fg.font = f; const long = fg.measureText(s.name).width;
      for (const [dx, dy, left] of [[15, 5, 0], [-15, 5, 1], [10, -13, 0], [-10, -13, 1], [10, 23, 0], [-10, 23, 1], [-long / 2, -18, 0], [-long / 2, 30, 0]]) { const a = left ? x + dx - long : x + dx, b = [a - 3, y + dy - z, a + long + 3, y + dy + 5]; if (b[0] < 6 || b[2] > w - 6 || hit(b)) continue; used.push(b); tags.push([s, a, y + dy, f]); break; }
    }
    dirty = true;
  }
  function draw(now) {
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(far, 0, 0); g.setTransform(d, 0, 0, d, 0, 0); const m = big(), still = calm.matches; const [mx, my] = px([0, 0]); g.fillStyle = "#ffeecb22"; g.beginPath(); g.arc(mx, my, 15 * m, 0, 7); g.fill(); g.fillStyle = "#ffeecb"; g.beginPath(); g.arc(mx, my, 5 * m, 0, 7); g.fill();
    for (const s of S) { const [x, y] = px(s); if (x < -40 || y < -40 || x > w + 40 || y > h + 40) continue; const u = still ? 1 : .84 + .16 * Math.sin(now / 900 + s.t * 3), z = (s.lamp ? 12 : 9) * m * (s === pick ? 1.5 : 1), col = s.lamp ? AMB : WHITE; g.globalAlpha = .17 * u; g.fillStyle = col; g.beginPath(); g.arc(x, y, z * 1.65 * u, 0, 7); g.fill(); g.globalAlpha = 1; star(g, x, y, z * (.9 + .1 * u), col); }
    for (const [s, x, y, f] of tags) { g.font = f; g.fillStyle = s.lamp ? AMB : s === pick ? WHITE : s.n < 1000 ? "#8fa9ec" : "#cfe0ff"; g.fillText(s.name, x, y); }
    flash = flash.filter((f) => now - f.t < 3400); for (const f of flash) { const [x, y] = px(f.s), u = (now - f.t) / 3400; for (let k = 0; k < 2; k += 1) { const v = u * 1.4 - k * .3; if (v <= 0 || v >= 1) continue; g.globalAlpha = 1 - v; g.strokeStyle = AMB; g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, 12 + v * 80, 0, 7); g.stroke(); } g.globalAlpha = 1; }
  }
  let last = 0; const loop = (now) => { requestAnimationFrame(loop); if (document.hidden) return; if (!dirty && !flash.length && (calm.matches || now - last < 60)) return; last = now; dirty = false; draw(now); };
  function words() {
    const now = new Date().getHours(); $("h1").textContent = W[L].h1[now > 5 && now < 17 ? 1 : 0]; document.documentElement.lang = L === "zh" ? "zh-Hans" : L; for (const e of document.querySelectorAll("[data-t]")) e.textContent = t(e.dataset.t); $("lang").value = L; for (const [i, k] of [["in", "in"], ["out", "out"], ["x", "x"]]) { $(i).setAttribute("aria-label", t(k)); $(i).title = t(k); }
    const q = L === "en" ? "" : `?l=${L}`; $("leave").href = `/lamp/${q}`; $("sit").href = `/desks/${q}`; tell(); if (pick) card(pick);
  }
  function tell() { $("count").textContent = ok ? (seen ? t("count", commas(S.length + kept.length)) : "") : t("far"); c.setAttribute("aria-label", t("pic", S.length + kept.length)); $("list").replaceChildren(...[...S].sort((a, b) => b.lamp - a.lamp || b.at - a.at).map((s) => { const li = document.createElement("li"), a = document.createElement("a"); a.href = where(s); a.textContent = s.name; if (s.lamp) li.className = "l"; li.append(a, ` ${commas(s.n)}`); return li; })); }
  const where = (s) => `${LINK}${s.n}${L === "en" ? "" : `?l=${L}`}`;
  function card(s) { pick = s; $("one").hidden = !s; if (s) { $("who").textContent = s.name; $("num").textContent = t("desk", commas(s.n)); $("by").textContent = s.lamp ? t("by", s.by, W[L].why[s.why] || "") : s.n < 1000 ? t("kept") : ""; $("go").href = where(s); } back(); }
  const zoom = (k, x = ox, y = oy) => { const was = view.k; view.k = Math.max(1, Math.min(14, was * k)); const f = (1 / (R * view.k)) - (1 / (R * was)); view.x += (x - ox) * f; view.y += (y - oy) * f; keep(); };
  function keep() { const m = 1.05 - .35 / view.k; if (view.k === 1) view.x = view.y = 0; view.x = Math.max(-m, Math.min(m, view.x)); view.y = Math.max(-m, Math.min(m, view.y)); back(); }
  const P = new Map(); let moved = 0, gap = 0;
  c.addEventListener("pointerdown", (e) => { c.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 1) moved = 0; gap = 0; c.style.cursor = "grabbing"; });
  c.addEventListener("pointermove", (e) => { const p = P.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; P.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.abs(dx) + Math.abs(dy); if (P.size === 2) { const [a, b] = [...P.values()], q = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) zoom(q / gap, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); gap = q; return; } if (view.k > 1) { view.x += dx / (R * view.k); view.y += dy / (R * view.k); keep(); } });
  const up = (e) => { if (!P.delete(e.pointerId)) return; gap = 0; c.style.cursor = "grab"; if (e.type === "pointerup" && moved < 9 && !P.size) { let best = null, near = 26; for (const s of [...S, ...(view.k > 2 ? kept : [])]) { const [x, y] = px(s), q = Math.hypot(x - e.clientX, y - e.clientY); if (q < near) { near = q; best = s; } } if (!best) for (const [s, x, y] of tags) { g.font = tags.find((v) => v[0] === s)[3]; if (e.clientX > x - 4 && e.clientX < x + g.measureText(s.name).width + 4 && e.clientY < y + 7 && e.clientY > y - 20) best = s; } card(best); } };
  c.addEventListener("pointerup", up); c.addEventListener("pointercancel", up); c.addEventListener("wheel", (e) => { e.preventDefault(); zoom(Math.exp(-e.deltaY * .0016), e.clientX, e.clientY); }, { passive: false });
  c.addEventListener("keydown", (e) => { const s = .14 / view.k, m = { ArrowLeft: [s, 0], ArrowRight: [-s, 0], ArrowUp: [0, s], ArrowDown: [0, -s] }[e.key]; if (m) { view.x += m[0]; view.y += m[1]; keep(); e.preventDefault(); } else if (e.key === "+" || e.key === "=") zoom(1.4); else if (e.key === "-") zoom(1 / 1.4); else if (e.key === "Escape") card(null); });
  $("in").onclick = () => zoom(1.6); $("out").onclick = () => zoom(1 / 1.6); $("x").onclick = () => { card(null); c.focus(); }; $("lang").onchange = (e) => { L = e.target.value; words(); size(); };
  async function look() {
    if (document.hidden) return; const stop = new AbortController(), k = setTimeout(() => stop.abort(), 15000);
    try {
      const r = await fetch(API, { signal: stop.signal }), j = await r.json(); if (!j || !Array.isArray(j.lights)) throw new Error("shape"); const was = seen; seen = new Set(j.lights.map((x) => x[0])); ok = true; seed = 77; S = place(j.lights); if (pick) pick = S.find((s) => s.n === pick.n) || null;
      const fresh = was ? S.filter((s) => !was.has(s.n)).slice(0, 5) : []; tell(); back(); if (fresh.length) { $("count").textContent = t("new", fresh[0].name); flash.push(...fresh.map((s) => ({ s, t: performance.now() }))); setTimeout(tell, 6000); }
    } catch { ok = !!seen; tell(); } finally { clearTimeout(k); }
  }
  addEventListener("resize", size); document.addEventListener("visibilitychange", () => { dirty = true; if (!document.hidden) look(); });
  words(); size(); look(); requestAnimationFrame(loop); setInterval(look, 75000); document.fonts && document.fonts.ready.then(size);
  fetch("/desks/kept.json").then((r) => r.json()).then((j) => { seed = 5; kept = Object.entries(j.kept || {}).filter(([n, v]) => +n > 0 && typeof v === "string").map(([n, v]) => { const [x, y, a] = at(+n), q = (rnd() - .5) * .09, s = [x + q * Math.cos(a), y + q * Math.sin(a)]; s.n = +n; s.name = v; s.at = 0; s.t = 0; return s; }); tell(); back(); }).catch(() => {});
})();
