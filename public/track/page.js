// the page: what time it is, what the number was, and the words under the picture.
(() => {
  const R = window.RACE, C = window.CALLS, T = window.TRACK, HORSES = window.HORSES, $ = (id) => document.getElementById(id), view = $("track"), g = view.getContext("2d");
  const big = (t) => t.charAt(0).toUpperCase() + t.slice(1), put = (e, t) => { if (e.textContent !== t) e.textContent = t; }, wait = (ms) => new Promise((f) => setTimeout(f, ms));

  // ---- the time. if this machine's clock is wrong we go by the one on our own server, so everybody's at the same race
  let skew = 0; const now = () => Date.now() + skew;
  async function clock() {
    try { const a = Date.now(), r = await fetch(`${location.pathname}?clock=${a}`, { method: "HEAD", cache: "no-store" }), b = Date.now(), d = Date.parse(r.headers.get("date")); if (!Number.isFinite(d) || b - a > 4000) return; const off = d + (Number(r.headers.get("age")) || 0) * 1000 + 500 - (a + b) / 2; if (Math.abs(off) > 1500) skew = off; } catch {}
  }

  // ---- the number. four doors to the same place, and if none of them open that race hasn't got one
  const DOORS = ["https://api.drand.sh", "https://api2.drand.sh", "https://api3.drand.sh", "https://drand.cloudflare.com"], numbers = {}, asking = new Set(), link = (n, door = DOORS[0]) => `${door}/${R.CHAIN}/public/${R.round(n)}`;
  async function ask(n) {
    for (const door of DOORS) {
      const stop = new AbortController(), late = setTimeout(() => stop.abort(), 3000);
      try { const a = await fetch(link(n, door), { signal: stop.signal, cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer" }); if (a.ok) { const j = await a.json(); if (Number(j.round) === R.round(n) && R.isNumber(j.randomness)) return j.randomness; } } catch {} finally { clearTimeout(late); }
    } return null;
  }
  const again = {}, tries = {};      // if nobody answers it asks less and less often
  async function want(n, live) {
    if (n < 1 || numbers[n] || asking.has(n) || Date.now() < (again[n] || 0)) return; asking.add(n); const hex = await ask(n); asking.delete(n);
    if (hex) numbers[n] = { hex, seen: live ? now() : 0 }; else { tries[n] = (tries[n] || 0) + 1; again[n] = Date.now() + Math.min(live ? 15e3 : 6e4, (live ? 350 : 6e3) * 1.7 ** tries[n]); }
    for (const o of [numbers, again, tries]) for (const k of Object.keys(o)) if (k < n - 12) delete o[k];
  }

  // ---- drawing it ----------------------------------------------------------------------------------------------------
  const calm = matchMedia("(prefers-reduced-motion: reduce)"); let still = calm.matches, seen = true, busy = 0, skip = false, lastStill = "";
  const size = () => { const k = Math.min(2, Math.max(1, Math.ceil(view.clientWidth * (window.devicePixelRatio || 1) / T.W - .2))); if (view.width !== T.W * k) { view.width = T.W * k; view.height = T.H * k; lastStill = ""; } g.setTransform(k, 0, 0, k, 0, 0); };
  function paint() {
    if (!seen) return; const ms = now(); let s = T.at(ms, numbers);
    if (still) {      // a picture for every line that's said. only the clock in the corner ticks
      const line = s.call.kind === "before" ? 0 : s.call.t + 1.300, key = `${s.n}|${s.call.text}|${s.known}|${Math.ceil(s.next)}|${view.width}`; if (key === lastStill) return; lastStill = key; s = { ...T.at(Math.min(ms, R.start(s.n) + line * 1000), numbers), next: s.next, from: null };
    }
    size(); T.draw(g, s);
  }
  function frame() {
    requestAnimationFrame(frame); if (still) return; if (busy > 13 && (skip = !skip)) return;      // a slow phone gets every other one
    const a = performance.now(); paint(); busy += (performance.now() - a - busy) * .05;
  }

  // ---- the words -----------------------------------------------------------------------------------------------------
  let listed = "", said = "", start = 0;
  const tell = (key, t) => { if (said !== key) { said = key; $("say").textContent = t; } };
  // Keep the invitation with the finish, out of the running commentary.
  let lastVisit = "";
  function visit(s, over) {
    const key = Math.floor(s.ms / 60000) + "|" + over;
    if (key === lastVisit) return;
    lastVisit = key;
    const cards = window.TICKETS;
    if (!cards) return;
    let last;
    for (const race of cards.races) if (race.n < s.n || (race.n === s.n && over)) last = race;
    cards.after($("morning"), last, s.ms);
    const notice = $("guest-date");
    if (!notice) return;
    const field = cards.races.find((race) => race.n === Number(notice.dataset.race));
    notice.hidden = !field || s.ms >= field.start;
    $("guest-stalls").hidden = !cards.races.some((race) => race.free && s.ms < race.cutoff);
  }
  function wordsUnder() {
    const s = T.at(now(), numbers), over = s.t >= s.then.photo, r = over && s.known ? s.result : null, name = `Race ${s.n.toLocaleString("en-US")}`; put($("call"), s.call.text);
    visit(s, over);
    put($("race"), name); put($("when"), s.u < 0 ? `They go in ${T.left(s.next)}.` : over ? `The next one goes in ${T.left(s.next)}.` : "They’re running."); $("who").hidden = false;
    const key = s.n + "|" + (r ? 1 : 0); if (listed !== key) { listed = key; $("runners").replaceChildren(...s.runs.map((id, i) => { const li = document.createElement("li"), b = document.createElement("b"), t = document.createElement("a"), p = document.createElement("i"), h = HORSES[id]; b.textContent = i + 1; b.style.background = h.body; b.style.color = [0, 1, 7, 13, 17, 18].includes(id) ? "#ffeecb" : "#13204d"; if (id === 7) b.style.boxShadow = "0 0 0 2px #9aa6d6"; t.href = "horse/" + (id + 1) + "/"; t.textContent = h.name; if (r) { const k = r.order.indexOf(id); p.textContent = C.PLACE[k]; if (!k) li.className = "one"; } li.append(b, t, p); return li; })); }
    // this race's number, once there is one
    const ago = s.ms - R.roundTime(s.round), box = $("digits"), which = s.n + "|" + s.known + "|" + (ago > 0); $("number").hidden = false; if (box.dataset.which !== which) {
      box.dataset.which = which; put($("whose"), `${name}’s number`); box.className = s.known ? "" : "wait"; if (s.known) box.replaceChildren(...[...s.hex].map((d) => { const e = document.createElement("span"); e.textContent = d; return e; })); else box.textContent = ago > 0 ? "We haven’t got it yet." : "It isn’t out yet.";
      if (ago > 0) { const a = document.createElement("a"); a.href = link(s.n); a.textContent = `Look it up. It’s number ${s.round.toLocaleString("en-US")}.`; $("look").replaceChildren(a); } else $("look").textContent = `It’ll be number ${s.round.toLocaleString("en-US")}.`;
    }
    // out loud: the start, who's in front halfway, and how it went. nothing that happened before you got here
    const here = (t) => R.start(s.n) + t * 1000 > start - 500, half = s.call.kind === "half" && here(R.AT.off + s.first / 2);
    if (s.u >= 0 && s.u < 6 && here(R.AT.off)) tell(s.n + "off", `${name}. They’re off.`); else if (half && s.known) tell(s.n + "half", `Halfway. ${big(HORSES[s.runs[s.order[0]]].name)} leads.`); else if (r && here(s.then.photo)) tell(s.n + "end", `${name}. ${big(HORSES[r.order[0]].name)} was first, then ${HORSES[r.order[1]].name}, then ${HORSES[r.order[2]].name}.`); else if (over && !s.known && s.t > s.then.photo + 3 && here(s.then.photo)) tell(s.n + "none", `${name}. We couldn’t get the number, so nobody won that one.`);
  }
  function tick() {
    const ms = now(), n = R.raceNumber(ms); if (n >= 1 && ms > R.roundTime(R.round(n)) + 150) want(n, true); for (let k = 1; k <= 4; k++) if (!numbers[n - k] && ms - R.start(n) < 24e4) want(n - k, false);
    wordsUnder(); if (still || document.hidden) { if (!document.hidden) paint(); }
  }

  // ---- the noise. off until somebody asks for it -----------------------------------------------------------------------
  let A = null;
  function noise() {
    const c = new (window.AudioContext || window.webkitAudioContext)(), out = c.createGain(), buf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = buf.getChannelData(0), r = R.sfc32(4, 3, 2, 1); let b = 0; for (let i = 0; i < d.length; i++) { b = b * .86 + (r() * 2 - 1) * .32; d[i] = b; }
    if (c.state === "suspended") c.resume(); out.gain.value = .8; out.connect(c.destination); const src = c.createBufferSource(), band = c.createBiquadFilter(), low = c.createBiquadFilter(), crowd = c.createGain(); src.buffer = buf; src.loop = true; band.type = "bandpass"; band.frequency.value = 430; band.Q.value = .7; low.type = "lowpass"; low.frequency.value = 900; crowd.gain.value = 0; src.connect(band).connect(low).connect(crowd).connect(out); src.start();
    A = { c, out, buf, crowd, next: 0, beat: 0, rung: 0 }; A.timer = setInterval(play, 70); play();
  }
  function thud(t, v, low) {
    const { c, out, buf } = A, s = c.createBufferSource(), f = c.createBiquadFilter(), e = c.createGain(), o = c.createOscillator(), q = c.createGain(); s.buffer = buf; f.type = "lowpass"; f.frequency.value = 340 + low * 3; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(v, t + .004); e.gain.exponentialRampToValueAtTime(.0005, t + .085); s.connect(f).connect(e).connect(out); s.start(t, (t * 7.3) % 1.7, .1);
    o.frequency.setValueAtTime(low, t); o.frequency.exponentialRampToValueAtTime(low * .55, t + .07); q.gain.setValueAtTime(v * .55, t); q.gain.exponentialRampToValueAtTime(.0005, t + .09); o.connect(q).connect(out); o.start(t); o.stop(t + .1);
  }
  function bell(t) { for (let k = 0; k < 16; k++) for (const [m, v] of [[1, .05], [2.41, .026], [3.89, .012]]) { const o = A.c.createOscillator(), e = A.c.createGain(), at = t + k * .058; o.frequency.value = 1180 * m; e.gain.setValueAtTime(0, at); e.gain.linearRampToValueAtTime(v, at + .002); e.gain.exponentialRampToValueAtTime(.0004, at + (k === 15 ? .9 : .12)); o.connect(e).connect(A.out); o.start(at); o.stop(at + 1); } }
  function play() {
    if (!A || A.c.state !== "running") return; const s = T.at(now(), numbers), t = A.c.currentTime, home = R.ease(((s.lead || 0) - 318) / 70), up = s.u > 0 && s.t < s.then.photo;
    A.crowd.gain.setTargetAtTime(["parade", "ground", "wide"].includes(s.scene) ? .05 + s.fuss * .2 * (s.scene === "wide" ? .4 : 1) : .035, t, .5); if (s.u >= -.1 && s.u < .5 && A.rung !== s.n) { A.rung = s.n; bell(t + .02); }
    // three beats and a gap, the way a horse does it. three horses' worth, none of them in time
    if (!up) { A.next = 0; return; } if (A.next < t) A.next = t + .03; const loud = (s.scene === "wide" ? .1 : .26 + home * .5) * R.ease(s.u / 2), stride = .44;
    while (A.next < t + .2) { const k = A.beat % 3, w = Math.floor(A.beat / 3) % 3; for (const [q, v, f] of [[0, 1, 74], [.031 + w * .006, .55, 92], [.066 - w * .009, .4, 64]]) thud(A.next + q, loud * v * (k === 2 ? 1 : .7), f); A.next += stride * [.27, .27, .46][k]; A.beat++; }
  }
  $("sound").addEventListener("click", () => { if (A) { clearInterval(A.timer); A.c.close(); A = null; } else noise(); put($("sound"), A ? "Sound’s on" : "Sound’s off"); $("sound").setAttribute("aria-pressed", String(!!A)); });
  document.addEventListener("visibilitychange", () => { if (A) document.hidden ? A.c.suspend() : A.c.resume(); });
  const hold = (on) => { still = on; lastStill = ""; $("still").setAttribute("aria-pressed", String(on)); }; $("still").addEventListener("click", () => { hold(!still); paint(); }); calm.addEventListener("change", () => hold(calm.matches)); hold(still);

  // ---- the twelve, standing still for once ---------------------------------------------------------------------------
  const pose = () => document.querySelectorAll("[data-horse]").forEach((e) => { const id = Number(e.dataset.horse), c = e.getContext("2d"), h = HORSES[id], t = e.nextElementSibling; c.clearRect(0, 0, 64, 60); c.fillStyle = "rgba(8,20,30,.24)"; c.fillRect(13, 55, 40, 3); c.fillRect(10, 56, 46, 1); T.horse(c, id, "stand", 0, 57, 57, 1); t.style.background = h.body; t.style.color = [0, 1, 7, 13, 17, 18].includes(id) ? "#ffeecb" : "#13204d"; });

  (async () => {
    await Promise.all([Promise.race([T.ready.catch(() => {}), wait(4000)]), Promise.race([clock(), wait(1500)])]); pose(); start = now();
    // if they're already running, have the number in hand before the first picture
    const n = R.raceNumber(now()); if (n >= 1 && now() > R.roundTime(R.round(n)) + 200) { await Promise.race([ask(n).then((hex) => { if (hex) numbers[n] = { hex, seen: 0 }; }), wait(1600)]); }
    if ("IntersectionObserver" in window) new IntersectionObserver((e) => { seen = e[e.length - 1].isIntersecting; }, { rootMargin: "80px" }).observe(view);
    paint(); tick(); setInterval(tick, 250); frame();
  })();
})();
