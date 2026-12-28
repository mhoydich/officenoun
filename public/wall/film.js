// The owl's film opens over the page. If that can't be done, the link still goes to the film.
const link = document.getElementById("film"), screen = document.getElementById("screen"), video = screen?.querySelector("video");
if (screen?.showModal) {
  link.addEventListener("click", (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault(); screen.showModal(); video.play()?.catch(() => {}); // if it won't start by itself, there's a button on it
  });
  document.getElementById("shut").addEventListener("click", () => screen.close());
  screen.addEventListener("click", (e) => { if (e.target === screen) screen.close(); });
  screen.addEventListener("close", () => { video.pause(); });
}
