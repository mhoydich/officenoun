/* the code, and when strudel says each bit of it happens. one is one time round, and the last two go round every four */
export const CODE = "setcpm(30)\n\ngavel:  s(\"bd*4\")\ncraig:  s(\"~ cp ~ [cp cp]\")\npencil: s(\"hh*8\")\nowl:    note(\"<c3 a2 f2 g2>\")\nmug:    note(`<[c5 e5 g5 e5] [a4 c5 e5 c5]\n               [f4 a4 c5 a4] [g4 b4 d5 b4]>`)";
export const PART = {
  gavel: [[0, .25, "bd", [23,25,26,27]], [.25, .5, "bd", [23,25,26,27]], [.5, .75, "bd", [23,25,26,27]], [.75, 1, "bd", [23,25,26,27]]],
  craig: [[.25, .5, "cp", [43,45]], [.75, .875, "cp", [49,51]], [.875, 1, "cp", [52,54]]],
  pencil: [[0, .125, "hh", [69,71,72,73]], [.125, .25, "hh", [69,71,72,73]], [.25, .375, "hh", [69,71,72,73]], [.375, .5, "hh", [69,71,72,73]], [.5, .625, "hh", [69,71,72,73]], [.625, .75, "hh", [69,71,72,73]], [.75, .875, "hh", [69,71,72,73]], [.875, 1, "hh", [69,71,72,73]]],
  owl: [[0, 1, "c3", [91,93]], [1, 2, "a2", [94,96]], [2, 3, "f2", [97,99]], [3, 4, "g2", [100,102]]],
  mug: [[0, .25, "c5", [122,124]], [.25, .5, "e5", [125,127]], [.5, .75, "g5", [128,130]], [.75, 1, "e5", [131,133]], [1, 1.25, "a4", [136,138]], [1.25, 1.5, "c5", [139,141]], [1.5, 1.75, "e5", [142,144]], [1.75, 2, "c5", [145,147]], [2, 2.25, "f4", [165,167]], [2.25, 2.5, "a4", [168,170]], [2.5, 2.75, "c5", [171,173]], [2.75, 3, "a4", [174,176]], [3, 3.25, "g4", [179,181]], [3.25, 3.5, "b4", [182,184]], [3.5, 3.75, "d5", [185,187]], [3.75, 4, "b4", [188,190]]]
};
export const NAMES = Object.keys(PART), ROUND = { gavel: 1, craig: 1, pencil: 1, owl: 4, mug: 4 }, MAD = Array.from({ length: 16 }, (_, i) => [i / 16, (i + 1) / 16, "cp", "mad"]);
/* what somebody plays in bar b. craig, when he's just been let back in, gets carried away */
export const inBar = (id, b, mad = false) => id === "craig" && mad ? MAD.map(([a, z, v, l]) => [b + a, b + z, v, l]) : PART[id].filter(([a]) => ROUND[id] === 1 || Math.floor(a) === ((b % 4) + 4) % 4).map(([a, z, v, l]) => [b + a - Math.floor(a), b + z - Math.floor(a), v, l]);
/* an underscore in front of a name and they stop. that's how strudel does it */
export const written = (off, cpm = 30, mad = false) => CODE.split("\n").map((l) => { const id = NAMES.find((n) => l.startsWith(`${n}:`)); if (l.startsWith("setcpm")) return `setcpm(${cpm})`; if (id === "craig" && mad && !off.has(id)) return 'craig:  s("cp*16")'; return id && off.has(id) ? `_${l}` : l; }).join("\n");
export const link = (code) => `https://strudel.cc/#${encodeURIComponent(btoa(String.fromCharCode(...new TextEncoder().encode(code))))}`;
const STEP = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }; export const midi = (n) => STEP[n[0]] + 12 * (Number(n[1]) + 1), hertz = (n) => 440 * 2 ** ((midi(n) - 69) / 12);
