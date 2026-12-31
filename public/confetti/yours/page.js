import { scene, LAST } from "./scene.js";
import { pieces, verdict, tidy, right, size } from "./rules.js";
const $ = (id) => document.getElementById(id), c = $("street").getContext("2d"), still = matchMedia("(prefers-reduced-motion: reduce)"), HOME = "https://officenoun.xyz/confetti/yours/";
const SAY = { ask: "A street full of confetti at midnight. A Noun with a trash can for a head has chalked off a piece of the sidewalk with four cones. He says: which bit’s yours?", none: "The same street. He’s sweeping it by himself. He says: go home.", ours: "The same street. He’s sweeping it by himself. He says: i know." };
let now = { what: "ask", big: "", hm: [12, 0] }, words = "", t0 = null, seen = true, turn = 0;
const paint = (T) => scene(c, now.what, now.big, T, now.hm);
function tick(ms) { if (t0 === null) t0 = ms; if (!still.matches && seen) paint(((ms - t0) / 1000) % LAST); requestAnimationFrame(tick); }
/* what the clock over the street says when you're finished */
const finish = (s) => { const m = Math.round(s / 60); return m >= 1440 ? [12, 0] : [Math.floor(m / 60) % 12 || 12, m % 60]; };
function show(v) {
  $("out").classList.add("on"); $("title").textContent = v.title; $("one").textContent = v.lines[0]; $("two").textContent = v.lines[1] || ""; $("two").hidden = !v.lines[1]; $("keep").hidden = v.kind !== "yours" && v.kind !== "none";
  const big = v.kind === "yours" ? size(v.ft).replace("square feet", "sq ft").replace("square foot", "sq ft").replace("one sq ft", "1 sq ft").replace(/square inch(es)?/, "sq in") : ""; now = v.kind === "yours" ? { what: "yours", big, hm: finish(v.secs) } : { what: v.kind === "none" ? "none" : v.kind === "ours" ? "ours" : "ask", big: "", hm: [12, 0] };
  $("street").setAttribute("aria-label", v.kind === "yours" ? `The same street, with a sign in the piece he’s chalked off. It says ${big}. He’s holding a new broom with a gold bow on it. He says: here’s your broom.` : SAY[now.what]);
  words = v.kind === "yours" ? `${size(v.ft)} of the street’s mine to sweep.` : "none of the street’s mine to sweep. i can go home."; if (still.matches) paint(5);
}
$("form").addEventListener("submit", async (e) => {
  e.preventDefault(); const who = tidy($("who").value), mine = ++turn; if (!right(who)) { show({ kind: "wrong", title: "That’s not one.", lines: ["It should be a Solana address: 32 to 44 letters and numbers, with no spaces."] }); $("who").focus(); return; }
  show({ kind: "wrong", title: "He’s pacing it out.", lines: ["It takes a few seconds."] });
  try { const n = await pieces(who), v = await verdict(who, n); if (mine === turn) show(v); } catch { if (mine === turn) show({ kind: "wrong", title: "Nobody’s answering.", lines: ["We couldn’t read Solana just now. Try again in a minute."] }); }
});
const file = () => new Promise((ok) => { paint(5); $("street").toBlob(ok, "image/png"); });
$("save").addEventListener("click", async () => { const a = document.createElement("a"); a.href = URL.createObjectURL(await file()); a.download = "my-bit-of-the-street.png"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); });
$("share").addEventListener("click", async () => {
  const png = new File([await file()], "my-bit-of-the-street.png", { type: "image/png" }), all = { text: `${words} ${HOME}`, files: [png] }; try { if (navigator.canShare?.(all)) return await navigator.share(all); if (navigator.share) return await navigator.share({ text: words, url: HOME }); await navigator.clipboard.writeText(`${words} ${HOME}`); $("share").textContent = "Copied"; setTimeout(() => { $("share").textContent = "Send it to somebody"; }, 1800); } catch { /* they changed their mind */ }
});
new IntersectionObserver((a) => { seen = a[0].isIntersecting; }).observe($("street")); still.addEventListener("change", () => { t0 = null; if (still.matches) paint(5); });
await Promise.allSettled([document.fonts.load("700 60px Jost"), document.fonts.load("500 40px Jost")]); if (still.matches) paint(5); requestAnimationFrame(tick); document.documentElement.dataset.ready = "1";
