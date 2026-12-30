// your out of office. everything happens on this page: what you type isn't sent anywhere. cc0.
import { SIGNS as S } from "./signs.js";
import { monday, real, said, tidy, words as write } from "./words.js";
const $ = (id) => document.getElementById(id), W = 1080, H = 1350, INK = "#13204d", you = { sign: S[0], date: "", name: "", ask: "" }, words = () => write(you);

// ---- the picture -----------------------------------------------------------------------------------------------------
const kept = new Map(), image = (src) => { if (!kept.has(src)) kept.set(src, new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { kept.delete(src); no(new Error("no picture")); }; i.src = src; })); return kept.get(src); };
const big = (s) => image(`signs/${s.id}.webp`), font = (w, px) => `${w} ${px}px Jost, Futura, "Avenir Next", sans-serif`;
const ready = () => Promise.all([image("paper.webp"), big(you.sign), document.fonts?.load(font(700, 40)), document.fonts?.load(font(500, 40))]);
function draw(c, paper, sign, turn = 0) {
  c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(paper, 0, 0, W, H);
  const k = Math.min(900 / sign.naturalWidth, 740 / sign.naturalHeight), w = sign.naturalWidth * k, h = sign.naturalHeight * k, top = 90 + (740 - h) / 2;
  c.save(); c.translate(W / 2, top); c.rotate(turn); c.shadowColor = "rgba(70,45,10,.34)"; c.shadowBlur = 34; c.shadowOffsetY = 18; c.drawImage(sign, -w / 2, 0, w, h); c.restore();
  const line = (t, x, at, weight, px, most = 920, align = "left") => { do c.font = font(weight, px); while (c.measureText(t).width > most && (px -= 2) > 18); c.textAlign = align; c.fillText(t, x, at); };
  const day = said(you.date), name = tidy(you.name, 40), by = you.sign.by; c.fillStyle = INK; c.textBaseline = "alphabetic";
  if (name) line(name, 80, 930, 500, 48);
  line(you.sign.big, 76, name ? 1050 : 1030, 700, 132, 930); line(day ? `back ${day.toLowerCase()}` : "back when i’m back", 80, name ? 1130 : 1115, 500, 58);
  c.globalAlpha = .28; c.fillRect(80, 1216, 920, 3); c.globalAlpha = 1; line(by ? `painted by ${by}, ${you.sign.when}` : `painted ${you.sign.when}`, 80, 1272, 500, 30, 600); line("officenoun.xyz/out", 1000, 1272, 700, 30, 300, "right");
}

let swing = 0, busy = 0; const calm = matchMedia("(prefers-reduced-motion: reduce)");
async function show(push) {
  const mine = ++busy, stage = $("stage"), c = stage.getContext("2d"), day = said(you.date), w = words(), s = you.sign;
  $("subject").textContent = w.subject; $("body").textContent = w.body; $("short").textContent = w.short;
  stage.setAttribute("aria-label", `${s.big} ${day ? "Back " + day : "Back when I’m back"}. The sign is ${s.shows}.`);
  $("who").textContent = `${s.title}, ${s.by ? "painted by " + s.by + ", " : ""}${s.when}`; $("who").href = "https://www.nga.gov/artworks/" + s.nga;
  history.replaceState(null, "", `#${s.id}`);
  let paper, sign; try { [paper, sign] = await ready(); } catch { if (mine === busy) say("The picture didn’t load. The words still work."); return; }
  if (mine !== busy) return; if (push && !calm.matches) swing = performance.now();
  const step = (now) => { if (mine !== busy) return; const t = swing ? Math.max(0, now - swing) / 1000 : 9; draw(c, paper, sign, t < 2.6 ? .085 * Math.exp(-1.7 * t) * Math.cos(t * 5.2) : 0); if (t < 2.6) requestAnimationFrame(step); else swing = 0; }; step(performance.now());
}

