// A new arrival is visible even before its portrait goes to print.
window.TRACK.ready.then(() => {
  for (const tile of document.querySelectorAll("canvas[data-id]")) {
    const ctx = tile.getContext("2d");
    window.TRACK.land.shade(ctx, 57, 57, 1);
    window.TRACK.horse(ctx, Number(tile.dataset.id), "stand", 0, 57, 57, 1);
  }
}).catch(() => { /* The names still link to each page. */ });
