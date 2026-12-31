/* roll the credits on your year */
import { load, layout, draw } from "./cinema.js";
import { JOBS, OURS, MOST, JOB, WHO, HEAVY, ROOM, API, CLOSES, tidy, clean, items, link, open, why, words, post } from "./roll.js";
import { wake, play, hush } from "./sound.js";
const $ = (id) => document.getElementById(id), el = (t, text, at = {}) => { const e = document.createElement(t); if (text) e.textContent = text; for (const [k, v] of Object.entries(at)) e.setAttribute(k, v); return e; }, cl = (v) => Math.min(1, Math.max(0, v)), ease = (k) => { k = cl(k); return k * k * (3 - 2 * k); };
const still = matchMedia("(prefers-reduced-motion:reduce)"), KEEP = "end-credits-2026", sends = /(^|\.)officenoun\.xyz$/.test(location.hostname), cv = $("cinema"), c = cv.getContext("2d");
let guest = open(location.hash), on = null, W = 0, H = 0, R = null, showing = guest || { from: "", lines: OURS }, seen = true, last = 0;

/* ---- the screen ---- */
const V = .15, HOLD = 1.4;
function set(show) { showing = show; size(); }
function size() {
  const b = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); W = Math.round(b.width * d); H = Math.round(b.height * d); if (!W) return; cv.width = W; cv.height = H; const P = draw(c, W, H, { t: 0, lights: 1 }), rw = Math.min(P.w * .93, P.h * (W > H ? 1.5 : 1.02));
  R = layout(c, items(showing.lines, showing.from), rw); const a = R.out[0], z = R.out.at(-1), mid = P.h * .5; R.y0 = a.y - a.z * .3 + rw * .044 - mid; R.y1 = z.y - rw * .085 - mid; R.v = rw * V; R.long = HOLD + (R.y1 - R.y0) / R.v + .5; R.end = R.long + 1.9; R.P = P; frame(performance.now());
}
const gone = (t) => { const s = t - HOLD, a = .5, d = R.y1 - R.y0, v = R.v, b = v * a / 2, full = Math.max(0, (d - 2 * b) / v); if (s <= 0) return 0; if (s < a) return v * s * s / (2 * a); if (s < a + full) return b + v * (s - a); const z = Math.min(a, s - a - full); return b + v * full + v * z - v * z * z / (2 * a); };
const nice = () => { const w = R.out.filter((o) => o.who), t = (o) => HOLD + .25 + Math.max(0, o.y - R.y0 - R.P.h * .6) / R.v; return w.length ? [[t(w[0]), .55, 1.6], ...(w.length > 3 ? [[t(w.at(-1)), .5, 1.5]] : []), [R.long - .3, 1, 3.6]] : [[R.long - .3, 1, 3.6]]; };
function frame(now) {
  const t = now / 1000; if (!R) return; if (!on) { draw(c, W, H, { roll: R, y: R.y0, t: still.matches ? 0 : t, lights: 1 }); return; }
  const s = (now - on.at) / 1000, k = Math.max(0, ...on.claps.map(([a, g, d]) => g * cl((s - a) / .25) * cl((a + d - s) / .8))), up = ease((s - R.long) / 1.2); draw(c, W, H, { roll: R, y: R.y0 + gone(s), t, clap: k, lights: Math.max(1 - ease(s / 1.2), up * .8) }); if (s > R.end + 1.6) over();
}
function loop(now) { requestAnimationFrame(loop); if (!seen || (!on && (still.matches || now - last < 70))) return; last = now; frame(now); }
function roll(show) { if (show) set(show); wake(); const claps = nice(); on = { at: performance.now(), claps }; play(R.end + 1.4, claps); document.body.dataset.on = "yes"; $("over").hidden = true; $("stage").scrollIntoView({ behavior: still.matches ? "auto" : "smooth", block: "start" }); }
function over() { on = null; hush(); delete document.body.dataset.on; const mine = showing === guest; $("over").hidden = false; $("again").textContent = "Roll them again"; if (mine) { $("hello").textContent = guest.from ? `That’s from ${guest.from}.` : "That’s for you."; $("yours").hidden = false; } frame(performance.now()); }

