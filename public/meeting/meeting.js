/* The meeting · CC0. One item, hundreds of colleagues, and a door.
   lines.js is the writers' room. bus.js lets people walk in on each other: pressing the button sends
   two numbers, which employee and which excuse. On officenoun.xyz the page also looks up the public
   holder count once a minute. Nothing else leaves it. */
(function (root) {
  "use strict";
  const MIN = 3000; // a minute of the tape, in ms
  /* "12b3" is a buy in size band 3, twelve minutes before the tape ends. b buys, s sells.
     band 0 is a cent or so, 1 is under a dollar, 2 and up are a dollar or more. */
  function tape(s) {
    const by = new Map(); let end = 0;
    String(s).trim().split(/\s+/).forEach((x) => {
      const m = /^(\d+)([bs])([0-4])$/.exec(x); if (!m) return;
      const k = +m[1], e = by.get(k) || { a: 0, x: 0, d: 0 }; end = Math.max(end, k);
      if (m[3] === "0") e.d++; else if (m[3] !== "1") e[m[2] === "b" ? "a" : "x"]++;
      by.set(k, e);
    });
    return [...by].sort((p, q) => q[0] - p[0]).map(([k, e]) => ({ t: (end - k) * MIN, a: e.a, x: e.x, d: e.d })).filter((e) => e.a || e.x || e.d);
  }
  const band = (p) => (p < 0.2 ? "start" : p < 0.6 ? "mid" : p < 0.9 ? "late" : "end");
  function parse(v) { const s = String(v).replace(/[,\s_.]/g, ""); return /^\d{1,10}$/.test(s) ? Number(s) : NaN; }
  const fill = (s, o) => String(s).replace(/\{(\w+)\}/g, (m, k) => (k in o ? o[k] : m));
  root.MeetingRoom = { tape, band, parse, fill };
  if (!root.document) return;

  const S = root.OfficeStaff, L = root.MeetingLines, $ = (i) => document.getElementById(i);
  const CA = "8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UKu", START = Date.parse("2026-12-22T17:10:00-08:00"), FULL = 45000;
  const LIVE = /(^|\.)officenoun\.xyz$/.test(location.hostname) || document.documentElement.hasAttribute("data-live");
  const still = matchMedia("(prefers-reduced-motion:reduce)").matches;
  /* every trade in the pool for six hours ending about 5:20 pm on dec 22, 2026 */
  const TAPE = "0b3 1s3 5b0 5b0 8b2 8b2 8b2 12b0 15b0 17b2 17b0 18s2 18s3 19b0 23b0 26s1 27s2 27s1 29b0 32s1 33b0 34b0 34b2 35b3 36s3 37b0 37b3 44b0 45b2 46b0 48b0 49s1 51b0 51b3 51b0 53b0 58b0 60b0 62b3 62s2 63b3 63b2 63b4 64b2 64b0 66b0 68b0 70b0 75b0 75b0 80b0 81b0 83s2 83s2 84s4 85b0 86b0 90b0 92s3 97b0 98b0 102b2 104b0 107b0 109s1 109b3 110b0 115b0 120b0 122b0 123s1 123s1 124s4 124s4 126s2 126b0 131s1 131b4 132b0 132s3 133s2 133b0 134s1 134s3 134b4 134b0 136b0 138s3 139s2 141b3 141b0 145b0 146b0 148s1 148s1 148s1 148s1 150b2 152b0 153b0 157b0 159b0 159s2 159s2 165b0 166b2 167b3 169b2 169b2 169b0 173b0 174b0 174b0 174b0 175s3 175s3 175s3 176s2 176b2 177b4 178b0 182b3 182b3 182b4 182b0 183s4 185s1 186b2 186b2 186b3 186b3 186s4 186b0 187s3 189s2 189s4 189b4 189b3 189b3 189b3 189b3 189b4 189s4 190b0 193s3 193b0 195b0 199b0 200b0 202b2 203b2 205b0 206b0 207b3 211b2 211b2 212b2 212b2 212b0 214s2 216b2 216b0 220b0 220b3 220s3 223b4 223s3 223b4 223s2 223s4 226s2 229b1 229b1 229s4 229s2 230b0 230s2 234s2 234b2 234b3 234b2 234b2 235b0 237b0 239b2 239b2 239b3 239b2 239b1 239b2 239b1 240b1 240s4 242b0 242b0 243b0 243b0 243b0 243b0 243b0 244b1 244s4 245b0 247b0 249s2 250b1 250b1 250b1 250b1 250b1 250b1 250b1 250b4 250s4 251b0 251s3 253s2 253s2 256b0 258b0 262s3 262b4 262b4 262b0 263b4 263b3 263s1 263s1 263b2 263s1 263b4 263b0 263s3 263b4 267b0 269b0 278s2 284b2 284b3 285b3 285b1 285b1 285b1 285s4 287s3 287s2 287s2 287s2 287s2 287s3 288s2 289s1 290s1 290s1 290b4 291b0 292s4 292b0 295s2 295s3 295b0 295b0 296b3 296s2 296b4 297s1 297s1 297b2 297s1 297s2 297b2 297b2 297b2 297s1 297s3 297s1 297b4 297b4 299s3 303s3 303s3 306s2 306s2 307s1 307s1 308b3 314b4 320b1 320b1 320b1 320b1 320s4 320s4 323s2 328b3 328s2 330s3 332s2 332s4 332s2 332s3 332s3 332b4 332b4 332b4 332b3 332b3 332s4 333s2 333s4 335b2 336b2 336b2 336b2 336b3 336b2 337s3 337b2 337b3 337b4 337s4 339b2 339b2 339b2 339b2 339b2 339b3 339b3 340s4 343b2 343b2 343b2 343s3 344b3 346s2 346s3 346s3 352s2 356b2 356b2 357b1 357b1 358b1 358b1 358b1 358b1 358b1 358b1 358s4";
  const STEP_OUT = ["i have to take this.", "back in five.", "i'm just getting a coffee.", "one second. carry on without me.", "i left something on the printer."];
  const INK = "#101d4e", WALL = "#2b6fe0", WALL2 = "#2767d3", RAIL = "#17408c", PAPER = "#fff7ec", SUN = "#ffd12e", SUN2 = "#e9b50f", RED = "#ff5a36";
  const room = $("room"), cv = $("stage"), g = cv.getContext("2d"), bubble = $("say"), who = bubble.querySelector("b"), words = bubble.querySelector("span");

  const rnd = (n) => Math.floor(Math.random() * n), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), fmt = (n) => n.toLocaleString("en-US");
  const no = (n) => (n < 1000 ? String(n).padStart(3, "0") : fmt(n)), clock = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
  const recent = [];
  function pick(a) { let x, i = 0; do x = a[rnd(a.length)]; while (recent.includes(x) && ++i < 12); recent.push(x); if (recent.length > 90) recent.shift(); return x; }
  const art = new Map();
  function sprite(n) {
    let c = art.get(n); if (c) return c;
    c = document.createElement("canvas"); c.width = c.height = 32; c.getContext("2d").putImageData(new ImageData(S.pixels(n), 32, 32), 0, 0);
    if (art.size > 1500) art.delete(art.keys().next().value); art.set(n, c); return c;
  }

  /* ---- the room ---- */
  let people = Array.from({ length: 367 }, (_, i) => i + 1), next = 368, visitors = [];
  let W = 600, H = 340, px = 1, K = 8, rows = [], tableTop = 280, tableH = 50, aisle = 240, hallway = 0;
  const seatOf = (n) => { for (const r of rows) for (const s of r) if (s.n === n) return s; return null; };
  const order = () => { const o = [0]; for (let i = 1; i <= K; i++) i % 2 ? o.unshift(i) : o.push(i); return o; }; // empty chair in the middle
  const tableX = (n) => (order().indexOf(n) + 0.5) * W / (K + 1);
  function size() {
    const below = getComputedStyle($("sign")).position === "relative" ? $("sign").offsetHeight : 0;
    const cw = room.clientWidth, ch = room.clientHeight - below, dpr = Math.min(3, root.devicePixelRatio || 1);
    const u = Math.max(1, Math.round(cw * dpr / (cw < 560 ? 290 : cw < 900 ? 430 : 620)));
    W = Math.ceil(cw * dpr / u); H = Math.ceil(ch * dpr / u); px = u / dpr;
    cv.width = W; cv.height = H; cv.style.width = W * px + "px"; cv.style.height = H * px + "px";
    K = W >= 520 ? 8 : W >= 380 ? 6 : 4; tableH = Math.round(H * 0.14); tableTop = H - tableH;
    seatEverybody(); if (line) place();
  }
  function seatEverybody() {
    const crowd = people.filter((n) => n > K), top = ($("slide").offsetTop + $("slide").offsetHeight + 6) / px, bottom = tableTop - 66, most = Math.max(1, Math.floor((bottom - top) / 11) + 1);
    let dx = W >= 520 ? 18 : 15; const wide = () => Math.floor((W - 44) / dx) + 1; while (dx > 14 && wide() * most < crowd.length + 24) dx--; const cols = wide();
    const R = clamp(Math.ceil((crowd.length + 20) / cols), 1, most), dy = R > 1 ? Math.min(20, (bottom - top) / (R - 1)) : 0, left = (W - (cols - 1) * dx - 32) / 2, mid = (cols - 1) / 2;
    rows = []; aisle = bottom + 27;
    for (let r = 0; r < R; r++) rows.push(Array.from({ length: cols }, (_, c) => ({ x: Math.round(left + c * dx + (r % 2 ? dx / 4 : -dx / 4)), y: Math.round(bottom - (R - 1 - r) * dy), c: Math.abs(c - mid), n: 0, t: 0 })));
    let i = 0; for (const r of rows) for (const s of [...r].sort((a, b) => a.c - b.c)) if (i < crowd.length) s.n = crowd[i++];
    hallway = Math.max(0, crowd.length - i); hall();
  }
  function hall() { $("hall").hidden = !hallway; $("hall").textContent = "+" + hallway + " in the hallway"; }
  function sit(n, t) {
    if (!people.includes(n)) people.push(n); if (n <= K || seatOf(n)) return;
    for (let r = rows.length - 1; r >= 0; r--) { const free = rows[r].filter((s) => !s.n).sort((a, b) => a.c - b.c)[0]; if (free) { free.n = n; free.t = t; return; } }
    const s = rows[rows.length - 1][rnd(rows[0].length)]; s.n = n; s.t = t; hallway++; hall(); // somebody loses their seat
  }
  function stand(n, t) {
    people = people.filter((x) => x !== n); const s = seatOf(n); if (!s) return;
    gone.push({ n, x: s.x, y: s.y, t }); s.n = 0;
    if (hallway > 0) { const seated = new Set(rows.flat().map((q) => q.n)), w = people.find((x) => x > K && !seated.has(x)); if (w) { s.n = w; s.t = t + 700; } hallway--; hall(); }
  }

  /* ---- the show ---- */
  let items = ["agree on the agenda"], item = 0, p = 0.7, closest = 0.7, over = 0, since = performance.now() - 0.7 * FULL, best = 0.7 * FULL;
  let line = null, busy = false, calm = 0, slump = 0, drain = null, me = 0, mine = null, guests = [], lates = [], gone = [], away = [], bus = null, live = false, lastMic = -1e9;
  const wait = { a: 0, x: 0, d: 0 }, q = [];
  const say = (n, text, o) => q.push(Object.assign({ n, text, at: "seat", gap: 350 + rnd(500) }, o));
  const colleague = () => 2 + rnd(K - 1);

  function cut(t) { // the door always wins
    q.filter((b) => b.must).forEach((b) => b.run(t)); q.length = 0;
    if (line && line.k < line.text.length) { line.text = line.text.slice(0, line.k).replace(/[\s.,;:!?']+$/, "") + "\u2014"; line.k = line.text.length; words.textContent = line.text; line.end = t + 650; }
  }
  function spell() { // the unsaid half is there but unseen, so the bubble doesn't grow as they talk
    const rest = document.createElement("i"); rest.style.visibility = "hidden"; rest.textContent = line.text.slice(line.k); words.textContent = line.text.slice(0, line.k); words.append(rest);
  }
  function talk(t) {
    if (line) {
      const k = still ? line.text.length : Math.min(line.text.length, Math.floor((t - line.t0) * 0.036));
      if (k > line.k) { line.k = k; spell(); if (k % 2) sound.blip(line.n); }
      if (line.at === "late") place();
      if (t >= line.end) { line = null; bubble.hidden = true; }
    }
    if (!line && q.length) {
      const b = q[0]; if (b.due === undefined) b.due = t + b.gap;
      if (t >= b.due) {
        q.shift(); if (b.run) b.run(t);
        if (b.text) {
          const text = typeof b.text === "function" ? b.text() : b.text;
          line = { n: b.n, at: b.at, text, k: 0, t0: t, end: t + (still ? 600 : text.length / 0.036) + (b.at === "late" ? 420 + text.length * 17 : 700 + text.length * 22) };
          who.textContent = b.n === 1 ? "no. 001, acting chair" : "no. " + no(b.n); spell(); bubble.hidden = false; place();
        }
      }
    }
  }
  function anchor() {
    if (line.at === "late") { const l = lates.find((x) => x.n === line.n) || lates[0]; if (l) return { x: clamp(l.x, 20, W - 20), y: H - l.s * 29 }; }
    if (line.n >= 1 && line.n <= K) return { x: tableX(line.n), y: tableTop - 54 };
    const s = seatOf(line.n); return s ? { x: s.x + 16, y: s.y - 8 } : { x: W - 24, y: aisle - 20 };
  }
  function place() {
    const a = anchor(), w = bubble.offsetWidth, h = bubble.offsetHeight, x = clamp(a.x * px - w / 2, 6, room.clientWidth - w - 6), y = Math.max(6, a.y * px - h - 12);
    bubble.style.transform = "translate(" + Math.round(x) + "px," + Math.round(y) + "px)"; bubble.style.setProperty("--tail", clamp(a.x * px - x, 22, w - 22) + "px");
  }
  const files = new Map();
  const know = (n) => S.file(n).then((f) => { files.set(n, f); if (files.size > 60) files.delete(files.keys().next().value); return f; });

  function arrive(t) {
    const at = Math.round(p * 100); let list, e = rnd(L.excuses.length), from = "door";
    if (mine) { list = [mine.n]; e = mine.e; from = "you"; mine = null; }
    else if (guests.length) { const x = guests.shift(); list = [x.n]; if (Number.isInteger(x.e)) e = x.e % L.excuses.length; from = x.back ? "back" : "far"; }
    else { list = Array.from({ length: Math.min(wait.a, 4) }, () => next++); wait.a = 0; }
    const a = list[0], many = list.length > 1, dup = from !== "back" && people.includes(a);
    busy = true; cut(t); sound.door(); best = Math.max(best, t - since); since = t; know(a).catch(() => {});
    lates = list.map((n, i) => ({ n, s: many ? 2 : 3, x: W + 60 + i * 50, to: many ? W * 0.5 + (i - (list.length - 1) / 2) * 54 : W * (0.42 + Math.random() * 0.2), duck: 0 }));
    say(a, many ? pick(L.groupLate) : "sorry i'm late. " + L.excuses[e], { at: "late", gap: still ? 200 : 700 });
    say(a, "what did i miss?", { at: "late", gap: 120 });
    const mood = dup ? L.already : at >= 80 ? L.resetClose : over >= 6 ? L.resetOften : over >= 2 ? L.resetAgain : L.reset;
    say(1, fill(pick(mood), { p: at, no: no(a), n: people.length }), { gap: 260, run: (now) => restart(now, at, list, from, dup) });
    if (!many && !dup && from !== "back" && (from === "you" || rnd(3) === 0)) say(1, () => { const f = files.get(a); return f ? fill(pick(L.hello), { no: f.no, known: f.known, seen: f.seen, note: f.note }) : "everyone, this is no. " + no(a) + "."; }, { gap: 200 });
    q.push({ gap: 60, run: (now) => { busy = false; calm = now + 5200; } });
  }
  function restart(t, at, list, from, dup) {
    closest = Math.max(closest, whole()); over++; drain = { from: p, t }; slump = t; item = 0; sound.fall();
    lates.forEach((l) => { l.duck = t; l.stay = !dup; });
    if (!dup && (from === "you" || from === "far")) { visitors.push(list[0]); while (visitors.length > 60) stand(visitors.shift(), t); }
    const n = people.length;
    log(list.length > 1 ? list.length + " people walked in together at " + at + "%. back to item one." : (from === "you" ? "you walked in at " : "no. " + no(list[0]) + (from === "back" ? " came back at " : from === "far" ? " walked in from another screen at " : " walked in at ")) + at + "%. back to item one.", at >= 80 || from === "you");
    if (from === "you") after(at, n, list[0]);
  }
  const whole = () => Math.min(0.99, (item + p) / items.length);

  function leave(t) {
    const seated = rows.flat().map((s) => s.n).filter((n) => n && n !== me && n !== 12 && !visitors.includes(n)); let list = [];
    if (live) list = seated.sort((a, b) => b - a).slice(0, Math.min(wait.x, 3)); else while (list.length < Math.min(wait.x, 3)) { const n = seated[rnd(seated.length)]; if (!list.includes(n)) list.push(n); }
    wait.x = 0; if (!list.length) return;
    say(list[0], list.length > 1 ? pick(L.groupStop) : pick(L.stop), { gap: 150 });
    q.push({ gap: 80, must: true, run: (now) => { list.forEach((n) => stand(n, now)); sound.out(); log(list.length > 1 ? list.length + " people had the same hard stop." : "no. " + no(list[0]) + " had a hard stop."); } });
    if (rnd(2)) say(rnd(2) ? 1 : colleague(), pick(L.stopReply), { gap: 250 });
  }
  function stepOut() { // someone already in here wanders off, so they can be late later
    const pool = rows.flat().map((s) => s.n).filter((n) => n && n !== me && n !== 12 && !visitors.includes(n)); if (!pool.length) return; const n = pool[rnd(pool.length)];
    say(n, pick(STEP_OUT), { gap: 200 }); q.push({ gap: 60, must: true, run: (now) => { stand(n, now); away.push({ n, t: now + 9000 + rnd(16000) }); } });
  }
  function mic(t) {
    wait.d = 0; lastMic = t; if (!people.includes(12)) return;
    say(12, pick(L.mic), { gap: 150 }); if (rnd(3)) say(rnd(2) ? 1 : colleague(), pick(L.micReply), { gap: 300 });
    log("no. 012 checked whether we could hear them. we could.");
  }
  function chat() {
    const b = band(p), x = pick(L[b]), cast = Array.from({ length: K - 1 }, (_, i) => i + 2).sort(() => Math.random() - 0.5);
    if (b === "end" || b === "start" && rnd(2)) cast.unshift(1); else if (rnd(3) === 0) cast.splice(1, 0, 1);
    [].concat(x).forEach((s, i) => say(cast[i % cast.length], fill(s, { n: people.length }), { gap: i ? 260 : 380 + rnd(700) }));
  }
  function finish() {
    busy = true; p = 1; closest = Math.max(closest, whole()); q.length = 0; say(1, pick(L.agreed), { gap: 500 });
    if (item + 1 < items.length) say(1, pick(L.next), { run: () => { item++; p = 0; } });
    else { say(colleague(), pick(L.quick), { gap: 700 }); say(1, pick(L.added), { run: () => { const left = L.items.filter((x) => !items.includes(x)); items.push(pick(left.length ? left : L.items)); item++; p = 0; log("item " + item + " agreed. then somebody had one quick thing.", true); } }); }
    q.push({ gap: 60, run: () => { busy = false; } });
  }
  function decide(t) {
    if (p < 0.88) {
      if (wait.x) return leave(t);
      if (wait.d && t - lastMic > 24000) return mic(t);
      if (live && !away.length && !guests.length && p > 0.3 && rnd(5) === 0) return stepOut();
    }
    chat();
  }

  /* ---- where the traffic comes from ---- */
  const reel = tape(TAPE); let spot = Math.max(0, reel.findIndex((e, i) => e.a === 1 && !e.x && i > 2)), reelT = reel.length ? reel[spot].t - 6500 : 0;
  function feed(t, dt) {
    if (!live && reel.length) {
      reelT += dt; while (spot < reel.length && reel[spot].t <= reelT) { const e = reel[spot++]; wait.a += e.a; wait.x += e.x; wait.d += e.d; }
      if (spot >= reel.length) { spot = 0; reelT = -9000; }
    }
    away = away.filter((a) => { if (a.t > t) return true; guests.push({ n: a.n, back: true }); return false; });
    if (!busy && (mine || (t > calm && (guests.length || wait.a)))) arrive(t);
  }
  async function headcount() {
    try { const r = await fetch("https://lite-api.jup.ag/tokens/v2/search?query=" + CA); if (!r.ok) return 0; const d = await r.json(), k = (Array.isArray(d) ? d : []).find((x) => x && x.id === CA), n = k && k.holderCount; return Number.isInteger(n) && n > 0 && n < 100000 ? n : 0; } catch (_) { return 0; }
  }
  async function golive() {
    let last = await headcount(); if (!last) return;
    live = true; wait.a = wait.x = wait.d = 0; people = Array.from({ length: Math.min(last, 1200) }, (_, i) => i + 1).concat(visitors); next = last + 1; seatEverybody();
    $("tape-note").hidden = true; $("live-note").hidden = false;
    setInterval(async () => { if (document.hidden) return; const n = await headcount(); if (!n) return; if (n > last) wait.a = Math.min(4, wait.a + n - last); else if (n < last) wait.x = Math.min(3, wait.x + last - n); last = n; }, 60000);
  }

  /* ---- drawing ---- */
  const F = { 0: [7, 5, 5, 5, 7], 1: [2, 6, 2, 2, 7], 2: [7, 1, 7, 4, 7], 3: [7, 1, 7, 1, 7], 4: [5, 5, 7, 1, 1], 5: [7, 4, 7, 1, 7], 6: [7, 4, 7, 5, 7], 7: [7, 1, 1, 1, 1], 8: [7, 5, 7, 5, 7], 9: [7, 5, 7, 1, 7], c: [7, 4, 4, 4, 7], e: [7, 4, 6, 4, 7], o: [7, 5, 5, 5, 7] };
  const box = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
  function type(s, x, y, z, c) { [...s].forEach((ch, i) => F[ch].forEach((b, r) => { for (let k = 0; k < 3; k++) if (b & (4 >> k)) box(c, x + (i * 4 + k) * z, y + r * z, z, z); })); }
  function card(s, x, y) { const w = s.length * 8 + 4; box(INK, x - w / 2 - 1, y - 1, w + 2, 17); box(PAPER, x - w / 2, y, w, 15); type(s, Math.round(x - w / 2) + 3, y + 3, 2, INK); }
  function draw(t) {
    g.imageSmoothingEnabled = false; box(WALL, 0, 0, W, H); for (let x = (W / 2) % 72; x < W; x += 72) box(WALL2, x, 0, 2, H);
    if (W >= 520) {
      const d = new Date(), x = Math.round(W * 0.88), y = 38, hand = (turn, len, w) => { for (let i = 0; i < len; i++) box(INK, x + Math.sin(turn * 6.2832) * i - w / 2, y - Math.cos(turn * 6.2832) * i - w / 2, w, w); };
      for (let j = -24; j <= 24; j++) { const h = Math.floor(Math.sqrt(24.5 * 24.5 - j * j)), k = Math.abs(j) > 21 ? -1 : Math.floor(Math.sqrt(21.5 * 21.5 - j * j)); box(INK, x - h, y + j, h * 2 + 1, 1); if (k >= 0) box(PAPER, x - k, y + j, k * 2 + 1, 1); }
      [[0, -18], [18, 0], [0, 18], [-18, 0]].forEach(([a, b]) => box(INK, x + a - 1, y + b - 1, 2, 2)); hand((d.getHours() % 12 + d.getMinutes() / 60) / 12, 11, 3); hand(d.getMinutes() / 60, 17, 2);
    }
    const sag = slump && t - slump < 1500 ? Math.round(Math.sin((t - slump) / 1500 * Math.PI) * 5) : 0, beat = Math.floor(t / 700), up = line && line.at === "seat" && line.n > K ? line.n : 0; let star = null;
    rows.forEach((r, i) => {
      r.forEach((s) => {
        if (!s.n) { box(RAIL, s.x + 9, s.y + 18, 14, 14); box(WALL2, s.x + 11, s.y + 20, 10, 2); return; }
        if (s.t > t) return; if (s.n === up) { star = s; return; }
        const age = t - s.t, drop = s.t && age < 260 && !still ? Math.round((1 - age / 260) * -9) : 0;
        g.drawImage(sprite(s.n), s.x, s.y + drop + sag + (!still && (beat + s.n * 13) % 29 === 0 ? -1 : 0));
      });
      if (i < rows.length - 1) { g.globalAlpha = 0.6 / rows.length; box(WALL, 0, rows[0][0].y, W, aisle - rows[0][0].y); g.globalAlpha = 1; }
    });
    if (star) { const y = star.y - 9 + (still ? 0 : Math.floor(t / 130) % 2); g.drawImage(sprite(star.n), star.x, y); }
    box(RAIL, 0, aisle, W, H - aisle);
    gone = gone.filter((o) => { const k = (t - o.t) / 1100; if (k >= 1) return false; g.drawImage(sprite(o.n), Math.round(o.x + (W + 10 - o.x) * k * k), Math.round(o.y - Math.sin(Math.min(1, k * 2) * Math.PI / 2) * 12 - (still ? 0 : Math.abs(Math.sin(k * 16)) * 3))); return true; });
    const cx = tableX(0), top = tableTop - 47; g.fillStyle = PAPER; // nobody has ever sat here
    for (let i = 0; i < 40; i += 7) { g.fillRect(Math.round(cx - 20 + i), top, 4, 2); } for (let j = 0; j < 50; j += 7) { g.fillRect(Math.round(cx - 20), top + j, 2, 4); g.fillRect(Math.round(cx + 19), top + j, 2, 4); }
    for (let n = 1; n <= K; n++) { const hop = line && line.at === "seat" && line.n === n && line.k < line.text.length && !still ? -(Math.floor(t / 110) % 2) * 2 : (beat + n * 5) % 11 === 0 && !still ? -1 : 0; g.drawImage(sprite(n), Math.round(tableX(n) - 32), tableTop - 58 + hop + sag, 64, 64); }
    const lip = Math.round(tableH * 0.5); box(SUN, 0, tableTop, W, lip); box("#fff0a8", 0, tableTop, W, 2); box(SUN2, 0, tableTop + lip, W, tableH); box("#b98a06", 0, tableTop + lip, W, 2);
    order().forEach((n, i) => { const x = (i + 0.5) * W / (K + 1); card(n ? no(n) : "ceo", x, tableTop + 6); if (n % 3 === 1) { box(n === 1 ? RED : "#fff", x + 21, tableTop + 5, 9, 9); box(INK, x + 22, tableTop + 6, 7, 2); } });
    lates = lates.filter((l) => {
      const d = l.duck ? (t - l.duck) / 420 : 0; if (d >= 1) { if (l.stay) sit(l.n, t); return false; }
      const goal = l.to; if (!l.duck) l.x += still ? goal - l.x : (goal - l.x) * 0.13; const moving = Math.abs(goal - l.x) > 3, z = 32 * l.s, y = H - z + (moving && !still ? Math.abs(Math.sin(t / 90)) * -5 : 0) + d * d * z;
      g.drawImage(sprite(l.n), Math.round(l.x - z / 2), Math.round(y), z, z); const c = l.x + z * 0.31, cy = y + z * 0.62, s = l.s / 3; box("#fff", c, cy, 13 * s, 19 * s); box("#9a6232", c, cy + 6 * s, 13 * s, 7 * s); box(INK, c - 1, cy - 2 * s, 15 * s, 3 * s); return true;
    });
  }
  const put = (id, s) => { const e = $(id); if (e.textContent !== s) e.textContent = s; };
  function paint(t) {
    if (drain) { const k = (t - drain.t) / 650; if (k >= 1) { p = 0; drain = null; } else p = drain.from * (1 - k); }
    closest = drain ? closest : Math.max(closest, whole());
    put("item", "item " + (item + 1) + " of " + items.length); put("topic", items[item]); put("pct", Math.min(100, Math.round(p * 100)) + "% agreed"); $("fill").style.width = p * 100 + "%";
    put("run", clock(t - since)); put("best", clock(Math.max(best, t - since))); put("t-over", fmt(over)); put("t-close", Math.round(closest * 100) + "%"); put("t-room", fmt(people.length));
    put("t-hours", fmt(Math.max(0, Math.round(people.length * (Date.now() - START) / 3.6e6))));
  }
  function log(s, big, when) {
    const li = document.createElement("li"), tm = document.createElement("time"), sp = document.createElement("span"); tm.textContent = when || new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }).toLowerCase(); sp.textContent = s; if (big) sp.className = "big";
    li.append(tm, sp); $("log").prepend(li); while ($("log").children.length > 9) $("log").lastChild.remove();
  }
  let last = performance.now(), drawn = 0;
  function step(t) {
    const dt = clamp(t - last, 0, 80); last = t; feed(t, dt); talk(t);
    if (!busy) { p = Math.min(1, p + dt / FULL); if (p >= 1) finish(); else if (!line && !q.length) decide(t); }
    if (t - drawn > 28) { drawn = t; draw(t); paint(t); } requestAnimationFrame(step);
  }

  /* ---- you ---- */
  let excuse = rnd(L.excuses.length);
  const showExcuse = () => { $("excuse").textContent = L.excuses[excuse]; };
  function showMe() { const n = parse($("no").value), c = $("me").getContext("2d"); c.clearRect(0, 0, 32, 32); if (S.ok(n)) c.drawImage(sprite(n), 0, 0); }
  $("no").value = fmt(400 + rnd(9600)); $("no").addEventListener("input", showMe); showMe(); showExcuse();
  $("another").addEventListener("click", () => { let e; do e = rnd(L.excuses.length); while (e === excuse && L.excuses.length > 1); excuse = e; showExcuse(); });
  $("late").addEventListener("submit", (ev) => {
    ev.preventDefault();
    if (me) { const n = me, t = performance.now(); me = 0; $("walk").textContent = "walk in late"; say(n, pick(L.stop), { gap: 60 }); q.push({ gap: 60, must: true, run: (now) => { stand(n, now || t); visitors = visitors.filter((x) => x !== n); sound.out(); log("you had a hard stop."); } }); return; }
    const n = parse($("no").value); if (!S.ok(n)) { put("nonote", n > S.MAX ? "we stop at one billion. it seemed like enough." : "a number from 1 to 1,000,000,000."); return; }
    put("nonote", "any number up to a billion. everyone's on file."); mine = { n, e: excuse }; $("walk").disabled = true; put("walk", "you're at the door"); if (bus) bus.late(n, excuse);
    const y = room.getBoundingClientRect(); if (y.top < -80 || y.top > innerHeight * 0.5) room.scrollIntoView({ block: "start", behavior: still ? "auto" : "smooth" });
  });
  function after(at, n, mineNo) {
    me = mineNo; $("walk").disabled = false; put("walk", "i have a hard stop");
    const text = "i walked in late to a meeting at " + at + "%. " + fmt(n) + " colleagues had to start over. my excuse: " + L.excuses[excuse], box2 = $("after"), s = document.createElement("p"), b = document.createElement("button"); box2.textContent = "";
    s.textContent = "you stopped it at " + at + "%. " + fmt(n) + " colleagues had to start over."; b.type = "button"; b.textContent = "copy it"; b.addEventListener("click", () => { Promise.resolve().then(() => navigator.clipboard.writeText(text + (LIVE ? " " + location.origin + "/meeting/" : ""))).then(() => { b.textContent = "copied"; }, () => { b.textContent = "couldn't copy"; }); });
    box2.append(s, b);
    if (LIVE) { const a = document.createElement("a"); a.textContent = "post it"; a.target = "_blank"; a.rel = "noopener"; a.href = "https://x.com/intent/post?" + new URLSearchParams({ text, url: location.origin + "/meeting/" }); box2.append(a); }
  }
  cv.addEventListener("click", (e) => {
    const b = cv.getBoundingClientRect(), x = (e.clientX - b.left) / px, y = (e.clientY - b.top) / px; let n = 0;
    for (const l of lates) if (Math.abs(x - l.x) < l.s * 12 && y > H - l.s * 28) n = l.n;
    if (!n && y > tableTop - 52) for (let i = 1; i <= K; i++) if (Math.abs(x - tableX(i)) < 24) n = i;
    if (!n && y < aisle) for (const r of rows) for (const s of r) if (s.n && x > s.x + 7 && x < s.x + 25 && y > s.y + 4 && y < s.y + 32) n = s.n;
    if (!n) { $("file").hidden = true; return; }
    know(n).then((f) => { $("file").textContent = "no. " + f.no + ", " + f.desk + "\nknown for " + f.known + "\nlast seen " + f.seen + "\n" + f.note; $("file").hidden = false; clearTimeout(know.t); know.t = setTimeout(() => { $("file").hidden = true; }, 7000); }).catch(() => {});
  });
  $("file").addEventListener("click", () => { $("file").hidden = true; });

  /* ---- sound, off until asked ---- */
  let ac = null, loud = false;
  function tone(f, d, v, shape, to, at) { if (!loud || !ac) return; const o = ac.createOscillator(), a = ac.createGain(), t = ac.currentTime + (at || 0); o.type = shape || "triangle"; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); a.gain.setValueAtTime(v, t); a.gain.exponentialRampToValueAtTime(0.0006, t + d); o.connect(a).connect(ac.destination); o.start(t); o.stop(t + d + 0.02); }
  const sound = { blip: (n) => tone(150 + (n * 47) % 260, 0.06, 0.05, "square"), door: () => { tone(420, 0.16, 0.16, "triangle", 300); tone(110, 0.12, 0.22, "sine", 60, 0.22); }, fall: () => tone(520, 0.65, 0.13, "sawtooth", 90), out: () => tone(240, 0.18, 0.1, "triangle", 380) };
  $("sound").addEventListener("click", () => { loud = !loud; try { ac = ac || new (root.AudioContext || root.webkitAudioContext)(); if (loud) ac.resume(); } catch (_) { loud = false; } $("sound").textContent = loud ? "turn it off" : "turn the sound on"; $("sound").setAttribute("aria-pressed", String(loud)); if (loud) sound.door(); });

  /* ---- doors open ---- */
  const age = Math.floor((Date.now() - START) / 60000), ago = age < 1 ? "" : age < 90 ? age + " minutes" : age < 2880 ? Math.round(age / 60) + " hours" : Math.round(age / 1440) + " days";
  log("called to order. one item. this should be quick.", false, "5:10 pm");
  if (ago) $("since").textContent = "called to order " + ago + " ago. still on item one.";
  addEventListener("resize", size); if (root.ResizeObserver) { const ro = new ResizeObserver(() => { const w = room.clientWidth; if (Math.abs(w - W * px) > px * 2) size(); }); ro.observe(room); }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(size);
  size(); requestAnimationFrame(step); if (LIVE) golive();
  if (root.MeetingBus) Promise.resolve(root.MeetingBus.connect({
    late: (m) => { if (m && S.ok(m.n) && guests.length < 12) guests.push({ n: m.n, e: m.e }); },
    here: (c) => { if (c > 1) $("since").textContent = c + " screens in the room right now."; }
  })).then((b) => { bus = b; if (b) $("scope").textContent = " for everybody who has it open"; }).catch(() => {});
})(typeof window === "undefined" ? globalThis : window);
