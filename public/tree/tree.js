/* the first tap on a phone says what it is and rings it. the second one goes there. a mouse says it on the way past. */
const cap = document.getElementById("cap"), all = [...document.querySelectorAll(".fir svg a")];
const NOTES = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26];
let finger = false, held = null, ac = null;
function ring(i) {
  try {
    ac ??= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === "suspended") ac.resume();
    const t = ac.currentTime + 0.01, f = 523.25 * 2 ** (NOTES[i % 12] / 12);
    for (const [k, v, s] of [[1, 0.16, 1.7], [2.76, 0.05, 0.7], [5.4, 0.02, 0.3]]) {
      const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f * k; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + s);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + s + 0.05);
    }
  } catch { /* no sound here. it still opens */ }
}
function say(a, link) {
  const [name, ...rest] = a.getAttribute("aria-label").split(". "), b = document.createElement("b"), s = document.createElement("span");
  b.textContent = name; s.textContent = rest.join(". "); cap.replaceChildren(b, s);
  if (link) { const go = document.createElement("a"); go.href = a.getAttribute("href"); go.textContent = "open it"; cap.append(go); }
  for (const x of all) x.classList.toggle("on", x === a);
}
all.forEach((a, i) => {
  a.addEventListener("pointerdown", (e) => { finger = e.pointerType !== "mouse"; });
  a.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") { say(a); if (ac) ring(i); } });
  a.addEventListener("focus", () => { if (!finger) say(a); });
  a.addEventListener("click", (e) => {
    if (finger && held !== a) { e.preventDefault(); held = a; say(a, true); ring(i); }
    finger = false;
  });
});
/* a mouse can't ring anything until somebody's clicked somewhere */
addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse" && !e.target.closest("a") && !ac) ring(0); });
