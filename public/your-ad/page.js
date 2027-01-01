/* pick a sign, say what you do, and it's an ad. it can film itself as well, if the browser knows how */
import { END, LONG, MAX, SIGNS, TWO, clean, fromHash, spot, toHash } from "./ad.js";
import { H, W, art, draw, ready } from "./scene.js";
import { jingle } from "./sound.js";
const $ = (id) => document.getElementById(id), still = matchMedia("(prefers-reduced-motion: reduce)"), SITE = "https://officenoun.xyz/your-ad/", cv = $("sheet"), c = cv.getContext("2d"), BOXES = ["one", "two", "name", "where"];
let ad = fromHash(location.hash), pic = null, t0 = 0, rest = 2.2, raf = 0, ac = null, tune = null, src = null, filming = false, loud = false;
const paint = (t) => { if (ad && pic) draw(c, ad, pic, t); }, sign = () => SIGNS[spot(ad.id)];
const label = () => cv.setAttribute("aria-label", `An ad. ${ad.one} ${ad.two} ${ad.name || sign().trade}${ad.where ? `, ${ad.where}` : ""}.`);
const stopSound = () => { try { src?.stop(); } catch { /* it had already stopped */ } src = null; };
function stop(at) { cancelAnimationFrame(raf); raf = 0; t0 = 0; stopSound(); loud = false; rest = at ?? rest; paint(rest); $("play").textContent = "Play it"; }
/* the clock's the music's when there's music, so they can't drift apart */
function run(clock, done) { cancelAnimationFrame(raf); const go = () => { const t = clock(); paint(Math.min(LONG - .01, Math.max(0, t))); if (t < LONG) raf = requestAnimationFrame(go); else { raf = 0; done(); } }; go(); }
async function play(sound) {
  stopSound(); loud = sound; $("play").textContent = sound ? "Stop" : "Play it with music"; await need(); if (sound) { await wake(); src = ac.createBufferSource(); src.buffer = tune; src.connect(ac.destination); const a = ac.currentTime + .06; src.start(a); t0 = 1; run(() => ac.currentTime - a, () => stop(9.2)); return; }
  const a = performance.now(); t0 = 1; run(() => (performance.now() - a) / 1000, () => stop(2.2));
}
/* phones only let sound start from a finger, so this has to be the first thing a press does */
const unlock = () => { if (navigator.audioSession) navigator.audioSession.type = "playback"; ac ||= new (window.AudioContext || window.webkitAudioContext)(); return ac.resume(); };
async function wake() { await unlock(); tune ||= await jingle(ac.sampleRate); }
const need = async () => { const id = ad.id, [p] = await Promise.all([art(id), ready().catch(() => {})]); if (ad.id === id) pic = p; };
function boxes() { const s = sign(); BOXES.forEach((k) => { $(k).value = ad[k]; }); $("one").placeholder = s.one; $("two").placeholder = s.two; for (const e of $("signs").children) e.setAttribute("aria-pressed", String(e.dataset.id === ad.id)); }
async function pick(id, { keep = true, up = false, go = true } = {}) {
  const old = sign(), s = SIGNS[spot(id)]; ad = { ...ad, id: s.id, one: keep && ad.one !== old.one ? ad.one : s.one, two: keep && ad.two !== old.two ? ad.two : s.two }; history.replaceState(null, "", toHash(ad)); boxes(); label(); $("told").textContent = ""; $("linkbox").hidden = true; stop(2.2); if (up) $("stage").scrollIntoView({ block: "center", behavior: still.matches ? "auto" : "smooth" }); await need(); if (ad.id !== s.id) return; if (go && !still.matches) play(false); else paint(2.2);
}
const press = () => { if (!filming) { if (t0 && loud) stop(2.2); else { unlock(); play(true); } } }; $("play").onclick = press; cv.onclick = press; $("another").onclick = () => pick(SIGNS[(spot(ad.id) + 1) % SIGNS.length].id);
for (const k of BOXES) { $(k).maxLength = MAX[k]; $(k).oninput = () => { const s = sign(), v = clean($(k).value, MAX[k]); ad[k] = v || (k === "one" ? s.one : k === "two" ? s.two : ""); history.replaceState(null, "", toHash(ad)); label(); stop(k === "one" ? 2.2 : k === "two" ? TWO + 1.4 : END + 2); }; $(k).onfocus = () => { if (!filming && !t0) { rest = k === "one" ? 2.2 : k === "two" ? TWO + 1.4 : END + 2; paint(rest); } }; }
$("form").onsubmit = (e) => { e.preventDefault(); document.activeElement?.blur(); }; $("form").onkeydown = (e) => { if (e.key !== "Enter") return; e.preventDefault(); const i = BOXES.indexOf(e.target.id); if (i >= 0 && i < 3) $(BOXES[i + 1]).focus(); else document.activeElement?.blur(); };
for (const s of SIGNS) { const e = document.createElement("button"), b = document.createElement("span"), i = document.createElement("img"); e.type = "button"; e.dataset.id = s.id; i.src = `art/${s.id}.webp`; i.alt = ""; i.loading = "lazy"; i.decoding = "async"; i.width = s.w; i.height = s.h; b.append(i); e.append(b, s.trade); e.onclick = () => pick(s.id, { up: true }); $("signs").append(e); }
addEventListener("hashchange", () => { const k = fromHash(location.hash); if (toHash(k) === toHash(ad)) return; ad = k; boxes(); pick(k.id); });
/* saving and sending */
const phone = () => navigator.share && !matchMedia("(pointer: fine)").matches, called = () => `${(ad.name || sign().trade).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || "shop"}-ad`;
async function give(f) { if (phone() && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return "Done."; } catch (x) { if (x.name === "AbortError") return ""; } } const a = document.createElement("a"), u = URL.createObjectURL(f); a.href = u; a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 8000); return "Saved."; }
$("picture").onclick = async () => { await need(); const e = document.createElement("canvas"); e.width = W; e.height = H; draw(e.getContext("2d"), ad, pic, rest === 0 ? 2.2 : rest); const b = await new Promise((ok) => e.toBlob(ok, "image/jpeg", .92)); $("told").textContent = await give(new File([b], `${called()}.jpg`, { type: "image/jpeg" })); };
$("send").onclick = async () => { const url = SITE + toHash(ad), text = `${ad.one} ${ad.two}`; if (phone()) { try { await navigator.share({ text, url }); return; } catch (x) { if (x.name === "AbortError") return; } } try { await navigator.clipboard.writeText(url); $("told").textContent = "Copied. It opens on your ad."; } catch { $("linkbox").hidden = false; $("url").value = url; $("url").focus(); $("url").select(); } };
/* filming takes ten seconds, because it's ten seconds long. then it's theirs to save with a tap, which phones want to come from a finger */
const KINDS = ["video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/mp4;codecs=avc1,mp4a.40.2", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm"], kind = window.MediaRecorder && cv.captureStream ? KINDS.find((k) => { try { return MediaRecorder.isTypeSupported(k); } catch { return false; } }) : ""; let done = null;
if (kind) $("film").hidden = false;
const fresh = () => { done = null; if (!filming) $("film").textContent = "Film it"; }; for (const k of BOXES) $(k).addEventListener("input", fresh); for (const e of [$("another"), ...$("signs").children]) e.addEventListener("click", fresh);
$("film").onclick = async () => {
  if (filming) return; if (done) { $("told").textContent = await give(done); return; }
  unlock(); filming = true; const all = [...document.querySelectorAll("#side button,#signs button,#side input")]; all.forEach((e) => { e.disabled = true; }); $("film").textContent = "Filming"; $("told").textContent = "This takes ten seconds, because it’s ten seconds long."; if (cv.getBoundingClientRect().bottom < 80) $("stage").scrollIntoView({ block: "center" });
  try {
    await need(); await wake(); stopSound(); const out = ac.createMediaStreamDestination(), v = cv.captureStream(30), st = new MediaStream([...v.getVideoTracks(), ...out.stream.getAudioTracks()]), rec = new MediaRecorder(st, { mimeType: kind, videoBitsPerSecond: 5e6, audioBitsPerSecond: 128e3 }), bits = [], over = new Promise((ok, no) => { rec.onstop = ok; rec.onerror = (e) => no(e.error || e); }); rec.ondataavailable = (e) => { if (e.data.size) bits.push(e.data); };
    src = ac.createBufferSource(); src.buffer = tune; src.connect(out); src.connect(ac.destination); paint(0); rec.start(1000); const a = ac.currentTime + .05; src.start(a); await new Promise((ok) => run(() => { const t = ac.currentTime - a; $("film").textContent = `Filming: ${Math.max(0, Math.ceil(LONG - t))}`; return t; }, ok)); await new Promise((ok) => setTimeout(ok, 120)); rec.stop(); await over; v.getTracks().forEach((x) => x.stop()); stopSound();
    const type = kind.split(";")[0], b = new Blob(bits, { type }); if (b.size < 2e4) throw new Error("nothing came out"); done = new File([b], `${called()}.${type.endsWith("mp4") ? "mp4" : "webm"}`, { type }); $("film").textContent = "Save the film"; $("told").textContent = "That’s it filmed. It’s yours.";
  } catch { done = null; $("film").textContent = "Film it"; $("told").textContent = "This browser wouldn’t film it. You can still save a picture, or try another browser."; }
  filming = false; all.forEach((e) => { e.disabled = false; }); stop(9.2);
};
document.addEventListener("visibilitychange", () => { if (document.hidden && t0 && !filming) stop(2.2); });
boxes(); label(); need().then(() => (still.matches ? paint(2.2) : play(false)));
