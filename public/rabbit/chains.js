/* eight blockchains, fastest at the top. "every" is how many seconds there are between blocks, measured on january 1, 2027. the page times them again while you watch */
export const SITE = "https://officenoun.xyz/rabbit/", ASK = "https://officenoun.pages.dev/blocks";
const P = (head, body, glasses) => ({ head, body, accessory: "none", glasses: `square ${glasses}` });
export const FLOORS = [
  { id: "base", name: "Base", since: 2023, every: .2, who: P("baseball gameball", "computerblue", "red"), line: "i’m on base.", wall: ["#8fb4ff", "#9dbeff"], box: "#fffaf0", tone: 880, about: "Coinbase started this one in 2023, on top of Ethereum. There are about five blocks a second, so you don’t have to be quick. You have to be picky." },
  { id: "solana", name: "Solana", since: 2020, every: .224, who: P("skateboard", "orange", "black"), line: "that was it. that was it again.", wall: ["#ffcf5a", "#ffd66e"], box: "#79d3bd", tone: 784, unit: "slot", about: "Solana’s been going since 2020, and it’s built to be fast. It counts in slots. Here comes one. There it went." },
  { id: "bnb", name: "BNB Chain", since: 2020, every: .45, who: P("hardhat", "gold", "blue"), line: "built another one.", wall: ["#f1d3a0", "#f5dbb0"], box: "#ffb81f", tone: 659, about: "This one came out of Binance, the exchange, in 2020. Two blocks a second, all day, and he’s never once said it’s finished." },
  { id: "etherlink", name: "Etherlink", since: 2024, every: .87, who: P("chain", "slimegreen", "black"), line: "i’m with tezos. he’s downstairs.", wall: ["#a9e0cf", "#b5e6d7"], box: "#ff9fb0", tone: 587, tez: true, about: "Tezos built this on top of itself in 2024, so there’d be somewhere quicker to go. It’s the newest person down here." },
  { id: "polygon", name: "Polygon", since: 2020, every: 1.5, who: P("ruler triangular", "purple", "orange"), line: "depends which side you ask.", wall: ["#c9b6ff", "#d2c2ff"], box: "#fffaf0", tone: 523, about: "Polygon’s been taking some of the weight off Ethereum since 2020. This is the first floor where you can see them coming." },
  { id: "tezos", name: "Tezos", since: 2018, every: 6, who: P("chefhat", "orange yellow", "red"), line: "careful. it’s just come out.", wall: ["#f4a7b4", "#f7b3bf"], box: "#ffd75e", tone: 440, tez: true, home: true, about: "Blocks get baked here, and the people who make them really are called bakers. It’s been going since 2018, and it’s where we keep our pictures. There’s more to do on this floor than on the others." },
  { id: "ethereum", name: "Ethereum", since: 2015, every: 12, who: P("diamond blue", "grayscale 8", "black"), line: "twelve seconds. i’ve timed it.", wall: ["#9fc7e8", "#abd0ee"], box: "#c9d0dc", tone: 349, about: "Ethereum’s been going since 2015. It can run programs, which is why there’s so much going on upstairs. You’ve got time to read this before the next one." },
  { id: "bitcoin", name: "Bitcoin", since: 2009, every: 600, who: P("goldcoin", "darkbrown", "honey"), line: "sit down. it’s ten minutes.", wall: ["#e0b98a", "#e7c398"], box: "#ff9f3f", tone: 262, about: "This is the oldest. There’s a new block about every ten minutes, and there’s no way to hurry it. You can take the one that’s here, or sit down and wait for the next. Hardly anybody waits." },
];
/* the rabbit's at the top and the bottom. nobody's seen him use the stairs */
export const RABBIT = P("rabbit", "red", "black");
export const CARDS = [
  ...FLOORS.slice(0, 5).map((f) => ({ id: f.id, floor: f.id, name: f.name })), { id: "tezos", floor: "tezos", name: "Tezos" },
  { id: "baker", floor: "tezos", name: "The baker", who: P("pie", "orange yellow", "red"), wall: ["#ffcf5a", "#ffd66e"], tag: "baked by" },
  { id: "postcard", floor: "tezos", name: "The postcard", who: P("mailbox", "darkbrown", "yellow saturated"), wall: ["#9fc7e8", "#abd0ee"], tag: "having a lovely time in" },
  { id: "name", floor: "tezos", name: "The name", who: P("index card", "teal", "red"), wall: ["#a9e0cf", "#b5e6d7"], tag: "hello, my name is" },
  { id: "guess", floor: "tezos", name: "The guess", who: P("cake", "green", "black"), wall: ["#c9b6ff", "#d2c2ff"], tag: "how many bakers?" },
  { id: "mug", floor: "tezos", name: "The mug", who: P("mug", "orange", "black"), wall: ["#8fb4ff", "#9dbeff"], tag: "really yours" },
  { id: "ethereum", floor: "ethereum", name: "Ethereum" }, { id: "bitcoin", floor: "bitcoin", name: "Bitcoin" },
  { id: "first", floor: "bottom", name: "The first one", who: P("dino", "darkbrown", "honey"), wall: ["#e0b98a", "#e7c398"], tag: "block 0" },
];
/* every card's on tezos as well, 2,027 of each and free. the signing desk minted them on january 1, 2027 */
export const MINTED = { tezos: 225, baker: 226, postcard: 227, name: 228, guess: 229, mug: 230, etherlink: 231, bitcoin: 232, ethereum: 233, polygon: 234, bnb: 235, solana: 236, base: 237, first: 238 };
export const minted = (id) => `https://objkt.com/tokens/KT1JmXsLWnLFWc2quAL3ju5wPup8yZxMMem5/${MINTED[id]}`;
export const TEZ = CARDS.filter((k) => k.floor === "tezos" || k.floor === "etherlink"), REST = CARDS.filter((k) => !TEZ.includes(k));
export const floor = (id) => FLOORS.find((f) => f.id === id), cardOf = (id) => CARDS.find((k) => k.id === id);
/* one in a hundred ends in two zeros. some numbers are just nicer */
export function nice(n) {
  const s = String(n), m = s.match(/(\d)\1*$/), d = m[0].length, z = m[1] === "0", words = ["", "", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
  if (s.length > 3 && d === s.length) return [3, "every number’s the same"];
  if (s.length > 4 && s === [...s].reverse().join("")) return [3, "it’s the same backward"];
  if (d >= 4) return [3, z ? `it ends in ${words[d] || d} zeros` : `it ends in ${words[d] || d} ${m[1]}s`];
  if (d === 3) return [2, z ? "it ends in three zeros" : `it ends in three ${m[1]}s`];
  if (/2027$/.test(s)) return [3, "it ends in 2027"]; if (/(1234|4321)$/.test(s)) return [2, `it ends in ${s.slice(-4)}`];
  if (/404$/.test(s)) return [1, "it ends in 404, and it’s still here"]; if (d === 2 && z) return [1, "it ends in two zeros"]; if (/(123|321)$/.test(s)) return [1, `it ends in ${s.slice(-3)}`];
  return [0, ""];
}
/* what a card's worth looking at for. waiting ten minutes for one beats any number */
export const rank = (g) => (g.wait ? [3, "you waited for it"] : nice(g.n));
export const commas = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
export const ago = (s) => (s < 50 ? "a moment ago" : s < 100 ? "a minute ago" : s < 3600 ? `${Math.round(s / 60)} minutes ago` : s < 5400 ? "an hour ago" : `${Math.round(s / 3600)} hours ago`);
export const when = (t, zone) => new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit", second: "2-digit", ...(zone ? { timeZone: zone } : {}) }).format(new Date(t * 1000));
/* what's on the front of a link somebody sends: #tezos-16498859 */
export const toHash = (id, n) => `#${id}-${n}`;
export function fromHash(h) { const m = String(h || "").match(/^#([a-z]+)(?:-(\d{1,12}))?$/); if (!m) return null; if (m[1] === "bottom" || m[1] === "first") return { floor: "bottom" }; const f = floor(m[1]); return f ? { floor: f.id, ...(m[2] && Number(m[2]) > 0 ? { n: Number(m[2]) } : {}) } : null; }
/* where a number's got to by now, going by the last one we really read */
export const now = (read, every, t) => read.n + Math.max(0, Math.floor((t - read.at) / (every * 1000)));
/* tezos gives each new version the name of a city, and goes through the alphabet */
export const CITIES = ["Athens", "Babylon", "Carthage", "Delphi", "Edo", "Florence", "Granada", "Hangzhou", "Ithaca", "Jakarta", "Kathmandu", "Lima", "Mumbai", "Nairobi", "Oxford", "Paris", "Quebec", "Rio", "Seoul", "Tallinn", "Ushuaia"];
export const nextLetter = () => String.fromCharCode(CITIES.at(-1).charCodeAt(0) + 1);
export const tidy = (s) => String(s || "").toLowerCase().normalize("NFKC").trim().replace(/\.tez$/, "").replace(/[^a-z0-9-]/g, "").replace(/^-+|-+$/g, "").slice(0, 24);
