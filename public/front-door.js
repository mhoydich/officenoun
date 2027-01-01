/* the front door. one thing for today, four more, a box you can help yourself from, and the rest behind a button.
   the cards themselves are in the page, and the page opens and closes them by date. without this they just make a list */
(() => {
  const nav = document.querySelector(".start-here"); if (!nav || !window.MutationObserver) return;
  const all = [...nav.querySelectorAll("a")], path = (a) => a.getAttribute("href").replace(/^.*?\/(?=[a-z0-9-]+(\/[a-z0-9-]+)*\/$)/, "").replace(/\/$/, "");
  const PICS = { "no-peeking": "og.jpg", welcome: "../stamps/passport/card.jpg", stamps: "print.jpg", "chess/lunch": "share.png", hello: "door.jpg", arcade: "arcade.jpg", pickle: "", bots: "" }; // the ones whose picture isn't called card.jpg, and two that haven't got one
  const bare = (a) => a.dataset.plain || PICS[path(a)] === "";
  const more = document.createElement("button"); more.type = "button"; more.className = "more"; more.setAttribute("aria-expanded", "false");
  let everything = false;
  /* the newest one leads. cards that open on the same day, in California, keep their order, and on a day with nothing new the others take turns */
  const day = (t) => Math.floor((t - 252e5) / 864e5);
  function pick(open) {
    const dated = open.filter((a) => a.dataset.from), others = open.filter((a) => !a.dataset.from), turn = others.length ? day(Date.now()) % others.length : 0;
    return [...dated.sort((a, b) => day(Date.parse(b.dataset.from)) - day(Date.parse(a.dataset.from))), ...others.slice(turn), ...others.slice(0, turn)].slice(0, 5);
  }
  function picture(a) {
    if (a.dataset.pic || bare(a)) return; a.dataset.pic = "1";
    const i = new Image(1200, 630); i.alt = ""; i.loading = "lazy"; i.decoding = "async"; i.onerror = () => { i.remove(); delete a.dataset.pic; a.dataset.plain = "1"; }; i.src = new URL(PICS[path(a)] || "card.jpg", a.href); a.prepend(i);
  }
  function arrange() {
    const open = all.filter((a) => !a.hidden), box = open.find((a) => path(a) === "free"), best = pick(open.filter((a) => a !== box && !bare(a))), rest = open.filter((a) => a !== box && !best.includes(a));
    for (const a of all) a.classList.remove("lead", "small", "row", "later");
    best.forEach((a, i) => { a.classList.add(i ? "small" : "lead"); picture(a); }); if (box) { box.classList.add("row"); picture(box); }
    for (const a of rest) { a.classList.add("row", "later"); if (everything) picture(a); }
    const order = [...best, ...(box ? [box] : []), more, ...rest]; let at = null; for (const el of order.reverse()) { if (el.nextElementSibling !== at || el.parentNode !== nav) nav.insertBefore(el, at); at = el; }
    more.textContent = everything ? "that’s everything. put it away" : `everything else that’s open (${rest.length})`; if (more.hidden !== !rest.length) more.hidden = !rest.length; nav.classList.add("few"); nav.classList.toggle("everything", everything);
  }
  more.addEventListener("click", () => { everything = !everything; more.setAttribute("aria-expanded", String(everything)); arrange(); if (!everything) more.scrollIntoView({ block: "center" }); });
  new MutationObserver(arrange).observe(nav, { subtree: true, attributes: true, attributeFilter: ["hidden"] });
  arrange();
})();
