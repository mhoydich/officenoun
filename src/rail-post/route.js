const route = [
  [
    "Tokyo Metro",
    47,
    119,
    0,
    "06:03",
    "The cat at the bento counter knows the train times by heart.",
    "14334b fff1d5 ee4930 499f9e f6bd54 f9ddac",
  ],
  [
    "Keybored Shop",
    1199,
    1916,
    1,
    "08:16",
    "The space bar sticks. So far it’s held three people and a small dog.",
    "38214e fff2d9 ec437a 64bfcb ffc95b ffc4bb",
  ],
  [
    "Futuristic Farm",
    2485,
    1155,
    3,
    "12:28",
    "Nobody’s quite sure what grows here. We brought a vase.",
    "113f37 fff3cc f26829 60af7a f6c839 c5e2af",
  ],
  [
    "Game (Over) Center",
    31,
    279,
    2,
    "16:32",
    "One more game. The train can go around again.",
    "23204c fff2cc f04839 3676d2 ffc33c 72ced7",
  ],
  [
    "Vintage Cinema",
    38,
    2204,
    4,
    "19:45",
    "Two seats in the back row. One for the hat.",
    "3c152a fff0cf d93229 ae4954 f8b433 ee7047",
  ],
  [
    "Super Terminal",
    4016,
    1114,
    5,
    "23:57",
    "Six minutes to midnight. Enough time for a vending machine dinner.",
    "131f44 fff3d0 f25138 385eae f6b846 243b81",
  ],
].map(([name, id, passenger, mark, time, note, colors], i) => {
  const [ink, paper, red, mid, light, sky] = colors.split(" ").map((v) => "#" + v);
  const dream = id < 100,
    place = dream ? "Dream Street" : "Turf";
  return {
    name,
    id,
    passenger,
    mark,
    time,
    note,
    i,
    place,
    artist: dream ? "Meganeko1991" : "Turf",
    source:
      "https://officenoun.xyz/" +
      (dream ? "dream-street/#no-" + id : "turf/#" + name.toLowerCase().replaceAll(" ", "-")),
    p: { ink, paper, red, mid, light, sky },
  };
});
const two = (n) => ("0" + n).slice(-2),
  pi = Math.PI;
const byId = (id) => document.getElementById(id);
function canvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}
function randomSequence(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
const defaults = (i) => [i, frogs.findIndex((a) => a[0] === route[i].passenger), route[i].mark];

// Codes are portable design recipes. They never include a name or a file path.
function codeFor([n, f, l]) {
  return "ON27-" + two(n + 1) + "-" + frogs[f][0] + "-" + "ABCDEF"[l];
}
function readCode(raw) {
  const v = /^ON27-0([1-6])-([1-9]\d{0,3})-([A-F])$/.exec(String(raw).trim().toUpperCase());
  if (!v) return null;
  const f = frogs.findIndex((row) => row[0] === +v[2]);
  return f < 0 ? null : [+v[1] - 1, f, "ABCDEF".indexOf(v[3])];
}

const home = "https://officenoun.xyz/stamps/603/";
const linkFor = (choice) => home + "#" + codeFor(choice);
function fromMessage(value) {
  const text = value.trim();
  return readCode(text.startsWith(home + "#") ? text.slice(home.length + 1) : text);
}
function bookletChoices(current, album) {
  return route.map((_, n) => (n === current[0] ? current.slice() : album[n] || defaults(n)));
}
