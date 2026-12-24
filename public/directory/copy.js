/* copy buttons. if the clipboard says no, the address is left selected. nothing is sent anywhere. */
export async function copy(node, clipboard) {
  try { await clipboard.writeText(node.textContent); return "copied"; }
  catch {
    const range = node.ownerDocument.createRange(); range.selectNodeContents(node);
    const picked = node.ownerDocument.defaultView.getSelection(); picked.removeAllRanges(); picked.addRange(range);
    return "selected";
  }
}
if (typeof document !== "undefined") for (const button of document.querySelectorAll("[data-copy]")) {
  const word = button.querySelector(".word"), said = document.getElementById("said"); let timer;
  button.hidden = false;
  button.addEventListener("click", async () => {
    word.textContent = await copy(document.getElementById(button.dataset.copy), navigator.clipboard);
    said.textContent = word.textContent + button.querySelector(".sr").textContent;
    clearTimeout(timer); timer = setTimeout(() => { word.textContent = "copy"; said.textContent = ""; }, 2500);
  });
}
