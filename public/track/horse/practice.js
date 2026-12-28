// One private practice at a time. The race clock, the guest card and the form book are read-only here.
(() => {
  const R = window.RACE;
  const throttle = 5.8, gateWindow = 1000, stretch = 43, close = 49;
  const number = () => Array.from(crypto.getRandomValues(new Uint8Array(32)), b => b.toString(16).padStart(2,"0")).join("");
  function practice(id, seed = number()) {
    const draw = R.sfc32(...[0,8,16,24].map(i => parseInt(seed.slice(i,i+8),16)));
    const sim = R.run(1 + Math.floor(draw()*1e8),seed);
    // Guests can try the field they’ll meet on Sunday. Fresh stalls and a fresh draw every time.
    const card = Object.values(window.GUEST_RACES).reverse().find(r => r.runs.includes(id));
    const pool = window.HORSES.flatMap((horse,i) => i === id || horse.mine ? [] : [i]);
    const runs = R.shuffle(card?.runs ?? [id,...R.shuffle(pool,draw).slice(0,7)],draw);
    const you = runs.indexOf(id);
    let start = 0, kick = 0;
    function leave(ms) {
      if (!start && ms >= 0 && ms <= gateWindow) start = .46 - .00036*ms;
    }
    function sprint(t) {
      if (!kick && t >= stretch && t < close) kick = .42;
    }
    const times = () => sim.T.map((s,i) => i===you ? s-start-kick : s);
    function positions(t) {
      const gain = start*R.ease((t-6)/5) + kick*R.ease((t-close)/7);
      return runs.map((_,i) => sim.pos(i, i===you ? t+gain : t));
    }
    // Sort finishers by their crossing time even as they slow down on the other side of the post.
    function order(t = Infinity) {
      const finish = times(), at = Number.isFinite(t) ? positions(t) : [];
      return runs.map((_,i)=>i).sort((a,b) =>
        (Math.min(finish[a],finish[b]) <= t ? finish[a]-finish[b] : at[b]-at[a]) || a-b);
    }
    function clock(ms) {
      const slow = Math.min(...times())-3;
      const t = ms*throttle/1000;
      return t < slow ? t : slow+(t-slow)*.42;
    }
    return { runs, you, leave, sprint, times, positions, order, clock };
  }

  // Read at the time of each action, so that wandering through other tabs doesn’t erase a visit.
  function record(key, change) {
    const values = { feeds:0, brushes:0, pats:0, races:0, wins:0, best:null };
    let saved = true;
    try {
      const stored = JSON.parse(localStorage.getItem(key));
      for (const k of Object.keys(values)) {
        const n = stored?.[k];
        if (Number.isSafeInteger(n) && n >= 0) values[k] = n;
      }
    } catch { saved = false; }
    if (change) {
      change(values);
      try { localStorage.setItem(key,JSON.stringify(values)); saved = true; } catch { saved = false; }
    }
    return { values, saved };
  }
  window.PRACTICE = { practice, record, gateWindow, stretch, close };
})();
