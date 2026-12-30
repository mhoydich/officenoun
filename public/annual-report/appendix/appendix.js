import { ALT, HINT, PAGES, file, match } from "./words.js";
const $ = (id) => document.getElementById(id), KEY = "office-appendix", got = {};
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(got)); } catch { /* it's a nice to have */ } };
const kept = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };

async function open(page, name, quiet) {
  const fig = $("page-" + page), im = new Image(1080, 1350);
  im.alt = ALT[page]; im.src = `p/${name}.webp`;
  await im.decode().catch(() => {});
  fig.append(im); fig.classList.add("open"); if (!quiet) fig.classList.add("just");
  $("li-" + page).classList.add("got");
}
async function finish(quiet) {
  if (!PAGES.every((p) => got[p])) return false;
  const all = `merge ${got.b} ${got.c}`;
  if (!quiet) await new Promise((r) => setTimeout(r, 900));
  await open("d", await file("d " + all), quiet);
  $("name-d").textContent = "it’s all one street"; $("say-d").textContent = "it came by itself. population: you.";
  $("save").href = `p/${await file("street " + all)}.jpg`; $("done").hidden = false;
  return true;
}
async function take(page, word, quiet) {
  got[page] = word; keep();
  await open(page, await file(`${page} ${word}`), quiet);
  $("li-" + page).querySelector(".where").textContent = `you found it. its sign says ${word}.`;
}
for (const form of document.querySelectorAll("form[data-page]")) form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const page = form.dataset.page, box = form.elements.word;
  if (!box.value.trim()) { $("said").textContent = "type what’s on the sign first."; box.focus(); return; }
  const word = await match(page, box.value);
  if (!word) { $("said").textContent = HINT[page]; form.classList.remove("shake"); void form.offsetWidth; form.classList.add("shake"); box.select(); return; }
  await take(page, word);
  const left = PAGES.filter((p) => !got[p]);
  $("said").textContent = left.length ? "that’s the one. one more to find." : "that’s both of them.";
  if (left.length) $("word-" + left[0]).focus({ preventScroll: true }); else if (await finish()) $("said").textContent = "there it is. it’s all one street.";
});
$("tell").addEventListener("click", async () => {
  const url = "https://officenoun.xyz/annual-report/appendix/", text = "four pages in three places. find three and the last one shows up by itself.";
  try { if (navigator.share) await navigator.share({ title: "appendix.", text, url }); else { await navigator.clipboard.writeText(url); $("said").textContent = "copied. it’s ready to paste."; } } catch { /* they changed their mind */ }
});
// where you'd got to, if this device remembers
(async () => {
  const was = kept();
  for (const p of PAGES) { const w = await match(p, was[p]); if (w) await take(p, w, true); }
  await finish(true);
})();