// ---- things to press -------------------------------------------------------------------------------------------------
let hush; const say = (t) => { $("said").textContent = t; clearTimeout(hush); hush = setTimeout(() => { $("said").textContent = ""; }, 7000); };
async function copy(text, done) {
  try { await navigator.clipboard.writeText(text); say(done); } catch { const a = document.createElement("textarea"); a.value = text; a.style.cssText = "position:fixed;opacity:0"; document.body.append(a); a.select(); const ok = document.execCommand("copy"); a.remove(); say(ok ? done : "Your browser won’t let us copy. Press and hold the words instead."); }
}
async function save(canvas, name, type) {
  const blob = await new Promise((ok) => canvas.toBlob(ok, type, .92)), f = new File([blob], name, { type });
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); } catch { /* changed their mind */ } return; }
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); say("Saved.");
}
async function picture() { const [paper, sign] = await ready(), c = document.createElement("canvas"); c.width = W; c.height = H; draw(c.getContext("2d"), paper, sign); return c; }
async function little(px = 128) { const i = await big(you.sign), c = document.createElement("canvas"), k = Math.min(px / i.naturalWidth, px / i.naturalHeight), w = i.naturalWidth * k, h = i.naturalHeight * k; c.width = c.height = px; const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(i, (px - w) / 2, (px - h) / 2, w, h); return c; }
const choose = (s, push = true) => { you.sign = s; const r = document.querySelector(`input[name="sign"][value="${s.id}"]`); r.checked = true; show(push); };

S.forEach((s, n) => {
  const l = document.createElement("label"), r = document.createElement("input"), b = document.createElement("i"), i = document.createElement("img"), t = document.createElement("span");
  r.type = "radio"; r.name = "sign"; r.value = s.id; r.addEventListener("change", () => choose(s)); i.src = `signs/small/${s.id}.webp`; i.alt = ""; i.loading = n < 10 ? "eager" : "lazy"; i.decoding = "async"; b.append(i); t.textContent = s.tile; l.append(r, b, t); $("signs").append(l);
  const li = document.createElement("li"), a = document.createElement("a"); a.href = "https://www.nga.gov/artworks/" + s.nga; a.rel = "noopener"; a.textContent = s.title; li.append(a, s.by ? `, ${s.by}, ${s.when}` : `, ${s.when}. We don’t know who painted it.`); $("painters").append(li);
});
$("back").addEventListener("input", () => { you.date = real($("back").value) ? $("back").value : ""; $("unsure").checked = !you.date; show(); });
$("unsure").addEventListener("change", () => { you.date = $("unsure").checked ? "" : monday(); $("back").value = you.date; show(); });
$("name").addEventListener("input", () => { you.name = $("name").value; show(); }); $("ask").addEventListener("input", () => { you.ask = $("ask").value; show(); });
$("stage").addEventListener("click", () => choose(S[(S.indexOf(you.sign) + 1) % S.length]));
$("copy").addEventListener("click", () => copy(words().body, "Copied. Paste it into your email’s automatic reply.")); $("copy-subject").addEventListener("click", () => copy(words().subject, "Copied the subject line.")); $("copy-short").addEventListener("click", () => copy(words().short, "Copied. That one’s for your work chat."));
$("save").addEventListener("click", async () => { try { await save(await picture(), `out-of-office-${you.sign.id}.jpg`, "image/jpeg"); } catch { say("We couldn’t make the picture. Try once more?"); } });
$("tiny").addEventListener("click", async () => { try { await save(await little(), `${you.sign.id}.png`, "image/png"); } catch { say("We couldn’t make the small one. Try once more?"); } });
$("form").addEventListener("submit", (e) => e.preventDefault());

const pick = () => S.find((s) => s.id === location.hash.slice(1)); addEventListener("hashchange", () => { const s = pick(); if (s && s !== you.sign) choose(s); });
you.date = monday(); $("back").value = you.date; choose(pick() || S[0], false);
