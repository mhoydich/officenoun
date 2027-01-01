/* somebody says something sweet. look at the glasses, or turn round */
import { CARDS, clean, fromHash, says, spot, toHash } from "./cards.js";
import { H, SHORT, W, art, behind, front, needs, ready } from "./scene.js";
const $ = (id) => document.getElementById(id), still = matchMedia("(prefers-reduced-motion: reduce)"), SITE = "https://officenoun.xyz/valentines/", cv = $("sheet"), c = cv.getContext("2d"), pics = {};
let now = 0, round = false, to = "", flip = 0, raf = 0;
const t0 = performance.now(), time = () => (still.matches ? 1.6 : (performance.now() - t0) / 1000), load = (k) => Promise.all(needs(k).map(async (n) => { pics[n] ||= await art(n); }));
const paint = (side = round) => (side ? behind : front)(c, CARDS[now], pics, { t: time(), to, h: SHORT });
/* turning round: it goes thin, and when it comes back it's the other side */
function tick() { raf = 0; const u = (performance.now() - flip) / 130, k = u < 1 ? Math.cos(u * Math.PI / 2) : Math.min(1, Math.sin((u - 1) * Math.PI / 2)); if (flip && u < 2 && !still.matches) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = "#0b1533"; c.fillRect(0, 0, W, SHORT); c.translate(W / 2 * (1 - k), 0); c.scale(Math.max(.004, k), 1); paint(u < 1 ? !round : round); c.restore(); raf = requestAnimationFrame(tick); return; } flip = 0; paint(); }
const go = () => { if (!raf) raf = requestAnimationFrame(tick); };
setInterval(() => { if (!still.matches && !document.hidden && !raf && cv.getBoundingClientRect().bottom > 0 && ["game", "car"].includes(CARDS[now].id) | !round) go(); }, 110);
function label() { const k = CARDS[now]; cv.setAttribute("aria-label", round ? `They’re looking at ${k.sees}` : `They say: ${says(k, to)} In their glasses: ${k.alt}.`); $("turn").textContent = round ? "Turn back around" : "What are they looking at?"; }
async function show(i, { hash = true, up = false } = {}) {
  const n = (i + CARDS.length) % CARDS.length, k = CARDS[n]; now = n; round = false; flip = 0; if (hash) history.replaceState(null, "", toHash(k.id, to)); $("told").textContent = ""; $("linkbox").hidden = true; label(); for (const e of $("cards").children) e.setAttribute("aria-pressed", String(e.dataset.id === k.id)); if (up) $("stage").scrollIntoView({ block: "start", behavior: still.matches ? "auto" : "smooth" });
  await Promise.all([load(k), ready().catch(() => {})]); if (now !== n) return; paint(); load(CARDS[(n + 1) % CARDS.length]).catch(() => {});
}
const turn = () => { round = !round; flip = performance.now(); label(); go(); };
$("turn").onclick = turn; cv.onclick = turn; $("next").onclick = () => show(now + 1);
$("to").oninput = () => { to = clean($("to").value); round = false; flip = 0; label(); history.replaceState(null, "", toHash(CARDS[now].id, to)); go(); }; $("to").onkeydown = (e) => { if (e.key === "Enter") $("to").blur(); };
addEventListener("hashchange", () => { const k = fromHash(location.hash); if (CARDS[now].id !== k.id || to !== k.to) { to = k.to; $("to").value = to; show(spot(k.id), { hash: false }); } });
/* the eight of them, small. they wait until somebody gets that far down */
const seen = "IntersectionObserver" in window ? new IntersectionObserver((l) => l.forEach((x) => { if (x.isIntersecting) { seen.disconnect(); small(); } }), { rootMargin: "500px" }) : null;
async function small() { await ready().catch(() => {}); for (const e of $("cards").children) { const k = CARDS[spot(e.dataset.id)], q = e.firstChild; await load(k).catch(() => {}); const b = document.createElement("canvas"); b.width = W; b.height = SHORT; front(b.getContext("2d"), k, pics, { t: 1.6, h: SHORT }); const x = q.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(b, 0, 0, q.width, q.height); } }
for (const k of CARDS) { const e = document.createElement("button"), q = document.createElement("canvas"); e.type = "button"; e.dataset.id = k.id; e.setAttribute("aria-label", `${k.line} In their glasses: ${k.alt}.`); q.width = 540; q.height = 575; e.append(q); e.onclick = () => show(spot(k.id), { up: true }); $("cards").append(e); }
if (seen) seen.observe($("cards")); else small();
const whole = () => { const e = document.createElement("canvas"); e.width = W; e.height = H; front(e.getContext("2d"), CARDS[now], pics, { t: 1.6, to, h: H }); return e; };
const phone = () => navigator.share && !matchMedia("(pointer: fine)").matches, file = async (e, name) => new File([await new Promise((ok) => e.toBlob(ok, "image/jpeg", .92))], `${name}.jpg`, { type: "image/jpeg" });
$("save").onclick = async () => { const f = await file(whole(), `valentine-${CARDS[now].id}`); if (phone() && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (x) { if (x.name === "AbortError") return; } } const a = document.createElement("a"), u = URL.createObjectURL(f); a.href = u; a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 4000); $("told").textContent = "Saved."; };
$("send").onclick = async () => {
  const k = CARDS[now], text = says(k, to), url = SITE + toHash(k.id, to); if (phone()) { try { const o = { files: [await file(whole(), `valentine-${k.id}`)], text: `${text} ${url}` }; await navigator.share(navigator.canShare?.(o) ? o : { text, url }); return; } catch (x) { if (x.name === "AbortError") return; } }
  try { await navigator.clipboard.writeText(`${text} ${url}`); $("told").textContent = "Copied. Paste it wherever they’ll see it."; } catch { $("linkbox").hidden = false; $("url").value = url; $("url").focus(); $("url").select(); }
};
{ const k = fromHash(location.hash); to = k.to; $("to").value = to; show(spot(k.id), { hash: false }); }
