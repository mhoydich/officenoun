/* A four-note bookmark for a job, local to this browser. It never reads a badge or grants access. */
import { jobs } from "../../open/arrival.js";

const KEY = "officenoun.desk-tune.v1";
const pitches = [261.63, 329.63, 392, 440];
const labels = ["do", "mi", "sol", "la"];
export function readTune(raw) {
  try {
    const saved = JSON.parse(raw);
    if (jobs.includes(saved?.job) && typeof saved.notes === "string" && /^[1-4]{4}$/.test(saved.notes)) {
      return { job: saved.job, notes: saved.notes };
    }
  } catch { /* ignore a broken preference */ }
  return null;
}

export function setupKnock(job, choose) {
  const $ = id => document.getElementById(id);
  let saved = null, tune = "", audio = null, sound = false;
  try { saved = readTune(localStorage.getItem(KEY)); } catch { /* optional */ }

  function play(note) {
    if (!sound) return;
    try {
      audio ??= new AudioContext();
      if (audio.state === "suspended") audio.resume().catch(() => {});
      const osc = audio.createOscillator(), envelope = audio.createGain(), t = audio.currentTime;
      osc.frequency.value = pitches[Number(note) - 1];
      envelope.gain.setValueAtTime(0, t);
      envelope.gain.linearRampToValueAtTime(.1, t + .01);
      envelope.gain.exponentialRampToValueAtTime(.001, t + .35);
      osc.connect(envelope).connect(audio.destination);
      osc.start(t); osc.stop(t + .36);
    } catch { $("sound").textContent = "sound unavailable"; $("sound").disabled = true; sound = false; }
  }
  function draw(message) {
    $("notes").textContent = [...tune.padEnd(4, "-")].map(n => labels[Number(n) - 1] || "–").join(" · ");
    $("save-knock").hidden = tune.length !== 4 || !job.value || saved?.notes === tune;
    $("save-knock").textContent = (saved ? "replace tune for " : "remember tune for ") + job.value;
    $("forget-knock").hidden = !saved;
    $("knock-msg").textContent = message ?? (saved ? "your tune is saved. play it to bring back your job." : job.value ? "your tune will open " + job.value + "." : "choose a job above to save a tune.");
  }
  for (const key of $("keys").querySelectorAll("button")) key.addEventListener("click", () => {
    if (tune.length === 4) tune = "";
    play(key.dataset.note);
    tune += key.dataset.note;
    if (tune.length === 4 && saved) {
      if (tune !== saved.notes) return draw("that’s a different tune. try again or save this one.");
      choose(saved.job);
      draw("that’s your knock. " + saved.job + " is ready above.");
      $("enter").focus();
    } else draw();
  });
  $("reset").onclick = () => { tune = ""; draw(); };
  $("sound").onclick = () => {
    sound = !sound;
    $("sound").textContent = sound ? "sound on" : "sound off";
    $("sound").setAttribute("aria-pressed", String(sound));
  };
  $("save-knock").onclick = () => {
    const next = readTune(JSON.stringify({ job: job.value, notes: tune }));
    if (!next) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
      saved = next; tune = "";
      draw("saved here. play it again to bring back " + saved.job + ".");
    } catch { draw("this browser couldn’t save a tune. you can still choose a job."); }
  };
  $("forget-knock").onclick = () => {
    try {
      localStorage.removeItem(KEY);
      saved = null; tune = "";
      draw("tune removed.");
    } catch { draw("this browser couldn’t remove the tune."); }
  };
  job.addEventListener("change", () => draw());
  draw();
}
