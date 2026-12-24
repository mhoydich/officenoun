(() => {
  const { what, who, how } = window.SIDE, $ = (id) => document.getElementById(id), ALL = what.length * who.length * how.length;
  const words = (n) => [what[n >> 10], who[(n >> 5) & 31], how[n & 31]], num = (n) => (n + 1).toLocaleString("en-US");
  const still = matchMedia("(prefers-reduced-motion: reduce)"), reels = [...document.querySelectorAll(".reel")], cab = $("cab");
  const PLATE = { 0: "made by next door", 5: "five. that was quick.", 10: "ten. one more, then bed.", 25: "twenty-five. how’s your thumb?", 50: "fifty. somebody’s brought you a coffee.", 100: "a hundred. only 32,668 to go.", 250: "you could’ve made one by now.", 500: "five hundred. we’ve put your name on the stool.", 1000: "a thousand. you work here now." };
  let liked = [], count = 0, cur, roll, sound = null;
  try { const k = JSON.parse(localStorage.getItem("side-projects") || "{}"); if (Array.isArray(k.liked)) liked = k.liked.filter((n) => Number.isInteger(n) && n >= 0 && n < ALL).slice(0, 60); if (Number.isInteger(k.count) && k.count >= liked.length) count = k.count; else count = liked.length; } catch {}
  const keep = () => { try { localStorage.setItem("side-projects", JSON.stringify({ liked: liked.slice(0, 60), count })); } catch {} };
  const any = () => Math.floor(Math.random() * ALL), asked = () => { const n = Number(location.hash.slice(1)); return Number.isInteger(n) && n > 0 && n <= ALL ? n - 1 : null; };
  const line = (t) => { const p = document.createElement("p"); p.textContent = t; return p; };
  function show(n, spin) {
    const w = words(n); $("no").textContent = "no. " + num(n); $("say").textContent = w.join(" ");
    reels.forEach((r, i) => {
      r.style.transition = "none"; r.style.transform = "none";
      if (!spin || still.matches) return r.replaceChildren(line(w[i]));
      const list = [what, who, how][i], from = r.firstElementChild?.textContent || w[i], mid = Array.from({ length: 2 + i * 2 }, () => list[Math.floor(Math.random() * 32)]);
      r.replaceChildren(...[from, ...mid, w[i]].map(line)); r.getBoundingClientRect();
      r.style.transition = `transform ${380 + i * 170}ms cubic-bezier(.2,.75,.25,1)`; r.style.transform = `translateY(-${(mid.length + 1) * 100 / (mid.length + 2)}%)`;
    });
    cab.classList.remove("liked");
  }
  function list() {
    $("count").textContent = count ? (count === 1 ? "One so far." : count.toLocaleString("en-US") + " so far.") + (liked.length > 12 ? " These are the last twelve." : "") : "None yet.";
    $("list").replaceChildren(...liked.slice(0, 12).map((n) => { const li = document.createElement("li"), a = document.createElement("a"), b = document.createElement("span"); a.href = "#" + (n + 1); a.textContent = words(n).join(" "); b.textContent = "no. " + num(n); li.append(a, b); return li; }));
    const at = Object.keys(PLATE).map(Number).filter((k) => k <= count).pop(); $("plate").textContent = PLATE[at];
  }
  function bell() {
    if (!sound) return; const t = sound.currentTime, g = sound.createGain(); g.connect(sound.destination); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.16, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + .7);
    const f = [523.25, 587.33, 659.25, 783.99, 880, 1046.5][count % 6]; for (const [m, v] of [[1, 1], [2.76, .3]]) { const o = sound.createOscillator(), q = sound.createGain(); o.frequency.value = f * m; q.gain.value = v; o.connect(q).connect(g); o.start(t); o.stop(t + .72); }
  }
  function heart() {
    if (still.matches || document.querySelectorAll(".up").length > 14) return; const s = $("mark").firstElementChild.cloneNode(true); s.setAttribute("class", "up"); s.style.setProperty("--x", (Math.random() * 120 - 60).toFixed(0) + "px"); s.style.setProperty("--t", (Math.random() * 40 - 20).toFixed(0) + "deg"); $("shelf").append(s); setTimeout(() => s.remove(), 1500);
  }
  $("like").addEventListener("click", () => {
    liked = [cur, ...liked.filter((n) => n !== cur)].slice(0, 60); count++; keep(); list(); bell(); heart();
    cab.classList.add("liked"); $("noun").classList.remove("hop"); void $("noun").offsetWidth; $("noun").classList.add("hop");
    let n; do n = any(); while (n === cur || liked.includes(n)); cur = n; clearTimeout(roll); roll = setTimeout(() => show(cur, true), still.matches ? 0 : 330);
    if (location.hash) history.replaceState(null, "", location.pathname);
  });
  $("sound").addEventListener("click", () => { if (sound) { sound.close(); sound = null; } else { sound = new (window.AudioContext || window.webkitAudioContext)(); bell(); } $("sound").textContent = sound ? "Sound’s on" : "Sound’s off"; $("sound").setAttribute("aria-pressed", String(!!sound)); });
  addEventListener("hashchange", () => { const n = asked(); if (n !== null) { cur = n; clearTimeout(roll); show(cur, true); cab.scrollIntoView({ block: "center", behavior: still.matches ? "auto" : "smooth" }); } });
  cur = asked() ?? any(); show(cur, false); list();
  const v = $("row"); if (v && !still.matches && "IntersectionObserver" in window) new IntersectionObserver((e) => { for (const x of e) x.isIntersecting ? v.play().catch(() => {}) : v.pause(); }, { rootMargin: "120px" }).observe(v); else if (v) v.controls = true;
})();
