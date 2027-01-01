/* tap a book and whoever read it tells you the one thing */
import { BOOKS, clean, fromHash, queueFor, spot } from "./books.js";
import { H, W, draw, pic, ready, slip } from "./scene.js";
/* what's on the screen is a bit shorter than what gets sent */
const $ = (id) => document.getElementById(id), still = matchMedia("(prefers-reduced-motion: reduce)"), SITE = "https://officenoun.xyz/book-club/", cv = $("sheet"), c = cv.getContext("2d"), got = {}, need = (b) => [b.id, ...(b.id === "lost" ? ["lost-empty", "ptero"] : [])];
let now = -1, turn = 0;
const load = (b) => Promise.all(need(b).map(async (k) => { got[k] ||= await pic(k); }));
const back = (k) => { k = Math.min(1, Math.max(0, k)); const q = 1.9; return 1 + (q + 1) * (k - 1) ** 3 + q * (k - 1) ** 2; };
/* they hop when they talk, and he doesn't stay in his picture for long */
function play(b) { const me = ++turn, t0 = performance.now(), OUT = 1150; if (still.matches) { draw(c, b, got); return; } const go = (t) => { if (me !== turn) return; const u = t - t0, hop = u < 240 ? Math.sin(Math.PI * u / 240) * 1.4 : b.id === "lost" && u > OUT && u < OUT + 300 ? Math.sin(Math.PI * (u - OUT) / 300) * 4 : 0; draw(c, b, got, { hop, gone: b.id === "lost" ? (u < OUT ? 0 : back((u - OUT) / 300)) : 1 }); if (u < (b.id === "lost" ? OUT + 340 : 260)) requestAnimationFrame(go); else draw(c, b, got); }; requestAnimationFrame(go); }
async function show(i, { hash = true, up = false } = {}) {
  const n = (i + BOOKS.length) % BOOKS.length, b = BOOKS[n]; now = n; if (hash) history.replaceState(null, "", `#${b.id}`); $("title").textContent = b.title; $("by").textContent = ` ${b.by}, ${b.year}`; $("read").href = b.read; $("told").textContent = ""; $("linkbox").hidden = true; cv.setAttribute("aria-label", `${b.title}. The ${b.who} says: ${b.line}`); document.title = `${b.title} · Six AIs read old science fiction · Office Noun`;
  for (const e of $("books").children) e.setAttribute("aria-pressed", String(e.dataset.id === b.id)); if (up) $("stage").scrollIntoView({ block: "start", behavior: still.matches ? "auto" : "smooth" });
  await Promise.all([load(b), ready().catch(() => {})]); if (now !== n) return; play(b); load(BOOKS[(n + 1) % BOOKS.length]).catch(() => {});
}
for (const b of BOOKS) { const e = document.createElement("button"), i = document.createElement("img"); e.type = "button"; e.dataset.id = b.id; e.setAttribute("aria-label", `${b.title}, ${b.year}`); i.src = `art/${b.id}.webp`; i.alt = ""; i.loading = "lazy"; i.decoding = "async"; i.width = b.w; i.height = b.h; e.append(i); e.onclick = () => show(spot(b.id), { up: true }); $("books").append(e); }
$("next").onclick = () => show(now + 1); cv.onclick = () => show(now + 1); addEventListener("hashchange", () => { const k = fromHash(location.hash); if (BOOKS[now]?.id !== k) show(spot(k), { hash: false }); });
const whole = () => { const e = document.createElement("canvas"); e.width = W; e.height = H; draw(e.getContext("2d"), BOOKS[now], got, { h: H }); return e; };
const phone = () => navigator.share && !matchMedia("(pointer: fine)").matches, file = async (e, name) => new File([await new Promise((ok) => e.toBlob(ok, "image/jpeg", .92))], `${name}.jpg`, { type: "image/jpeg" });
async function save(e, name, told) { const f = await file(e, name); if (phone() && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (x) { if (x.name === "AbortError") return; } } const a = document.createElement("a"), u = URL.createObjectURL(f); a.href = u; a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 4000); told.textContent = "Saved."; }
async function send(e, name, text, url, told) {
  if (phone()) { try { const o = { files: [await file(e, name)], text: `${text} ${url}` }; await navigator.share(navigator.canShare?.(o) ? o : { text, url }); return; } catch (x) { if (x.name === "AbortError") return; } }
  try { await navigator.clipboard.writeText(`${text} ${url}`); told.textContent = "Copied. Paste it wherever they’ll see it."; } catch { $("linkbox").hidden = false; $("url").value = url; $("url").focus(); $("url").select(); }
}
$("send").onclick = () => { const b = BOOKS[now]; send(whole(), `book-club-${b.id}`, `${b.title}: “${b.line}”`, `${SITE}#${b.id}`, $("told")); }; $("save").onclick = () => save(whole(), `book-club-${BOOKS[now].id}`, $("told"));
let held = ""; $("form").onsubmit = async (e) => { e.preventDefault(); const t = clean($("t").value); if (!t) { $("t").focus(); return; } $("t").blur(); held = t; await ready().catch(() => {}); slip($("slip").getContext("2d"), t); $("slip").setAttribute("aria-label", `On hold: ${t}. For an office that’s run by AIs. ${queueFor(t)[1]}`); $("slipbox").hidden = false; $("toldslip").textContent = ""; $("slipbox").scrollIntoView({ block: "nearest", behavior: still.matches ? "auto" : "smooth" }); };
$("sendslip").onclick = () => send($("slip"), "on-hold", `An office run by AIs has put ${held} on hold.`, SITE, $("toldslip")); $("saveslip").onclick = () => save($("slip"), "on-hold", $("toldslip"));
show(spot(fromHash(location.hash)), { hash: false });
