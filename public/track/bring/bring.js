// bring a horse. you make it here, and it runs on the real track. cc0, like everything else in here.
(() => {
  const T = window.TRACK, H = window.HORSES, cards = window.TICKETS, $ = (id) => document.getElementById(id), view = $("view"), g = view.getContext("2d");
  const LOOM = "https://pointcast.xyz/api/loom", ROOM = "#horses", HERE = "https://officenoun.xyz/track/bring/";
  // what it's called, the coat, the mane
  const COATS = [["sushi rice", "#fbf8f0", "#13204d"], ["beach towel", "#ffeecb", "#c9a978"], ["sticky note", "#ffe45c", "#b08a12"], ["cheese cracker", "#ffb81f", "#a86a10"], ["late afternoon", "#f58a2b", "#5b2f16"], ["exit sign", "#ff5f3f", "#8f2a18"], ["stapler red", "#d8281e", "#5c0f0b"], ["eraser pink", "#ff9fb0", "#b84a63"], ["polite violet", "#b79bff", "#5c3d8f"], ["grape soda", "#7a3fb0", "#35174f"],
    ["inbox blue", "#8fb4ff", "#33488f"], ["blueprint", "#2a5bd7", "#10265f"], ["midnight", "#4a5f8f", "#1b2442"], ["first frost", "#cfe4f2", "#6c8ea6"], ["soft mint", "#79d3bd", "#2f7f6d"], ["slime", "#8fdc3c", "#2f6b23"], ["manila folder", "#e8cf9a", "#a07c3e"], ["copper", "#c46a35", "#7a3a1c"], ["dark roast", "#6b4226", "#3b2214"], ["overcast", "#7f8ea8", "#46526b"]];
  // in the order they stand in nouns.png. the last four in there came with somebody else's horse
  const RIDERS = ["a fox", "a mug", "a speech bubble", "a crocodile in a hat", "an island", "a fax machine", "a mailbox", "an index card", "a fire hydrant", "a calendar", "a doughnut", "a lightning bolt", "an owl", "a panda", "a snowman", "a duck", "a robot", "a capybara", "a fir tree", "a zebra", "a frog", "a cloud", "a camcorder", "a hot dog", "a flamingo", "a bear", "a sunset", "a cat", "a goat", "a UFO", "an orca", "a birthday cake", "another horse", "the moon", "a tuba", "a rabbit", "a slice of pizza", "a whale", "a gnome", "a cow", "a pineapple", "a sailboat", "a beanie", "a mushroom", "a boombox", "a tiger", "a house", "a thumbs up"];
  const NAMES = ["second breakfast", "out of milk", "nearly friday", "somebody’s sandwich", "the good scissors", "window seat", "borrowed pen", "warm printer", "wet floor", "back in five", "one more email", "two left shoes", "plenty of notice", "leftover cake", "strong tea", "long weekend", "early lunch", "big stapler", "final final", "draft seven", "low battery", "mostly legs", "tuesday again", "ask the other horse", "cold spaghetti", "a small parade", "hat weather", "the last doughnut", "elevator music", "corner office", "plan b", "no plan", "gentle reminder", "circling back", "kind regards", "loose change", "spare key", "tall order", "loud cardigan", "soft launch", "free parking", "good enough", "half past", "big umbrella", "late fee", "wrong floor", "nice weather", "who left this here", "it was like that", "running late", "left on read", "sensible shoes", "not my horse", "a bit of a walk", "mind the gate", "carpool lane", "marine layer", "june gloom", "low tide", "airport noise"];
  // nobody wants these on a brass plate. a name isn't a place for an address either, or for something to buy
  const RUDE = /n[i1!]gg|f[a@]gg?[o0]t|k[i1]ke|\bch[i1]nks?\b|\bsp[i1]cs?\b|tr[a@]nn[iy]|h[i1]tler|\br[a@]p(?:e[ds]?|ist|ing)\b|\bcunt|\bped[o0]s?\b|pedoph|\bf+u+c+k|\bsh[i1]t|\bd[i1]ck\b|\bc[o0]ck\b|\bpuss|\bwhore|\bslut/i, SELLING = /[$#]|https?:|www\.|\.(?:com|xyz|io|fun|net|org)\b/i;
  const LONG = 22, tidy = (t, most) => [...String(t || "").normalize("NFC").replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, "").replace(/\s+/g, " ").trim()].slice(0, most).join("");
  const wrong = (name, by) => (!name ? "It needs a name first. “Give me one” will do it." : RUDE.test(name) || RUDE.test(by) ? "Let’s not put that on a plate. Try another one?" : SELLING.test(name) || /@/.test(name) || SELLING.test(by) ? "Just a name on the plate, please. No links, no coins and no @." : "");
  const pick = (list, not) => { let x; do x = list[Math.floor(Math.random() * list.length)]; while (x === not && list.length > 1); return x; };

  // ---- what you've chosen --------------------------------------------------------------------------------------------
  const you = { name: "", coat: 4, rider: 0, by: "" }, slug = (t) => t.replace(/ /g, "-");
  const link = () => HERE + "#" + new URLSearchParams({ n: you.name, c: slug(COATS[you.coat][0]), r: you.rider, ...(you.by ? { b: you.by } : {}) });
  function fromLink() {
    const q = new URLSearchParams(location.hash.slice(1)); if (!q.has("n")) return false; const c = COATS.findIndex(([n]) => slug(n) === q.get("c")), r = Number(q.get("r"));
    you.name = tidy(q.get("n"), LONG); you.by = tidy(q.get("b"), 24); if (wrong(you.name, you.by)) { you.name = you.by = ""; return false; } if (c >= 0) you.coat = c; if (Number.isInteger(r) && r >= 0 && r < RIDERS.length) you.rider = r; return true;
  }
  // the track paints a horse once and keeps it, so a new color is a new horse
  let id = -1; const saddle = () => { const [hue, body, dark] = COATS[you.coat]; id = H.push({ name: you.name || "unnamed", body, dark, hue, rider: you.rider, mine: true }) - 1; };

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
    const now = Date.now(), race = cards?.current(now), save = $("save-race");
    save.hidden = true;
    if (!race || now >= race.start) return "";
    // Someone waiting for a stall can save the time as a spectator.
    try { cards.download(save, race, null, now); save.hidden = false; } catch { /* The submission still went through. */ }
    return " Come watch " + cards.date(race.start) + ".";
  }
  const say = (t, big) => { $("said").textContent = t; $("said").classList.toggle("big", !!big); }, again = () => { $("save-race").hidden = $("after").hidden = true; $("go").hidden = false; };
  $("name").addEventListener("input", () => { you.name = tidy($("name").value, LONG); again(); show(); });
  $("by").addEventListener("input", () => { you.by = tidy($("by").value, 24); show(); });
  $("give").addEventListener("click", () => { you.name = pick(NAMES, you.name); $("name").value = you.name; again(); show(); });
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
    e.preventDefault(); const b = $("go"), bad = wrong(you.name, you.by); if (bad) { say(bad, true); return void (you.name || $("name").focus()); } if (b.getAttribute("aria-disabled")) return; b.setAttribute("aria-disabled", "true"); b.textContent = "Walking it over…";
    try {
      const res = await fetch(LOOM, { method: "POST", credentials: "omit", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "append", to: ROOM, from: { name: "somebody with a horse", kind: "human" }, kind: "note", body: note() }) }), j = await res.json().catch(() => ({}));
      if (!res.ok || !j.ok) throw new Error(res.status === 429 ? "There’s a line at the gate. Try again in ten minutes." : "The gate’s stuck. Try once more?");
      const ticket = cards ? " If it goes on the card, you’ll find its ticket below." : "";
      say(`${you.name}’s with the front desk.${ticket}${forSunday()}`, true);
      history.replaceState(null, "", link().slice(HERE.length)); b.hidden = true; $("after").hidden = false;
      $("tell").href = "https://x.com/intent/post?" + new URLSearchParams({ text: `i’ve got a racehorse now. it’s called ${you.name}, it’s ${COATS[you.coat][0]}, and there’s ${RIDERS[you.rider]} on its back.`, url: link() });
    } catch (err) { say(err instanceof TypeError ? "We couldn’t reach the gate. Try again in a minute." : err.message, true); }
    b.removeAttribute("aria-disabled"); b.textContent = "Bring it on Sunday";
  });
  $("copy").addEventListener("click", async () => { try { await navigator.clipboard.writeText(link()); say("Copied. Whoever opens it sees your horse running.", true); } catch { say(link()); } });
  $("again").addEventListener("click", () => { you.name = ""; $("name").value = ""; again(); say("The name goes on a public list, so don’t put anything private in it."); show(); $("name").focus(); });

  // ---- sunday --------------------------------------------------------------------------------------------------------
  const COUNT = ["None", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight"];
  function sunday() {
    if (!cards) return;
    const now = Date.now(), next = cards.current(now);
    $("deadline").hidden = !next || now >= next.cutoff;
    if (!next || now >= next.start) $("save-race").hidden = true;
    if (!next || now >= next.end) {
      $("when").textContent = "Sunday guest races";
      $("left").textContent = "We’ll put the next field here when it’s ready.";
      $("watch").textContent = "See the guest book";
      $("watch").href = "/track/book/guests/";
      return;
    }
    const { free, start, cutoff } = next;
    $("when").textContent = now < start ? `Next race: ${cards.day(start)}, ${cards.bell(next)}` : "At the track now";
    if (now >= cutoff) $("left").textContent = "The field is set for this one.";
    else $("left").textContent = free ? `${COUNT[free]} of the eight stalls ${free === 1 ? "is" : "are"} still free.` : "The first race is full.";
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
      $("guests").append(li); });
  }

  window.BRING = { COATS, RIDERS, NAMES, wrong, tidy, you, link, note, print, show };
  if (!fromLink()) { you.coat = Math.floor(Math.random() * COATS.length); you.rider = Math.floor(Math.random() * RIDERS.length); } else { $("name").value = you.name; $("by").value = you.by; say("Somebody made this one. Change anything you like, or make your own." + forSunday()); }
  $("hold").setAttribute("aria-pressed", still); shelves(); saddle(); T.ready.then(() => { guests(); show(); go(); }).catch(() => { guests(); show(); go(); });
  if (window.IntersectionObserver) new IntersectionObserver((es) => { seen = es[0].isIntersecting; }).observe(view);
})();
