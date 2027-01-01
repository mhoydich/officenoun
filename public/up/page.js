import { TUNES, WHO, YOU, has, times, under } from "./tune.js";
import * as snd from "./sound.js";
import { GH, GW, inside, outside } from "./scene.js";
const $ = (id) => document.getElementById(id), still = matchMedia("(prefers-reduced-motion:reduce)").matches, cv = $("view"), c = cv.getContext("2d"), T = () => performance.now() / 1000;
const st = { at: WHO.map(() => Infinity), hit: WHO.map(() => -9), next: -1, sky: [], notes: [], party: -99, woke: -1 };
let mode = "in", since = 0, tune = TUNES[0], i = 0, band = 0, nudges = 0;
const say = (s) => { $("said").textContent = s; }, later = (ms, f) => setTimeout(f, ms), pan = (w) => (WHO[w].c - 1.5) / 1.5 * .7;
/* somebody plays their one note */
const ring = (w, g = 1, wait = 0, show = true) => { if (w < 0) return; snd.hit(WHO[w].note, { g, wait, pan: pan(w) }); later(wait * 1000, () => { st.hit[w] = T(); if (show) { st.notes.push([w, T()]); if (st.notes.length > 24) st.notes.shift(); } }); };
const play = (n, wait = 0, full = false) => { ring(has(n.note), 1, wait); n.low.forEach((l) => ring(has(l), full ? .46 : .26, wait, false)); };
const upNext = () => { st.next = band || i >= tune.notes.length ? -1 : has(tune.notes[i].note); };
const hush = () => { clearInterval(band); band = 0; $("listen").setAttribute("aria-pressed", "false"); upNext(); };
const cheer = (g = 1) => { const t = T(); snd.cheer(g); st.party = t; st.sky = [0, .35, .8, 1.3, 1.7, 2.3].map((x) => t + x); WHO.forEach((w, k) => { if (k !== YOU) for (let n = 0; n < 3; n++) later(120 + Math.random() * 1700, () => ring(k, .16, 0, false)); }); };
/* all of them, by themselves */
const together = (done) => {
  hush(); const at = times(tune), t0 = T() + .15; let k = 0; $("listen").setAttribute("aria-pressed", "true");
  band = setInterval(() => { while (k < at.length && at[k] + t0 < T() + .2) { play(tune.notes[k], Math.max(0, at[k] + t0 - T()), true); k++; } if (k >= at.length && T() > t0 + at[at.length - 1] + 1.1) { hush(); done(); } }, 50); st.next = -1;
};
const ny = (d = new Date()) => (d.getMonth() === 11 && d.getDate() === 31) || (d.getMonth() === 0 && d.getDate() < 3);
const last = () => { i = 0; cheer(1); say(`${ny() ? "Happy new year. " : ""}Somebody always knows how it goes.`); upNext(); };
/* your glass. whoever's got the next note plays it */
const tap = (quiet = false) => {
  st.hit[YOU] = T(); if (!quiet) snd.glass(); if (band) return; play(tune.notes[i]); i++; upNext();
  if (i === 1) say("Keep going."); if (i >= tune.notes.length) { st.next = -1; i = tune.notes.length - 1; const mine = tune; band = -1; say("That’s it. They want to do it all together."); later(900, () => cheer(.7)); later(2500, () => { if (band === -1 && tune === mine) { i = 0; together(last); } }); }
};
const open = () => {
  if (mode !== "in") return; snd.wake(); snd.open(); mode = "opening"; since = T(); $("go").disabled = true;
  later(still ? 60 : 720, () => {
    mode = "up"; const t = T(); st.at[YOU] = t; const order = WHO.map((_, k) => k).filter((k) => k !== YOU).sort((a, b) => ((a * 7 + 3) % 19) - ((b * 7 + 3) % 19)); order.forEach((k, n) => { const d = .35 + n * .11; st.at[k] = t + d; later(d * 1000 + 120, () => ring(k, .3, 0, false)); }); snd.cheer(.35, .5);
    $("top").textContent = "There’s always somebody up."; cv.setAttribute("aria-label", "The front of an apartment building at night. There’s a Noun in every window with a pot and a wooden spoon, except for one, who’s asleep. Each window plays one note."); $("go").textContent = "Tap your glass"; $("go").disabled = false; $("more").hidden = false; say("They’ve each got a pot, and they’re waiting for you."); upNext();
  });
};
/* a finger counts when it lands, so you can keep time. a keyboard counts when it clicks */ let down = -9;
$("go").addEventListener("pointerdown", () => { if (mode === "up") { down = T(); snd.wake(); tap(); } });
$("go").addEventListener("click", () => { if (mode === "in") open(); else if (mode === "up" && T() - down > .9) tap(); });
$("listen").addEventListener("click", () => { snd.wake(); if (band) { hush(); say("All right. Your turn."); i = 0; upNext(); } else { i = 0; say(`${tune.name}, all of them.`); together(last); } });
document.querySelectorAll("[data-tune]").forEach((b) => b.addEventListener("click", () => { snd.wake(); tune = TUNES.find((t) => t.id === b.dataset.tune); i = 0; hush(); document.querySelectorAll("[data-tune]").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); say(`${tune.name}: ${tune.when}. Start them off.`); }));
cv.addEventListener("click", () => { snd.wake(); if (mode === "in") open(); });
cv.addEventListener("pointerdown", (e) => {
  if (mode !== "up") return; snd.wake(); const b = cv.getBoundingClientRect(), w = under((e.clientX - b.left) / b.width * GW, (e.clientY - b.top) / b.height * GH);
  if (w === "asleep") { nudges++; if (nudges % 3) say(nudges % 3 === 1 ? "He’s asleep." : "He’s still asleep."); else { st.woke = T() + 1.8; say(`He says ${ny() ? "happy new year" : "good night"}. He’s gone back to sleep.`); } return; }
  if (w === null || w < 0) return; if (w === YOU) return tap(); if (!band && tune.notes[i].note === WHO[w].note) return tap(true); ring(w);
});
$("send").addEventListener("click", async () => { const url = "https://officenoun.xyz/up/"; try { if (navigator.share) { await navigator.share({ title: "On your own at midnight? Open the window.", url }); return; } } catch (e) { if (e?.name === "AbortError") return; } try { await navigator.clipboard.writeText(url); say("Copied. Send it to somebody who’s on their own."); } catch { say("It’s officenoun.xyz/up"); } });
/* draw it, a bit less often when nothing's going on */
let S = 4, drawn = 0; const fit = () => { S = Math.min(8, Math.max(2, Math.round(cv.clientWidth * (devicePixelRatio || 1) / GW))); if (cv.width !== GW * S) { cv.width = GW * S; cv.height = GH * S; } };
const frame = () => { const t = T(); if (!document.hidden && t - drawn > (mode === "in" ? .06 : .028)) { drawn = t; if (mode === "up") outside(c, S, t, st, still); else inside(c, S, t, mode === "opening" ? Math.min(1, (t - since) / .5) : 0, new Date(), still); } requestAnimationFrame(frame); };
addEventListener("resize", fit); fit(); frame(); document.documentElement.dataset.ready = "1";
