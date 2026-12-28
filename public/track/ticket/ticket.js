// A still from the track. Only a finished ticket needs the guest numbers from the book.
(function ticketPage() {
  const $ = (id) => document.getElementById(id), cards = window.TICKETS;
  const tag = $("when"), picture = $("picture"), invite = $("invite");
  const local = (time, timeZone) => new Intl.DateTimeFormat("en-US", {
    weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone
  }).format(time);
  let race, chosen, picks, timer, message, version = 0, book, checked;
  function open() {
    const card = cards.read(location.hash, Date.now());
    clearTimeout(timer);
    reset();
    race = card.race;
    cards.after($("morning"));
    $("visit").hidden = $("bring").hidden = true;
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
  function showFinish() {
    // The visitor may have picked a different horse or followed a ticket while the book loaded.
    if ($("card").hidden) return;
    const result = cards.finish(book, race, chosen, Date.now());
    $("clock").hidden = !!result;
    $("result").hidden = !result;
    if (result) {
      if ($("place").textContent !== result.place) $("place").textContent = result.place;
      if ($("lap").textContent !== result.time) $("lap").textContent = result.time;
    }
    return !!result;
  }
  async function readBook(requested) {
    // Don't poll the book on the morning clock. A return visit can pick up a new edition.
    if (checked === requested) return;
    checked = requested;
    try {
      const response = await fetch("/track/ticket/numbers.json", { credentials: "omit" });
      if (!response.ok) return;
      const saved = await response.json();
      if (checked !== requested) return;
      book = saved;
      showFinish();
    } catch { /* Keep the date, record link and any next ticket. */ }
  }
  function refresh() {
    if ($("card").hidden) return;
    clearTimeout(timer);
    const now = Date.now(), past = now >= race.end, before = now < race.start;
    $("keep").hidden = invite.hidden = !before;
    $("bring").hidden = now >= race.cutoff;
    $("bring").textContent = race.free ? "Bring a horse" : "Make a practice horse";
    if (!before) reset();
    $("clock").textContent = past ? "This race is over. The book updates periodically." :
      before ? cards.parade(race) : "This race is at the track now.";
    $("go").href = past ? cards.record(chosen) : "/track/";
    $("go").textContent = past ? "See the horse’s record ↗" : before ? "Visit the track ↗" : "Watch now ↗";
    $("prompt").textContent = past ? "Who did you come for?" : "Who are you here for?";
    const finished = showFinish();
    const next = past && cards.nextTicket(now, chosen);
    $("next").hidden = !next;
    if (next) {
      $("next").href = next.href;
      $("next").textContent = next.label;
    }
    if (past) {
      if (!finished) readBook(race);
      cards.after($("morning"), race, now);
    }
    // A ticket kept for a week can still turn into a live link for the returning horse.
    const change = [race.cutoff, race.start, race.end, next?.until].find((time) => time > now);
    const morning = past && now < race.end + 86400000;
    const ms = Math.min(change ? change - now : Infinity, morning ? 60000 - now % 60000 : Infinity);
    if (Number.isFinite(ms)) timer = setTimeout(refresh, Math.min(86400000, ms + 25));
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
    $("visit").hidden = false;
    $("visit").textContent = "Visit and race " + name + " →";
    $("visit").href = "/track/horse/" + (g.id + 1) + "/";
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
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) { checked = undefined; refresh(); }
  });
})();
