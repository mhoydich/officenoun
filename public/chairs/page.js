/* sit anywhere */
import * as R from "./rules.js";
import { MUG, bubble, chair, door, mic, noun, room, sit, spot, stage } from "./room.js";
const $ = (id) => document.getElementById(id), view = $("view"), c = view.getContext("2d"), W = 1080, H = 1100, OY = -236, calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
let map = new Map(), me = null, pick = 0, who = R.some(), news = -1, busy = false, hop = -9, open = false, got = false;
try { const s = JSON.parse(localStorage.getItem("office-chair") || "null"); if (s && R.read(R.words(s.seat, s.who))) me = s; } catch { /* a private window */ }
const free = (s) => !map.has(s), here = () => map.size + (me && !map.has(me.seat) ? 1 : 0);
function line() { const n = here(); if (busy) return "Finding your seat."; if (me) return n > 2 ? `You’re in chair ${me.seat}, with ${n - 1} other people.` : n === 2 ? `You’re in chair ${me.seat}, and there’s one other person here.` : `You’re in chair ${me.seat}. You’re the first one here.`; if (pick) return `Chair ${pick}. That’s you in it.`; return !got ? "Looking to see who’s here." : n ? (n === 1 ? "One person’s sat down." : `${n} people have sat down.`) : "Nobody’s here yet."; }
function paint() {
  const rows = R.rows(map), all = rows * R.ACROSS, mine = me ? me.seat : pick; room(c, OY, H); door(c, OY, open ? 1 : 0);
  for (let s = 1; s <= all; s++) { const p = spot(s, rows), y = p.y + OY, up = s === mine ? hop : 0; chair(c, p.x, y, p.k, s === mine); const w = s === mine ? (me ? me.who : who) : map.get(s); if (w) sit(c, w, p.x, y - Math.max(0, up), p.z, p.k); }
  stage(c, OY, H); noun(c, MUG, 236, OY + 1330, 11); mic(c, 500, OY + 1330); bubble(c, news >= 0 ? R.NEWS[news] : R.says(here()), 560, OY + 1004, 50, 62, 450); const s = line(); if ($("says").textContent !== s) $("says").textContent = s; const talk = news >= 0 ? R.NEWS[news] : R.says(here()); if ($("mug").textContent !== `The mug at the microphone says: ${talk}`) $("mug").textContent = `The mug at the microphone says: ${talk}`;
  $("sit").hidden = Boolean(me); $("else").hidden = Boolean(me); $("sit").textContent = pick ? "Sit here" : "Any chair"; $("friend").hidden = !me; $("sit").disabled = $("else").disabled = busy;
}
function bounce() { if (calm) { hop = 0; paint(); return; } const t0 = performance.now(), f = (t) => { const k = (t - t0) / 260; hop = k < 1 ? Math.sin(k * Math.PI) * 20 : 0; paint(); if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); }
async function look() { try { const r = await fetch(`${R.API}?to=${encodeURIComponent(R.ROOM)}&since=0`, { signal: AbortSignal.timeout(8000) }); if (r.ok) { map = R.seated((await r.json()).messages); got = true; if (pick && !free(pick)) pick = along(pick); } } catch { /* the door sticks sometimes */ } paint(); }
const along = (s) => { const all = R.rows(map) * R.ACROSS; for (let k = 0; k < all; k++) { const q = (s - 1 + k) % all + 1; if (free(q)) return q; } return s; };
function choose(s) { if (me || busy) return; if (!free(s)) { $("says").textContent = `Somebody’s in ${s}. The one next to it’s free.`; pick = along(s); bounce(); return; } pick = s; bounce(); }
const any = () => { const all = Array.from({ length: R.rows(map) * R.ACROSS }, (_, i) => i + 1).filter(free); return all[Math.floor(Math.random() * all.length)] || 1; };
async function down() {
  if (me || busy) return; if (!pick) { choose(any()); return; } busy = true; open = true; paint(); await look(); pick = along(pick);
  try { const r = await fetch(R.API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ to: R.ROOM, from: { name: "somebody in a chair", kind: "human" }, kind: "note", body: R.words(pick, who) }) }), j = await r.json().catch(() => ({})); if (!r.ok || j.ok === false) throw new Error("no"); me = { seat: pick, who }; map.set(pick, who); try { localStorage.setItem("office-chair", JSON.stringify(me)); } catch { /* a private window */ } busy = false; bounce(); }
  catch { busy = false; paint(); $("says").textContent = "The door’s stuck. Try again in a minute."; } setTimeout(() => { open = false; paint(); }, 900);
}
view.onclick = (e) => { const r = view.getBoundingClientRect(), x = (e.clientX - r.left) * W / r.width, y = (e.clientY - r.top) * H / r.height - OY; if (y > 950) { news = (news + 1) % R.NEWS.length; paint(); return; } const rows = R.rows(map); let best = 0, d = 1e9; for (let s = 1; s <= rows * R.ACROSS; s++) { const p = spot(s, rows), q = Math.hypot(x - p.x, (y - p.y + 46) * 1.05); if (q < d) { d = q; best = s; } } if (d < 90) choose(best); };
view.onkeydown = (e) => { const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -R.ACROSS, ArrowDown: R.ACROSS }[e.key]; if (d) { e.preventDefault(); const all = R.rows(map) * R.ACROSS, s = ((pick || 1) - 1 + d + all) % all + 1; choose(s); } else if (e.key === "Enter" && pick) { e.preventDefault(); down(); } };
$("sit").onclick = down; $("else").onclick = () => { const was = who.head; while (who.head === was) who = R.some(); if (!pick) pick = any(); bounce(); };
$("friend").onclick = async () => { const d = { title: "We put out 66 chairs", text: `i’m in chair ${me.seat}. there’s one next to me.`, url: R.HOME }; if (matchMedia("(pointer: coarse)").matches && navigator.share) { try { await navigator.share(d); } catch { /* they changed their mind */ } return; } try { await navigator.clipboard.writeText(R.HOME); $("friend").textContent = "Copied. Paste it somewhere"; setTimeout(() => { $("friend").textContent = "Bring a friend"; }, 2600); } catch { prompt("Here’s the link", R.HOME); } };
await document.fonts.load("700 60px Jost").catch(() => {}); paint(); await look(); window.chairs = { get map() { return [...map.keys()]; }, get me() { return me; }, get pick() { return pick; }, get busy() { return busy; } };
let looks = 0; setInterval(() => { if (!document.hidden && !busy && looks++ < 40) look(); }, 25000);
