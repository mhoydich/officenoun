import { END, FEED, parse, view } from "./rules.js";

const $ = (id) => document.getElementById(id);
const EVERY = 120000;
let data = JSON.parse($("baked").textContent), tried = 0, failed = false, said = "";

function show() {
  const v = view(data, Date.now() / 1000);
  if (failed && !v.over) v.text.asof = `couldn't reach the numbers just now. ${v.text.asof}`;
  for (const el of document.querySelectorAll("[data-k]")) {
    const next = v.text[el.dataset.k];
    if (el.textContent !== next) el.textContent = next;
  }
  document.querySelector(".big").style.setProperty("--n", v.text.earned.length);
  $("tower").style.setProperty("--p", v.position.toFixed(4));
  $("tower").dataset.rang = v.rang ? "1" : "0";
  $("two").dataset.strict = v.stricter;
  v.bars.forEach((b, i) => {
    const bar = document.querySelector(`[data-bar="${i}"]`);
    bar.className = `${b.state}${b.after ? " after" : ""}`;
    bar.style.setProperty("--h", `${b.height.toFixed(1)}%`);
    document.querySelector(`[data-row="${i}"]`).textContent = b.value;
  });
  document.querySelector(".hourline").style.setProperty("--h", `${v.lines.hour.toFixed(1)}%`);
  document.querySelector(".sixline").style.setProperty("--h", `${v.lines.six.toFixed(1)}%`);
}

// The last candles can turn up a little late, so keep looking for a quarter of an hour past the bell.
const settled = () => data.taken >= END + 900;

async function look() {
  if (document.hidden || settled() || Date.now() - tried < EVERY - 1000) return;
  tried = Date.now();
  try {
    const res = await fetch(FEED, { signal: AbortSignal.timeout(20000) });
    const next = res.ok ? parse(await res.json(), Date.now() / 1000) : null;
    failed = !next;
    if (next && next.taken >= data.taken) data = next;
  } catch {
    failed = true;
  }
  show();
}

show();
look();
setInterval(look, EVERY);
document.addEventListener("visibilitychange", look);

$("copy").hidden = false;
$("copy").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText($("addr").textContent);
    said = "copied.";
  } catch {
    getSelection().selectAllChildren($("addr"));
    said = "selected. copy it from there.";
  }
  $("copied").textContent = said;
});
