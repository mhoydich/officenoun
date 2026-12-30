// bring a horse. you make it here, and it runs on the real track. cc0, like everything else in here.
(() => {
  const T = window.TRACK, H = window.HORSES, cards = window.TICKETS, $ = (id) => document.getElementById(id), view = $("view"), g = view.getContext("2d");
  const LOOM = "https://pointcast.xyz/api/loom", ROOM = "#horses", HERE = "https://officenoun.xyz/track/bring/";
  const choices = window.CHOICES, { COATS, RIDERS, LONG, tidy, wrong } = choices;
  const NAMES = ["second breakfast", "out of milk", "nearly friday", "somebody’s sandwich", "the good scissors", "window seat", "borrowed pen", "warm printer", "wet floor", "back in five", "one more email", "two left shoes", "plenty of notice", "leftover cake", "strong tea", "long weekend", "early lunch", "big stapler", "final final", "draft seven", "low battery", "mostly legs", "tuesday again", "ask the other horse", "cold spaghetti", "a small parade", "hat weather", "the last doughnut", "elevator music", "corner office", "plan b", "no plan", "gentle reminder", "circling back", "kind regards", "loose change", "spare key", "tall order", "loud cardigan", "soft launch", "free parking", "good enough", "half past", "big umbrella", "late fee", "wrong floor", "nice weather", "who left this here", "it was like that", "running late", "left on read", "sensible shoes", "not my horse", "a bit of a walk", "mind the gate", "carpool lane", "marine layer", "june gloom", "low tide", "airport noise"];
  const pick = (list, not) => { let x; do x = list[Math.floor(Math.random() * list.length)]; while (x === not && list.length > 1); return x; };

  // Keep a focused coat or rider below the pinned horse when tabbing back up.
  // A long name or a phone keyboard can take up the remaining room.
  if (window.ResizeObserver) {
    const stage = view.parentElement, form = $("make");
    const fit = () => {
      const height = stage.offsetHeight, room = window.visualViewport?.height || window.innerHeight;
      form.style.setProperty("--picture", height + 12 + "px");
      stage.classList.toggle("unpin", height > room * .65);
    };
    new ResizeObserver(fit).observe(stage);
    window.addEventListener("resize", fit);
    window.visualViewport?.addEventListener("resize", fit);
    form.addEventListener("focusin", e => {
      if (parseFloat(getComputedStyle(e.target).scrollMarginTop) > 0 &&
          e.target.getBoundingClientRect().top < stage.getBoundingClientRect().bottom) {
        e.target.scrollIntoView({ block: "nearest" });
      }
    });
  }

  // ---- what you've chosen --------------------------------------------------------------------------------------------
  const you = { name: "", coat: 4, rider: 0, by: "" };
  const link = () => HERE + "#" + choices.params(you);
  function fromLink() {
    const choice = choices.read(location.hash);
    if (!choice) return false;
    Object.assign(you, choice);
    return true;
  }
  // the track paints a horse once and keeps it, so a new color is a new horse
  const looks = new Map();
  let id, submitted = "", previousChoice = "";
  function saddle() {
    const key = you.coat + ":" + you.rider;
    if (!looks.has(key)) looks.set(key, H.push(choices.horse(you)) - 1);
    id = looks.get(key);
    const valid = !wrong(you.name, you.by), url = link();
    const registered = valid && choices.match(you) >= 0;
    if (previousChoice && previousChoice !== url) {
      $("save-race").hidden = true;
      say(registered ? "Already on the card. Visit its page or try a practice race." : hint);
    }
    previousChoice = url;
    $("after").hidden = !valid || submitted !== url;
    $("go").hidden = registered || !$("after").hidden;
    $("practice").hidden = $("visit").hidden = !valid;
    if (valid) {
      $("practice").href = choices.path(you, true);
      $("visit").href = choices.path(you);
      $("visit").textContent = registered ? "Visit " + you.name + " →" : "Visit its page →";
    }
  }

  // ---- the picture ---------------------------------------------------------------------------------------------------
  const Z = 9, NOSE = 888, FEET = 652, calm = matchMedia("(prefers-reduced-motion: reduce)");
  let gait = 0, cam = 0, still = calm.matches, last = 0, seen = true;
  function scene(c, ms) {
    const s = { ms, t: ms / 1000, light: T.at(ms, {}).light }, L = s.light, { outside, grass, rail, shade } = T.land; outside(c, s, 92, cam); grass(c, s, cam);
    c.fillStyle = L.turf[0]; c.fillRect(0, 640, 1280, 80); c.fillStyle = L.turf[1]; for (let k = Math.floor(cam / 192); k * 192 - cam < 1280; k++) if (k % 2) c.fillRect(k * 192 - cam, 640, 192, 80);
    rail(c, L, cam, 290, 24, 96, 1); shade(c, NOSE, FEET, Z);
    const hop = still ? 0 : [0, 1, 2, 1, 0, 1, 2, 1][Math.floor((((gait + .3) % 1 + 1) % 1) * 8)] * Z; T.horse(c, id, still ? "stand" : "run", still ? 0 : gait, NOSE, FEET, Z, 0, hop);
  }
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; if (!still) { gait += dt * 2.05; cam += dt * 640; }
    if (seen && !document.hidden) { g.clearRect(0, 0, 1280, 720); scene(g, Date.now()); } if (!still) requestAnimationFrame(frame);
  }
  const go = () => { last = performance.now(); requestAnimationFrame(frame); };
  function show() {
    const [hue] = COATS[you.coat], who = RIDERS[you.rider]; saddle(); $("plate").textContent = you.name || "unnamed"; $("under").textContent = you.by ? `brought by ${you.by}` : you.name ? "nobody’s said who brought it" : "nobody’s brought it yet"; $("hue").textContent = hue; $("who").textContent = who;
    view.setAttribute("aria-label", `${you.name || "A horse with no name yet"}: ${hue}, ${still ? "standing" : "running"} on the grass, with ${who} on its back. The one on its back is a whole Noun.`); if (still) go();
  }

  // ---- the things to press -------------------------------------------------------------------------------------------
  const radio = (box, kind, n, label, paint) => { const l = document.createElement("label"), i = document.createElement("input"), b = document.createElement("i"); l.title = label; i.type = "radio"; i.name = kind; i.value = n; i.setAttribute("aria-label", label); i.checked = you[kind] === n; paint(b); i.addEventListener("change", () => { you[kind] = n; show(); }); l.append(i, b); box.append(l); };
  function shelves() {
    $("coats").textContent = $("riders").textContent = ""; COATS.forEach(([hue, body], n) => radio($("coats"), "coat", n, hue, (b) => { b.style.background = body; }));
    RIDERS.forEach((who, n) => radio($("riders"), "rider", n, who, (b) => { b.style.backgroundPosition = `${(n % 16) / 15 * 100}% ${Math.floor(n / 16) / 3 * 100}%`; }));
  }
  function forSunday() {
    const now = Date.now(), race = cards?.open(now), save = $("save-race");
    save.hidden = true;
    if (!race || now >= race.start) return "";
    // Someone waiting for a stall can save the time as a spectator.
    try { cards.download(save, race, null, now); save.hidden = false; } catch { /* The submission still went through. */ }
    return " Come watch " + cards.date(race.start) + ".";
  }
  const hint = "Practice here for fun. Sending it to the front desk puts the name on a public list.";
  const say = (t, big) => { $("said").textContent = t; $("said").classList.toggle("big", !!big); };
  $("name").addEventListener("input", () => { you.name = tidy($("name").value, LONG); show(); });
  $("by").addEventListener("input", () => { you.by = tidy($("by").value, 24); show(); });
  $("give").addEventListener("click", () => { you.name = pick(NAMES, you.name); $("name").value = you.name; show(); });
  $("hold").addEventListener("click", () => { still = !still; $("hold").setAttribute("aria-pressed", still); show(); if (!still) go(); });
  view.addEventListener("click", () => { you.rider = pick(RIDERS.map((_, n) => n), you.rider); shelves(); show(); });

  // ---- keeping it ----------------------------------------------------------------------------------------------------
  function print() {
    const c = document.createElement("canvas"), k = 1.5; c.width = 1080; c.height = 1350; const p = c.getContext("2d"), was = still, had = gait; still = false; gait = .1; p.setTransform(k, 0, 0, k, -(1280 * k - 1080) / 2, -40); scene(p, Date.now()); still = was; gait = had; p.setTransform(1, 0, 0, 1, 0, 0);
    const line = (t, y, px, col, w = 700, x = 540, a = "center") => { do p.font = `${w} ${px}px Jost, Futura, "Avenir Next", sans-serif`; while (p.measureText(t).width > 930 && (px -= 2) > 20); p.textAlign = a; p.fillStyle = col; p.fillText(t, x, y); };
    p.fillStyle = "#b57d1f"; p.fillRect(0, 1010, 1080, 340); p.fillStyle = "#e0a83c"; p.fillRect(12, 1022, 1056, 316); p.fillStyle = "#8a5a14"; for (const x of [48, 1032]) for (const y of [1058, 1302]) { p.beginPath(); p.arc(x, y, 11, 0, 7); p.fill(); }
    line(you.name || "unnamed", 1142, 92, "#3b2214"); line(`${COATS[you.coat][0]}, with ${RIDERS[you.rider]} on its back`, 1202, 36, "#3b2214", 500); if (you.by) line(`brought by ${you.by}`, 1250, 36, "#3b2214"); line("officenoun.xyz/track/bring", 1308, 30, "#6e4310"); return new Promise((ok) => c.toBlob(ok, "image/png"));
  }
  $("keep").addEventListener("click", async () => {
    const bad = you.name && wrong(you.name, you.by); if (bad) return say(bad); const f = new File([await print()], `${tidy(you.name || "horse", 40).replace(/[^\p{L}\p{N}]+/gu, "-") || "horse"}.png`, { type: "image/png" });
    if (matchMedia("(pointer: coarse)").matches && navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); } catch { /* they changed their mind */ } return; }
    const a = document.createElement("a"); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  });

  // ---- bringing it ---------------------------------------------------------------------------------------------------
  const note = () => `a horse called “${you.name}”. ${COATS[you.coat][0]}, with ${RIDERS[you.rider]} on its back.${you.by ? ` brought by ${you.by.replace(/^@/, "")}.` : ""}\n${link()}`;
  $("make").addEventListener("submit", async (e) => {
    e.preventDefault(); const b = $("go"), bad = wrong(you.name, you.by); if (bad) { say(bad, true); return void (you.name || $("name").focus()); } if (b.getAttribute("aria-disabled") || b.hidden) return;
    const sent = link();
    b.setAttribute("aria-disabled", "true"); b.textContent = "Walking it over…";
    try {
      const res = await fetch(LOOM, { method: "POST", credentials: "omit", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "append", to: ROOM, from: { name: "somebody with a horse", kind: "human" }, kind: "note", body: note() }) }), j = await res.json().catch(() => ({}));
      if (!res.ok || !j.ok) throw new Error(res.status === 429 ? "There’s a line at the gate. Try again in ten minutes." : "The gate’s stuck. Try once more?");
      if (sent !== link()) return say("Your earlier horse is with the front desk. These changes stay here.");
      submitted = sent;
      const ticket = cards ? " If it goes on the card, you’ll find its ticket below." : "";
      say(`${you.name}’s with the front desk.${ticket}${forSunday()}`, true);
      history.replaceState(null, "", sent.slice(HERE.length)); b.hidden = true; $("after").hidden = false;
      $("tell").href = "https://x.com/intent/post?" + new URLSearchParams({ text: `i’ve got a racehorse now. it’s called ${you.name}, it’s ${COATS[you.coat][0]}, and there’s ${RIDERS[you.rider]} on its back.`, url: "https://officenoun.xyz" + choices.path(you) });
    } catch (err) { say(err instanceof TypeError ? "We couldn’t reach the gate. Try again in a minute." : err.message, true); }
    finally { b.removeAttribute("aria-disabled"); b.textContent = "Send to the front desk"; }
  });
  $("copy").addEventListener("click", async () => { try { await navigator.clipboard.writeText("https://officenoun.xyz" + choices.path(you)); say("Copied. Whoever opens it can race your horse.", true); } catch { say("https://officenoun.xyz" + choices.path(you)); } });
  $("again").addEventListener("click", () => { you.name = ""; $("name").value = ""; submitted = ""; say(hint); show(); $("name").focus(); });

  // ---- sunday --------------------------------------------------------------------------------------------------------
  const COUNT = ["None", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight"];
  function sunday() {
    if (!cards) return;
    const now = Date.now(), next = cards.open(now);
    $("deadline").hidden = !next?.free || now >= next.cutoff;
    if (!next || now >= next.start) $("save-race").hidden = true;
    if (!next || now >= next.end) {
      $("when").textContent = "Sunday guest races";
      $("left").textContent = "We’ll put the next field here when it’s ready.";
      $("watch").textContent = "See the guest book";
      $("watch").href = "/track/book/guests/";
      return;
    }
    const { free, start, cutoff } = next, live = now >= start;
    $("when").textContent = live ? "At the track now" : `The parade starts ${cards.date(start)}`;
    const places = now >= cutoff ? "The field is set for this one." : free
      ? `${COUNT[free]} of the eight stalls ${free === 1 ? "is" : "are"} still free.${next.guests.some((g) => g.horse.yields) ? " Our own horses are keeping them warm. One steps out for yours." : ""}`
      : "All eight stalls are taken.";
    $("left").textContent = live ? places : `${cards.parade(next)} ${places}`;
    $("watch").href = live ? "/track/" : "/track/ticket/";
    $("watch").textContent = live ? "Go to the track" : "Pick a horse to watch";
    const change = [cutoff, start, next.end].find((time) => time > now);
    setTimeout(sunday, Math.min(86400000, change - now + 25));
  }
  sunday();
  function guests() {
    H.forEach((h, n) => { if (!h.guest) return; const li = document.createElement("li"), c = document.createElement("canvas"), b = document.createElement("b"), s = document.createElement("span"); c.width = 64; c.height = 60; const p = c.getContext("2d"); T.land.shade(p, 57, 57, 1); T.horse(p, n, "stand", 0, 57, 57, 1); b.textContent = h.name; s.textContent = `brought by ${h.from}`; li.append(c, b, s);
      const race = cards?.current(Date.now(), n);
      if (race) {
        const a = document.createElement("a");
        a.href = cards.path(race, race.guests.find((g) => g.id === n));
        a.textContent = "Race ticket";
        a.setAttribute("aria-label", "Race ticket for " + h.name);
        li.append(a);
      }
      const visit = document.createElement("a");
      visit.href = "/track/horse/" + (n + 1) + "/";
      visit.textContent = "Visit and race →";
      visit.setAttribute("aria-label", "Visit and race " + h.name);
      li.append(visit);
      $("guests").append(li); });
  }

  window.BRING = { COATS, RIDERS, NAMES, wrong, tidy, you, link, note, print, show };
  if (!fromLink()) { you.coat = Math.floor(Math.random() * COATS.length); you.rider = Math.floor(Math.random() * RIDERS.length); } else { $("name").value = you.name; $("by").value = you.by; say(choices.match(you) >= 0 ? "This horse has a page of its own. Visit it or race it now." : "Somebody made this one. Change anything you like, or make your own." + forSunday()); }
  $("hold").setAttribute("aria-pressed", still); shelves(); saddle(); T.ready.then(() => { guests(); show(); go(); }).catch(() => { guests(); show(); go(); });
  if (window.IntersectionObserver) new IntersectionObserver((es) => { seen = es[0].isIntersecting; }).observe(view);
})();
