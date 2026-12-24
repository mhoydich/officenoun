/* a sheet opens big over the wall. without this, the same link opens the picture. */
export function plain(event) { return event.button === 0 && !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey); }
if (typeof document !== "undefined") {
  const box = document.querySelector("dialog");
  if (box && box.showModal) {
    const big = box.querySelector("img");
    document.getElementById("main").addEventListener("click", (event) => {
      const link = event.target.closest("a.sheet");
      if (!link || !plain(event)) return;
      event.preventDefault();
      big.src = link.href;
      big.alt = link.querySelector("img").alt;
      box.showModal();
    });
    box.addEventListener("click", () => box.close());
    box.addEventListener("close", () => big.removeAttribute("src"));
  }
}
