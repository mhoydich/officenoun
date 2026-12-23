/* copy buttons. if the clipboard says no, the text is left selected. nothing is sent anywhere. */
export async function copy(field, clipboard) {
  try { await clipboard.writeText(field.value); return "copied"; }
  catch { field.focus(); field.select(); return "press copy"; }
}
if (typeof document !== "undefined") for (const b of document.querySelectorAll("[data-copy]")) {
  b.setAttribute("aria-live", "polite");
  b.addEventListener("click", async () => { b.textContent = await copy(document.getElementById(b.dataset.copy), navigator.clipboard); setTimeout(() => { b.textContent = "copy"; }, 2500); });
}
