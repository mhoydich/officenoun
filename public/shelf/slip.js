// A souvenir records the path. Never draw pixels from a visitor's channel.
export async function saveSlip(rows, label) {
  await document.fonts.ready;
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  const step = 158, end = 330 + rows.length * step;
  canvas.height = end + 170;
  const ctx = canvas.getContext("2d");
  const ink = "#182d40", red = "#b33a21";
  function write(words, x, y, size, family, width, color = ink) {
    ctx.font = size + "px " + family;
    ctx.fillStyle = color;
    const chars = Array.from(words || "");
    while (chars.length && ctx.measureText(chars.join("") + "…").width > width) chars.pop();
    ctx.fillText(chars.join("") + (chars.length < Array.from(words || "").length ? "…" : ""), x, y);
  }
  function rule(y) {
    ctx.fillStyle = "#a8b2b4";
    ctx.fillRect(85, y, 910, 2);
  }
  ctx.fillStyle = "#edc578";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#fffdf5";
  ctx.fillRect(40, 40, 1000, canvas.height - 80);
  ctx.fillStyle = ink;
  ctx.fillRect(82, 79, 30, 30);
  write("OFFICE NOUN    /    READING ROOM", 135, 105, 29, "Plex, monospace", 850);
  write("Misfiled.", 83, 220, 102, "Young, Georgia", 780);
  write(label, 88, 284, 30, "Vietnam, Arial", 899, red);
  ctx.save();
  ctx.translate(860, 170);
  ctx.rotate(-0.12);
  ctx.strokeStyle = red;
  ctx.lineWidth = 5;
  ctx.strokeRect(-103, -44, 206, 88);
  ctx.strokeRect(-93, -34, 186, 68);
  write("FILED", -65, 15, 43, "Plex, monospace", 166, red);
  ctx.restore();
  rows.forEach(({ step: number, title, file, credit }, i) => {
    const y = 320 + i * step;
    rule(y);
    write(number, 86, y + 55, 35, "Plex, monospace", 74, red);
    write(file, 180, y + 40, 28, "Plex, monospace", 810, red);
    write(title, 180, y + 94, 42, "Young, Georgia", 810);
    write(credit, 180, y + 132, 24, "Vietnam, Arial", 810);
  });
  rule(end - 10);
  write("OFFICE NOUN    ·    " + new Date().toISOString().slice(0, 10), 86, end + 69, 28, "Plex, monospace", 780);
  for (let x = 847; x < 988; x += 9) {
    ctx.fillStyle = ink;
    ctx.fillRect(x, end + 28, x % 4 + 2, 52);
  }
  const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("Couldn’t make the image. Copy the trail with sources instead.");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "misfiled-trail.png";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

let audio;
export function sound(enabled) {
  if (!enabled) return audio?.suspend();
  audio ??= new AudioContext();
  return audio.resume();
}

export function chime(card, moves, connections = 0) {
  if (audio?.state !== "running") return;
  const seed = Array.from(String(card.id)).reduce((n, char) => n + char.codePointAt(0), moves);
  const notes = [261.63, 293.66, 329.63, 392, 440, 523.25];
  const now = audio.currentTime;
  for (const [i, offset] of [0, 1 + (connections % 4)].entries()) {
    const tone = audio.createOscillator(), level = audio.createGain();
    tone.type = ["Text", "Etching", "Woodcut"].includes(card.type) ? "triangle" : "sine";
    const start = now + .065 * i;
    tone.frequency.value = notes[(seed + offset) % notes.length] * (card.height > card.width ? 1.5 : 1);
    level.gain.setValueAtTime(0, start);
    level.gain.linearRampToValueAtTime(.035, start + .015);
    level.gain.exponentialRampToValueAtTime(.0001, start + .5);
    tone.connect(level).connect(audio.destination);
    tone.start(start);
    tone.stop(start + .52);
  }
}
