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
const replay = (e) => { e.classList.remove("go"); void e.offsetWidth; e.classList.add("go"); };
function flip(n) {
  const want = [...String(n).padStart(3, "0")], box = $("digits");
  while (box.children.length < want.length) box.prepend(el("span", "flip", "0"));
  let turn = 0;
  [...box.children].forEach((s, i) => {
    clearTimeout(s.t);
    s.classList.remove("go");
    if (s.textContent === want[i]) return;
    if (still.matches) return void (s.textContent = want[i]);
    const wait = turn++ * 150;
    s.style.animationDelay = `${wait}ms`;
    replay(s);
    s.t = setTimeout(() => (s.textContent = want[i]), wait + 250);
  });
}

/* ---- the bell, off until somebody switches it on ---- */
function ding() {
  if (!sound) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume();
    const t = ac.currentTime + .02;
    for (const [freq, loud, len] of [[2093, .18, 1.3], [3136, .08, .8], [5274, .03, .35]]) {
      const o = ac.createOscillator(), g = ac.createGain();
      o.frequency.value = freq; g.gain.setValueAtTime(loud, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len);
    }
  } catch { /* no bell is fine */ }
}
$("bell").hidden = false;
$("bell").onclick = () => { sound = !sound; $("bell").setAttribute("aria-pressed", String(sound)); ding(); };

/* ---- the numbers ---- */
const news = R.book();
let showing = Number($("served").textContent);

const howLong = () => {
  const now = Date.now(), r = news.paid.get(showing), top = r || data?.last[0];
  if (top) $("lastwhen").textContent = `${R.ago(top.at, now)}, at ${R.clock(top.at * 1000)}`;
  for (const t of document.querySelectorAll("#last .live time")) t.textContent = R.ago(Number(t.dataset.at), now);
};
function queueLine() {
  const at = data ? data.checked : $("waiting").dataset.checked, fresh = news.moved > (Date.parse(at) || 0);
  if (!fresh && !data) return;
  const line = R.waitingLine(fresh ? R.inLine(news, Date.now()) : data.waiting);
  if ($("waiting").textContent !== line) $("waiting").textContent = line;
}
function row(cls, href, ...cells) {
  const li = el("li", cls), a = el("a"); a.href = href;
  a.append(...cells); li.append(a); return li;
}
function addRow(r) {
  const time = el("time"), no = el("span", "no", `no. ${r.n}, `);
  time.dataset.at = r.at; no.append(time);
  $("last").prepend(row("live", r.tx, no, el("span", "who", "see it on the chain")));
  while ($("last").children.length > 12) $("last").lastElementChild.remove();
}
function paint() {
  flip(showing);
  $("served").textContent = $("total").textContent = showing;
  $("next").textContent = showing + 1;
  const r = news.paid.get(showing), top = data?.last[0];
  if (r && !(data?.served >= showing)) $("lastwho").textContent = `number ${showing}`;
  else if (top) $("lastwho").textContent = `${top.n}, ${R.nameOf(top.name)}`;
  howLong();
}
function show(d) {
  const fresh = d.served !== data?.served, more = data && d.served > showing;
  data = d; showing = Math.max(showing, d.served);
  if (fresh) {
    $("last").replaceChildren(...d.last.map((r) => row("", `/receipts/${Number(r.n)}/`,
      el("span", "no", r.n), el("span", "who", R.nameOf(r.name)), el("span", "took", r.wait === null ? "" : `waited ${R.waited(r.wait)}`))));
    R.coming(news, d.served).filter((r) => r.n <= showing).forEach(addRow);
  }
  const t = Date.parse(d.checked); $("checked").textContent = Number.isFinite(t) ? `door checked ${R.clock(t)} pacific, ${R.date(t)}.` : "";
  $("usual").textContent = R.usualLine(d.usualWaitMin);
  $("written").textContent = d.replies.written;
  paint(); queueLine();
  if (more) ding();
}

let ticking = 0;
function tick() {
  const r = R.coming(news, showing)[0];
  if (!r) return void (ticking = 0);
  showing = r.n;
  addRow(r); paint(); ding();
  $("say").textContent = `now serving ${r.n}`;
  replay($("next").parentElement);
  ticking = setTimeout(tick, 1400);
}

/* 20 seconds apart, 60 after two misses */
let timer = 0, misses = 0, asking = false;
async function listen() {
  clearTimeout(timer);
  if (document.hidden || asking) return;
  asking = true;
  try {
    R.read(news, await get(R.LOOM + Math.max(0, news.seq - 5)));
    misses = 0;
    queueLine();
    if (!ticking) tick();
  } catch { misses++; }
  asking = false;
  timer = setTimeout(listen, misses < 2 ? 20000 : 60000);
}

async function door() {
  try {
    const d = await get("counter.json");
    if (!Number.isInteger(d?.served) || !Array.isArray(d.last) || !d.replies) return;
    if (data && d.served < data.served) return;
    show(d);
  } catch { /* the numbers baked into the page stay up */ }
}
async function desk() {
  let line = "";
  try { line = R.sentLine(await get(R.STATUS)); } catch { /* leave that number out */ }
  if ($("sent").textContent !== line) $("sent").textContent = line;
}
function look() {
  if (document.hidden) return;
  howLong(); queueLine();
  if (Date.now() - asked < 60000) return;
  asked = Date.now(); door(); desk();
}
look(); listen();
setInterval(look, 5000); // asks at most once a minute, and only while the page is on screen
document.addEventListener("visibilitychange", () => { look(); listen(); });
