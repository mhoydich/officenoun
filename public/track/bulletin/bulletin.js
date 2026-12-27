// the horses on the page, standing still. track.js knows how to draw one.
(async () => {
  const T = window.TRACK; await Promise.race([T.ready.catch(() => {}), new Promise((f) => setTimeout(f, 4000))]);
  for (const e of document.querySelectorAll("[data-horse]")) { const c = e.getContext("2d"); c.clearRect(0, 0, 64, 60); T.horse(c, Number(e.dataset.horse), "stand", 0, 57, 57, 1); }
  document.documentElement.dataset.drawn = "";
})();
