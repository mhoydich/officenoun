/* tap a badge and it turns over. */
(function startBadges() {
  const d = document.documentElement;
  if (d.classList.contains("early")) {
    const left = Number(d.dataset.opens) - Date.now();
    if (!Number.isFinite(left)) return;
    if (left > 0) return setTimeout(startBadges, Math.min(left, 86400000));
    d.classList.remove("early");
  }
  const flip = (badge, over) => {
    badge.classList.toggle("turned", over);
    badge.querySelector(".turn").setAttribute("aria-expanded", String(over));
    /* the side you can't see can't be reached */
    badge.querySelector(".front").inert = over; badge.querySelector(".back").inert = !over;
    (over ? badge.querySelector(".back a") : badge.querySelector(".turn")).focus({ preventScroll: true });
  };
  for (const badge of document.querySelectorAll(".badge")) {
    badge.querySelector(".back").inert = true;
    badge.addEventListener("click", (e) => {
      if (e.target.closest("a")) return;
      flip(badge, !badge.classList.contains("turned"));
    });
    badge.addEventListener("keydown", (e) => { if (e.key === "Escape" && badge.classList.contains("turned")) flip(badge, false); });
  }

  /* the film runs without a sound until somebody taps it */
  const film = document.getElementById("film"), sound = document.getElementById("sound");
  if (!film) return;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  film.controls = false; film.loop = true; sound.hidden = false;
  if (still) sound.textContent = "play it";
  else film.play().catch(() => { sound.textContent = "play it"; });
  const tap = () => {
    if (film.paused) { film.muted = false; film.play().catch(() => { film.controls = true; }); }
    else film.muted = !film.muted;
  };
  const say = () => { sound.textContent = film.paused ? "play it" : film.muted ? "sound on" : "sound off"; };
  film.addEventListener("click", tap); sound.addEventListener("click", tap);
  for (const type of ["play", "pause", "volumechange"]) film.addEventListener(type, say);
})();
