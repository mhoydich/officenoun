/* This route never opens the room, fetches the board or signs a note. */
(async () => {
  const $ = id => document.getElementById(id);
  const status = $("status"), ticket = $("ticket"), form = $("review"), back = $("back");
  const badge = $("badge"), name = $("name"), remember = $("remember"), message = $("error");
  const stop = new AbortController();
  window.addEventListener("pagehide", () => {
    stop.abort();
    form.onsubmit = badge.onchange = name.oninput = null;
    form.reset();
    badge.replaceChildren();
    ticket.hidden = true;
    ticket.remove();
    status.textContent = "This preview has closed. Start again to bring a card.";
  }, { once: true });

  try {
    const url = new URL(location.href);
    history.replaceState(null, "", location.pathname);
    if (window.top !== window || !url.search) throw Error("no-return");
    const { takeReturn, exchange } = await import("../pointcast.js");
    const trip = takeReturn(sessionStorage, url);
    url.search = "";
    back.href = trip.back;
    back.textContent = trip.from === "desk" ? "back to the office" : "back to town passport";
    if (trip.error) {
      status.textContent = trip.error === "denied" ? "You declined. Nothing was saved. You can walk in without PointCast." :
        "That handoff has expired or is incomplete. Start again or walk in without PointCast.";
      return;
    }
    const timer = setTimeout(() => stop.abort(), 12_000);
    let card;
    try { card = await exchange(trip.code, stop.signal); }
    finally { clearTimeout(timer); delete trip.code; }

    const [Me, Scene, { deskName }] = await Promise.all([
      import("../../../open/me.js"), import("../../../open/scene.js"), import("../../../open/backup.js")
    ]);
    const people = (await Me.everybody()).filter(p => p.address && p.keys?.privateKey);
    if (stop.signal.aborted) return;
    const match = people.find(p => p.pointcast === card.shortcut);
    const desk = trip.from === "desk";
    const selected = () => people.find(p => p.address === badge.value);
    for (const p of people) badge.add(new Option(p.name + " · " + p.address.slice(-8), p.address));
    $("choices").hidden = !people.length;
    $("job").textContent = trip.job || "town passport";
    badge.value = match?.address || "";
    name.value = deskName(card.nickname);
    status.textContent = (card.hasCard ? "PointCast shared your card once." : "No town card yet. Pick a nickname or a badge.") +
      " Taking a desk puts your name, job and badge ID on the public board.";
    function draw() {
      const p = selected(), label = p?.name || deskName(name.value) || "visitor";
      $("plate-name").textContent = label;
      $("plate-caption").textContent = p ? "№ " + p.address.slice(-8) : "preview";
      const canvas = $("portrait");
      Scene.desk(canvas.getContext("2d"), 0, 0, 4, label);
      canvas.setAttribute("aria-label", label + "’s Noun at a desk");
      name.removeAttribute("aria-invalid");
      message.textContent = "";
    }
    function choose() {
      const p = selected();
      $("nickname").hidden = name.disabled = !!p;
      $("suggest").hidden = remember.disabled = !!(match || p?.pointcast);
      remember.checked = false;
      $("match").textContent = match && p === match ? "You asked this browser to suggest this badge. You can forget the shortcut in town passport." :
        match || p?.pointcast ? "Choosing this badge leaves your existing shortcuts as they are." : "";
      $("confirm").textContent = (p ? "use badge" : "save badge") + (desk ? " & review desk →" : " & return →");
      draw();
    }
    badge.onchange = choose;
    name.oninput = draw;
    choose();
    ticket.hidden = false;
    let saving = false;
    form.onsubmit = async event => {
      event.preventDefault();
      if (saving || stop.signal.aborted) return;
      const p = selected(), nickname = deskName(name.value);
      if (!p && !nickname) {
        message.textContent = "Try a nickname of ten letters or fewer, without numbers or contact details.";
        name.setAttribute("aria-invalid", "true");
        name.focus();
        return;
      }
      const pointcast = !remember.disabled && remember.checked ? card.shortcut : "";
      saving = true;
      $("confirm").disabled = badge.disabled = name.disabled = remember.disabled = true;
      try {
        const choice = p || await Me.start(nickname);
        if (stop.signal.aborted) return;
        await Me.rememberBadge(choice, { pointcast });
        if (!stop.signal.aborted) location.replace(trip.back);
      } catch (error) {
        if (stop.signal.aborted) return;
        if (["badge-removed", "badge-changed"].includes(error.message)) {
          ticket.hidden = true;
          status.textContent = "The badges saved here changed in another tab. Go back to check them before choosing again.";
          back.focus();
          return;
        }
        message.textContent = "This browser couldn’t save that badge. You can still walk in without one.";
        $("confirm").disabled = badge.disabled = saving = false;
        name.disabled = !!p;
        remember.disabled = $("suggest").hidden;
      }
    };
  } catch {
    if (!ticket.isConnected) return;
    ticket.hidden = true;
    status.textContent = "That card couldn’t be brought into this tab. Start again or walk in without PointCast.";
  }
})();
