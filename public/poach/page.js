/* The page: play the point, call it, put a name on the card, save it, and join the wall if you like.
   Nothing is kept about anybody except what they choose to put on the public board. CC0. */
import { SCENES, draw, kit, setFace } from "./court.js";
import { CALLS, CARDS, ROOM, BOARD, tidy, isAddress, called, wall } from "./cards.js";
import { LINKS } from "./links.js";
const $ = (id) => document.getElementById(id), still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const pic = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const TINT = { centerfield: "#ff5533", simple: "#2f82c9", spike: "#f4511e", lazy: "#e79a8c", fake: "#b6c92b" };
let at = Math.max(0, CARDS.findIndex((c) => c.id === location.hash.slice(1))), t0 = 0, K = null, bgs = {}, seen = true, mine = null, blob = null, sound = null, popped = 0;
const g = $("court").getContext("2d"), scene = () => SCENES.find((s) => s.id === CARDS[at].id);

/* a pickleball being hit, more or less */
function pop(hard) {
  const a = sound, n = a.currentTime, o = a.createOscillator(), v = a.createGain(); o.type = "triangle"; o.frequency.setValueAtTime(hard ? 1250 : 620, n); o.frequency.exponentialRampToValueAtTime(hard ? 780 : 380, n + 0.05);
  v.gain.setValueAtTime(hard ? 0.5 : 0.16, n); v.gain.exponentialRampToValueAtTime(0.001, n + (hard ? 0.085 : 0.06)); o.connect(v).connect(a.destination); o.start(n); o.stop(n + 0.1);
}
function frame(now) {
  requestAnimationFrame(frame); const s = scene(), bg = bgs[s.id]; if (!K || !bg || !seen || document.hidden) return;
  if (!t0) { t0 = now; popped = 0; } const t = still ? 99 : ((now - t0) / 1000) * 0.82;
  draw(g, s, bg, K, t, { scale: 1080 / 2000 }); $("court").classList.add("on");
  if (sound && !still) { const due = s.shots.filter((q) => q.t0 <= t && (q.n || q.a[2] === 0)); if (due.length > popped) pop(Boolean(due[due.length - 1].n)); popped = due.length; }
  if (t > s.end + 2.2 && !still) t0 = 0;
}
async function show(i, by) {
  at = (i + CARDS.length) % CARDS.length; const c = CARDS[at]; t0 = 0; $("court").classList.remove("on"); $("still").src = `${c.id}.jpg`; $("still").alt = c.alt; $("name").textContent = c.name; $("say").textContent = c.say;
  [...$("five").children].forEach((b, k) => b.setAttribute("aria-pressed", String(k === at))); if (by) history.replaceState(null, "", `#${c.id}`);
  bgs[c.id] ??= await pic(`court-${c.id}.webp`).catch(() => null); t0 = 0;
}
CARDS.forEach((c, i) => { const b = document.createElement("button"), m = document.createElement("img"); b.type = "button"; m.src = `${c.id}-s.webp`; m.alt = c.name; m.width = 216; m.height = 270; b.append(m); b.addEventListener("click", () => show(i, true)); $("five").append(b); });
let down = null; $("stage").addEventListener("pointerdown", (e) => { if (!e.target.closest("button")) down = [e.clientX, e.clientY]; });
$("stage").addEventListener("pointerup", (e) => { if (!down) return; const dx = e.clientX - down[0], dy = e.clientY - down[1]; down = null; if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.4) show(at + (dx < 0 ? 1 : -1), true); });
$("sound").addEventListener("click", () => { if (sound) { sound.close(); sound = null; } else { sound = new (window.AudioContext || window.webkitAudioContext)(); sound.resume(); t0 = 0; } $("sound").setAttribute("aria-pressed", String(Boolean(sound))); });
new IntersectionObserver((e) => { seen = e[e.length - 1].isIntersecting; }).observe($("stage"));

/* the card: the picture, and a strip of paper under it that says who called it */
const TODAY = new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
let making = 0;
async function make() {
  const no = ++making, c = mine, who = tidy($("who").value), art = await pic(`${c.id}.jpg`); await document.fonts.load("800 90px 'Barlow Condensed'", "A"); await document.fonts.load("500 30px Barlow", "A"); if (no !== making) return;
  const k = document.createElement("canvas"); k.width = 1080; k.height = 1500; const x = k.getContext("2d"); x.drawImage(art, 0, 0, 1080, 1350); x.fillStyle = "#f4efe3"; x.fillRect(0, 1350, 1080, 150);
  x.fillStyle = "#16231f"; x.textBaseline = "alphabetic"; const line = who ? `${who} called it.` : "Called it."; let z = 88; do { x.font = `800 ${z}px 'Barlow Condensed',sans-serif`; z -= 2; } while (x.measureText(line).width > 690 && z > 40); x.fillText(line, 40, 1455);
  x.font = "500 27px Barlow,sans-serif"; x.textAlign = "right"; x.fillText(`${c.name}, ${CARDS.indexOf(c) + 1} of 5`, 1040, 1414); x.fillText(TODAY, 1040, 1450); x.fillStyle = "#586661"; x.fillText("officenoun.xyz/poach", 1040, 1484);
  blob = await new Promise((ok) => k.toBlob(ok, "image/jpeg", 0.92)); const old = $("card").src; $("card").src = URL.createObjectURL(blob); $("card").alt = `${c.name}. ${line} ${c.alt}`; if (old.startsWith("blob:")) URL.revokeObjectURL(old);
}
for (const id of ["mine", "ball"]) $(id).addEventListener("click", async () => { mine = CARDS[at]; $("yours").hidden = false; await make().catch(() => {}); $("yours").scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" }); });
let wait; $("who").addEventListener("input", () => { clearTimeout(wait); wait = setTimeout(() => make().catch(() => {}), 250); });
$("who").addEventListener("keydown", (e) => { if (e.key === "Enter") $("who").blur(); });
$("save").addEventListener("click", async () => {
  if (!blob) return; const f = new File([blob], `mine-${mine.id}.jpg`, { type: "image/jpeg" });
  if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); $("told").textContent = "There you go."; return; } catch (e) { if (e.name === "AbortError") return; } }
  if (/iPhone|iPad|Android/i.test(navigator.userAgent)) { $("told").textContent = "Press and hold the card, then save it to your photos."; return; }
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); $("told").textContent = "It’s in your downloads.";
});

