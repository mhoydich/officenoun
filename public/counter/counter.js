import * as R from "./rules.js";

const $ = (i) => document.getElementById(i), still = matchMedia("(prefers-reduced-motion:reduce)");
let data = null, asked = 0, sound = false, ac = null;

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const get = async (url) => {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 9000);
  try { const r = await fetch(url, { cache: "no-store", signal: c.signal }); if (!r.ok) throw new Error(r.status); return await r.json(); }
  finally { clearTimeout(t); }
};

/* ---- the digits ---- */
function flip(n) {
  const want = [...String(n).padStart(3, "0")], box = $("digits");
  while (box.children.length < want.length) box.prepend(el("span", "flip", "0"));
  [...box.children].forEach((s, i) => {
    if (s.textContent === want[i]) return;
    s.textContent = want[i];
    if (!still.matches) { s.classList.remove("go"); void s.offsetWidth; s.classList.add("go"); }
  });
}

/* ---- the bell, off until somebody switches it on ---- */
function ding() {
  if (!sound) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume();
    const t = ac.currentTime + .02;
    for (const [freq, loud, len] of [[2093, .35, 1.3], [3136, .16, .8], [5274, .07, .35]]) {
      const o = ac.createOscillator(), g = ac.createGain();
      o.frequency.value = freq; g.gain.setValueAtTime(loud, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len);
    }
  } catch { /* no bell is fine */ }
}
$("bell").hidden = false;
$("bell").onclick = () => { sound = !sound; $("bell").setAttribute("aria-pressed", String(sound)); $("bell").textContent = sound ? "bell: on" : "bell: off"; ding(); };

/* ---- the numbers ---- */
const howLong = () => { const top = data?.last[0]; if (top) $("lastwhen").textContent = `${R.ago(top.at, Date.now())}, at ${R.clock(top.at * 1000)}`; };
function show(d) {
  flip(d.served);
  $("served").textContent = $("total").textContent = d.served;
  $("next").textContent = d.next;
  const line = R.waitingLine(d.waiting); if ($("waiting").textContent !== line) $("waiting").textContent = line;
  const t = Date.parse(d.checked); $("checked").textContent = Number.isFinite(t) ? `door checked ${R.clock(t)} pacific, ${R.date(t)}.` : "";
  $("usual").textContent = R.usualLine(d.usualWaitMin);
  $("written").textContent = d.replies.written;
  const top = d.last[0]; if (top) $("lastwho").textContent = `${top.n}, ${R.nameOf(top.name)}`;
  if (d.served !== data?.served) $("last").replaceChildren(...d.last.map((r) => {
    const li = el("li"), a = el("a"); a.href = `/receipts/${Number(r.n)}/`;
    a.append(el("span", "no", r.n), el("span", "who", R.nameOf(r.name)), el("span", "took", r.wait === null ? "" : `waited ${R.waited(r.wait)}`));
    li.append(a); return li;
  }));
}
async function door() {
  try {
    const d = await get("counter.json");
    if (!Number.isInteger(d?.served) || !Array.isArray(d.last) || !d.replies) return;
    if (data && d.served < data.served) return;
    const more = data && d.served > data.served;
    show(d); data = d; howLong();
    if (more) ding();
  } catch { /* the numbers baked into the page stay up */ }
}
async function desk() {
  let line = "";
  try { line = R.sentLine(await get(R.STATUS)); } catch { /* leave that number out */ }
  if ($("sent").textContent !== line) $("sent").textContent = line;
}
function look() {
  if (document.hidden) return;
  howLong();
  if (Date.now() - asked < 60000) return;
  asked = Date.now(); door(); desk();
}
look();
setInterval(look, 5000); // asks at most once a minute, and only while the page is on screen
document.addEventListener("visibilitychange", look);
