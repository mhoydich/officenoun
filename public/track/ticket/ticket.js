// A still from the track, with no network, entry or calendar writes.
(function ticketPage() {
  const $ = (id) => document.getElementById(id), cards = window.TICKETS;
  const tag = $("when"), picture = $("picture"), invite = $("invite");
  const local = (time, timeZone) => new Intl.DateTimeFormat("en-US", {
    weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone
  }).format(time);
  let race, chosen, picks, timer, message, version = 0;
  function open() {
    const card = cards.read(location.hash, Date.now());
    clearTimeout(timer);
    reset();
    race = card.race;
    cards.after($("morning"));
    $("bring").hidden = true;
    $("picks").replaceChildren();
    $("card").hidden = !card.guest;
    $("missing").hidden = !!card.guest;
    if (!card.guest) {
      document.title = "Guest races · Office Noun";
      $("missing").firstChild.textContent = "We couldn’t find that ticket. ";
      return;
    }
    $("number").textContent = `Guest race · No. ${race.n}`;
    tag.dateTime = new Date(race.start).toISOString();
    tag.textContent = cards.printed(race.start);
    $("there").hidden = local(race.start) === local(race.start, "America/Los_Angeles");
    $("there").textContent = `Your time · ${local(race.start)}`;
    picks = race.guests.map(pick);
    choose(card.guest);
  }
  function pick(g) {
    const button = document.createElement("button"), cloth = document.createElement("span"), name = document.createElement("span");
    button.type = "button";
    cloth.className = "swatch";
    cloth.setAttribute("aria-hidden", "true");
    cloth.style.setProperty("--cloth", g.horse.body);
    cloth.style.setProperty("--edge", g.horse.dark);
    const [r, green, b] = g.horse.body.slice(1).match(/../g).map((s) => parseInt(s, 16));
    cloth.style.setProperty("--thread", r * .299 + green * .587 + b * .114 < 146 ? "white" : "#101f3f");
    cloth.textContent = g.stall;
    name.textContent = g.horse.name;
    name.dir = "auto";
    button.setAttribute("aria-label", `Stall ${g.stall}, ${g.horse.name}`);
    button.append(cloth, name);
    button.onclick = () => {
      choose(g);
      history.replaceState(null, "", cards.path(race, g));
    };
    $("picks").append(button);
    return button;
  }
  const reset = () => {
    version++;
    clearTimeout(message);
    $("copybox").hidden = true;
    $("words").value = "";
    invite.textContent = "Copy invite";
  };
  function refresh() {
    if ($("card").hidden) return;
    clearTimeout(timer);
    const now = Date.now(), past = now >= race.end, before = now < race.start;
    $("keep").hidden = invite.hidden = !before;
    $("bring").hidden = now >= race.cutoff;
    if (!before) reset();
    $("clock").textContent = past ? "This race is over. The book updates periodically." :
      before ? cards.parade(race) : "This race is at the track now.";
    $("go").href = past ? cards.record(chosen) : "/track/";
    $("go").textContent = past ? "See the horse’s record ↗" : before ? "Visit the track ↗" : "Watch now ↗";
    if (past) cards.after($("morning"), race, now);
    // Wake at the next change, even if the tab has been open for a week.
    if (now < race.end + 86400000) {
      const change = [race.cutoff, race.start, race.end].find((time) => time > now);
      const ms = change ? change - now : 60000 - now % 60000;
      timer = setTimeout(refresh, Math.min(86400000, ms + 25));
    }
  }
  function paint() {
    if ($("card").hidden) return;
    const c = picture.getContext("2d");
    c.clearRect(0, 0, picture.width, picture.height);
    window.TRACK.horse(c, chosen.id, "run", .75, 222, 192, 3, chosen.stall);
  }
  function choose(g) {
    chosen = g;
    reset();
    picks.forEach((b, i) => b.setAttribute("aria-pressed", String(race.guests[i] === g)));
    const { name, from, line, hue } = g.horse;
    $("stall").textContent = `Stall ${String(g.stall).padStart(2, "0")}`;
    $("runner").textContent = name;
    $("runner").classList.toggle("long", name.length > 13);
    $("owner").textContent = `brought by ${from}`;
    $("line").textContent = line;
    picture.setAttribute("aria-label", `${name}, in ${hue}, with a Noun on its back and ${g.stall} on its saddle.`);
    document.title = `${name} · Guest race ${race.n} · Office Noun`;
    paint();
    cards.download($("keep"), race, g, Date.now());
    refresh();
  }
  invite.onclick = async () => {
    if (Date.now() >= race.start) return refresh();
    const text = cards.invite(race, chosen), id = ++version;
    clearTimeout(message);
    try {
      await navigator.clipboard.writeText(text);
      if (version !== id) return;
      invite.textContent = "Copied";
      $("copybox").hidden = true;
      message = setTimeout(reset, 2300);
    } catch {
      if (version !== id) return;
      $("words").value = text;
      $("copybox").hidden = false;
      $("words").focus();
      $("words").select();
    }
  };
  open();
  window.TRACK.ready.then(paint, paint);
  window.addEventListener("hashchange", open);
  document.addEventListener("visibilitychange", refresh);
})();