/* the wall is a room on PointCast's public board */
async function post(name, body) {
  const r = await fetch(BOARD, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "append", to: ROOM, from: { name, kind: "human" }, kind: "note", body }) }), j = await r.json().catch(() => ({}));
  if (r.status === 429) throw new Error("There’s a line. Give it a few minutes and try again."); if (!r.ok || !(j.message?.seq > 0)) throw new Error("That didn’t go up. Try again in a minute."); return j.message;
}
let board = [], own = [], me = "", heard = null;
async function look() {
  try { const r = await fetch(`${BOARD}?to=${encodeURIComponent(ROOM)}&limit=200`); board = (await r.json()).messages ?? []; } catch { /* show what we've got */ }
  hang();
}
function hang() {
  const list = wall([...board, ...own.filter((o) => !board.some((m) => m?.id === o.id))]); if (!K) return; $("nobody").hidden = list.length > 0;
  $("wall").replaceChildren(...list.slice(-40).reverse().map((w) => {
    const li = document.createElement("li"), c = document.createElement("canvas"), s = document.createElement("span"); c.width = c.height = 34; c.style.setProperty("--c", TINT[w.card.id]); c.getContext("2d").drawImage(K[w.card.who].rim, 0, 1); s.textContent = w.card.name; li.append(c, w.name, s);
    if (w.say) { const q = document.createElement("q"); q.textContent = w.say; if (heard && !heard.has(w.said)) q.className = "new"; li.prepend(q); } return li;
  }));
  const fresh = heard && list.some((w) => w.say && !heard.has(w.said)); heard = new Set([...(heard ?? []), ...list.map((w) => w.said).filter(Boolean)]); if (fresh && sound) pop(true);
}
$("up").addEventListener("click", async () => {
  const who = tidy($("who").value); if (!who) { $("upsaid").textContent = "Put a name on the card first. A nickname’s fine."; $("who").focus(); return; }
  $("up").disabled = true; $("upsaid").textContent = "Going up."; try { own.push(await post(who, called(mine))); me = who; hang(); $("upsaid").textContent = "You’re up. Scroll down and say something."; $("talk").hidden = false; } catch (e) { $("upsaid").textContent = e.message; $("up").disabled = false; }
});
for (const say of CALLS) { const b = document.createElement("button"); b.type = "button"; b.textContent = say; b.addEventListener("click", async () => {
  const all = [...$("calls").children]; all.forEach((x) => { x.disabled = true; }); try { own.push(await post(me, say)); hang(); $("talked").textContent = "Everybody on this page can see that."; } catch (e) { $("talked").textContent = e.message; } setTimeout(() => all.forEach((x) => { x.disabled = false; }), 1500);
}); $("calls").append(b); }
$("send").addEventListener("submit", async (e) => {
  e.preventDefault(); const a = $("tz").value.trim(), b = e.submitter ?? $("send").querySelector("button"); if (!isAddress(a)) { $("sent").textContent = "That doesn’t look like a Tezos address. It starts with tz and it’s 36 characters long."; return; }
  b.disabled = true; $("sent").textContent = "Sending it over."; try { await post("somebody at the court", `Please send ${(mine ?? CARDS[at]).name} to ${a}`); $("sent").textContent = `Got it. ${(mine ?? CARDS[at]).name} will turn up in that wallet, and we do these by hand, so give it a day.`; } catch (x) { $("sent").textContent = x.message; b.disabled = false; }
});
for (const l of LINKS) { const li = document.createElement("li"), a = document.createElement("a"); a.href = l.url; a.textContent = l.name; li.append(a, ` ${l.say}`); $("links").append(li); }
/* on its early address, the code has to send people to the page that's really there */
if (location.hostname.endsWith(".pages.dev")) { const c = $("code").querySelector("img"); c.src = "code-early.svg"; c.alt = "A code that opens this page"; $("code").querySelector("p").textContent = "Scan it."; }
$("scan").addEventListener("click", () => $("code").showModal()); $("shut").addEventListener("click", () => $("code").close()); $("code").addEventListener("click", (e) => { if (e.target === $("code")) $("code").close(); });

show(at); setFace("800 168px 'Barlow Condensed',sans-serif");
pic("nouns.png").then((i) => { K = kit(i); look(); let near = false, tick = 0; new IntersectionObserver((e) => { near = e[e.length - 1].isIntersecting; if (near) look(); }).observe($("people")); setInterval(() => { if (!document.hidden && (near || ++tick % 5 === 0)) look(); }, 6000); requestAnimationFrame(frame); });
document.fonts.load("800 168px 'Barlow Condensed'", "1");