/* ---- whose names ---- */
const rows = $("rows"); function row(job = "", who = "") { if (rows.children.length >= MOST) return null; const n = rows.children.length, o = OURS[n % OURS.length], li = el("li"), a = el("input", "", { type: "text", maxlength: JOB, placeholder: o.job, "aria-label": "What they did", autocapitalize: "none", enterkeyhint: "next" }), b = el("input", "", { type: "text", maxlength: WHO, placeholder: o.who, "aria-label": "Who it was", autocapitalize: "words", enterkeyhint: "next" }); a.value = job; b.value = who; li.append(a, b); rows.append(li); $("more").hidden = rows.children.length >= MOST; return li; }
const read = () => tidy([...rows.children].map((li) => ({ job: li.children[0].value, who: li.children[1].value }))), from = () => clean($("from").value, WHO), tell = (...x) => { $("told").replaceChildren(...x); $("told").hidden = !x[0]; };
const keep = () => { try { localStorage.setItem(KEEP, JSON.stringify({ from: from(), lines: read() })); } catch { /* it's only so they're there tomorrow */ } };
function got() { const l = read(); if (!l.length) { tell("Put somebody’s name in first. One’s plenty."); rows.querySelector("li input:nth-child(2)").focus(); return null; } const t = l.map((x) => x.job + " " + x.who).join(" "); if (HEAVY.test(t)) { tell("If that one’s not a joke, please talk to somebody today. In the US you can call or text ", el("a", "988", { href: "tel:988" }), ", any time. Anywhere else, ", el("a", "findahelpline.com", { href: "https://findahelpline.com", rel: "noopener" }), " has a number near you."); return null; } tell(); keep(); return l; }
let k0 = null; try { k0 = JSON.parse(localStorage.getItem(KEEP) || "null"); } catch { /* fine */ } const had = tidy(k0 && Array.isArray(k0.lines) ? k0.lines : []); if (k0) $("from").value = clean(k0.from, WHO); for (const l of had) row(l.job, l.who); while (rows.children.length < 3) row();
$("more").addEventListener("click", () => row()?.children[0].focus()); rows.addEventListener("input", keep); $("from").addEventListener("input", keep);
for (const j of JOBS) { const b = el("button", j, { type: "button", class: "job" }); b.addEventListener("click", () => { let li = [...rows.children].find((r) => !r.children[0].value && !r.children[1].value) || row(); if (!li) { tell("That’s twelve. It’s a long film already."); return; } li.children[0].value = j; li.children[1].focus(); }); $("jobs").append(b); }
$("form").addEventListener("submit", (e) => { e.preventDefault(); document.activeElement?.blur?.(); const l = got(); if (l) roll({ from: from(), lines: l }); });
async function share(data, url) { if (matchMedia("(pointer:coarse)").matches && navigator.share) { try { await navigator.share(data); return true; } catch (x) { if (x.name === "AbortError") return true; } } if (!url) return false; try { await navigator.clipboard.writeText(url); tell("Copied. Send it to whoever’s in it."); } catch { tell(url); } return true; }
$("send").addEventListener("click", () => { const l = got(); if (l) { const u = link(l, from()); share({ text: "you’re in the credits.", url: u }, u); } });
$("x").addEventListener("click", (e) => { const l = got(); if (!l) { e.preventDefault(); return; } $("x").href = post(l, from()); });
function picture(l) { const p = el("canvas", "", { width: 1080, height: 1350 }), g = p.getContext("2d"), P = draw(g, 1080, 1350, { t: 1, lights: 1 }); let rw = 1000, r; do { r = layout(g, [{ k: "title", t: "2026", z: 21, s: from() ? `starring ${from()}` : "the end credits" }, { k: "gap", h: 6 }, ...l.map((x) => ({ k: "line", job: x.job || "with", who: x.who }))], rw); rw *= .95; } while (r.h > P.h * .95 && rw > 240); draw(g, 1080, 1350, { t: 1, lights: 1, roll: r, y: -(P.h - r.h) / 2 - r.W * .01 }); g.textAlign = "right"; g.font = "700 27px Jost"; g.fillStyle = "rgba(255,241,210,.8)"; g.fillText("officenoun.xyz/credits", 1056, 1332); return p; }
$("pic").addEventListener("click", () => { const l = got(); if (!l) return; picture(l).toBlob(async (b) => { const f = new File([b], "end-credits-2026.png", { type: "image/png" }); if (navigator.canShare?.({ files: [f] }) && await share({ files: [f] })) return; const a = el("a", "", { href: URL.createObjectURL(b), download: f.name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); tell("It’s in your downloads."); }, "image/png"); });

/* ---- and in ours, tonight ---- */
if (Date.now() < CLOSES) $("ours").hidden = false;
$("in").addEventListener("click", async () => {
  const l = got(), say = (t) => { $("intold").textContent = t; $("intold").hidden = false; }, b = $("in"); if (!l) { say("Put somebody’s name in first, up there."); return; } const no = why(l, from()); if (no) { say(no); return; } b.disabled = true;
  try { if (sends) { const r = await fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "append", to: ROOM, from: { name: from() || "somebody with a year " + (1000 + Math.floor(Math.random() * 9000)), kind: "human" }, kind: "note", body: words(l, from()) }), signal: AbortSignal.timeout(12000) }); if (r.status === 429) { say("There’s a line. Give it a minute and try again."); b.disabled = false; return; } if (!r.ok) throw new Error(r.status); } b.textContent = "They’re in"; say("They’re in. We’ll read them over, and they roll tonight."); } catch { say("That didn’t go through. Try it once more."); b.disabled = false; }
});

/* ---- places, everybody ---- */
$("again").addEventListener("click", () => roll()); $("yours").addEventListener("click", () => { rows.querySelector("input").focus({ preventScroll: true }); $("form").scrollIntoView({ behavior: "smooth", block: "start" }); });
if (guest) { $("hello").textContent = guest.from ? `${guest.from} put you in the credits.` : "Somebody put you in the credits."; $("again").textContent = "Roll them"; }
await load("./"); set(showing); $("over").hidden = false; requestAnimationFrame(loop); new IntersectionObserver((e) => { seen = e[0].isIntersecting; }).observe(cv);
let rz = 0; addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { if (!on && Math.abs(cv.getBoundingClientRect().width * Math.min(2, devicePixelRatio || 1) - W) > 2) size(); }, 160); }); addEventListener("hashchange", () => { const n = open(location.hash); if (n) { guest = n; on = null; hush(); set(n); $("hello").textContent = n.from ? `${n.from} put you in the credits.` : "Somebody put you in the credits."; $("over").hidden = false; } }); addEventListener("pagehide", hush); document.addEventListener("visibilitychange", () => { if (document.hidden && on) over(); });
