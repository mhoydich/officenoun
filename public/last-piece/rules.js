/* everybody takes half. pure, nothing here touches the page */
import { BODIES, HEADS, SPECS } from "../chairs/rules.js";
export const PLACE = "https://officenoun.xyz/last-piece", API = "https://pointcast.xyz/api/loom";
/* a glazed donut's about 60 grams, and that's about 5.5 million million million million atoms. halve it 82 times and there's one left */
export const GRAMS = 60, ATOMS = 5.46e24, LAST = 82, ACROSS = .06;
/* one line on a public board: took half of the last piece: cheese, teal, square red */
export const words = (w) => `took half of the last piece: ${w.head}, ${w.body}, ${w.glasses}`;
export function read(s) { const m = /^took half of the last piece: ([a-z ]+), ([a-z ]+), ([a-z ]+)$/m.exec(String(s || "")); return m && HEADS.includes(m[1]) && BODIES.includes(m[2]) && SPECS.includes(m[3]) ? { head: m[1], body: m[2], glasses: m[3] } : null; }
/* everybody who has, oldest first. the board puts the very old ones away, so it says how many it's put away */
export function tally(j) { const seen = new Set(), list = (Array.isArray(j?.messages) ? j.messages : []).filter((m) => m && !m.hidden && !m.via && !m.parent && !seen.has(m.id) && seen.add(m.id)).map((m) => ({ id: m.id, at: Date.parse(m.at), who: read(m.body) })).filter((m) => m.who && m.at).sort((a, b) => a.at - b.at); return { list, n: list.length + Math.max(0, Number(j?.log?.archivedCount) || 0) }; }
/* which donut we're on, and how many people have had half of it */
export const where = (all) => ({ donut: Math.floor(all / LAST) + 1, n: all % LAST });
export const size = (n) => ACROSS * 2 ** (-n / 3);
export const part = (n) => n < 1 ? "a whole donut" : n === 1 ? "half a donut" : `1/${(2n ** BigInt(n)).toLocaleString("en-US")} of a donut`;
const two = (v) => String(Number(v.toPrecision(2)));
export const across = (n) => { const m = size(n); return m >= .01 ? `${two(m / .0254)} inches` : m >= 1e-3 ? `${two(m * 1e3)} mm` : m >= 1e-4 ? `${two(m * 1e3)} mm` : m >= 1e-6 ? `${two(m * 1e6)} microns` : m >= 1e-7 ? `${two(m * 1e6)} microns` : `${two(m * 1e9)} nanometers`; };
/* what it's about as big as. things that are about that size, and nobody's going to check with a ruler */
export const LIKE = [[4, "a grape"], [6, "a sugar cube"], [8, "a pea"], [10, "a lentil"], [12, "a match head"], [13, "a sesame seed"], [15, "the head of a pin"], [17, "a poppy seed"], [20, "a grain of sugar"], [22, "the dot at the end of this sentence"], [23, "a grain of salt"], [24, "a dust mite, and he won’t take it either"], [27, "a sheet of paper is thick", "wide"], [29, "a hair is", "wide"], [33, "a grain of pollen"], [36, "a thread of cotton is", "wide"], [40, "a thread of spider silk is", "wide"], [42, "one cell of yeast. That’s what made it a donut"], [49, "one wave of red light"], [50, "one wave of yellow light"], [51, "one wave of blue light. It’s too small to be a color now"], [52, "one wave of black light"], [53, "one wave of sunburn"], [55, "the end of a hair on a gecko’s toe is", "wide"], [57, "gold leaf is thick", "wide"], [60, "one transistor in your phone"], [69, "the skin of a soap bubble, just before it goes"], [70, "one hemoglobin. That’s what makes your blood red"], [72, "your fingernails grow in three seconds", "long"], [74, "your fingernails grow in two seconds", "long"], [75, "a strand of DNA is", "wide"], [77, "your fingernails grow in one second", "long"], [78, "one molecule of sugar. It’s still sweet, strictly speaking"]];
export function like(n) {
  if (n < 1) return "Nobody’s touched it."; if (n === 1) return "There’s half left."; if (n === 2) return "There’s a quarter left."; if (n === 3) return "There’s an eighth left. In Minnesota they’d call that plenty."; if (n === LAST) return "There’s one atom left. You can’t cut that in half, so nobody’s touching it."; if (n === LAST - 1) return "There are two atoms left. Somebody’s got to.";
  if (n === 31) return "You can’t see what’s left any more. It’s there."; const [k, t, as = "big"] = LIKE.filter(([q]) => q <= n).at(-1), dot = t.indexOf("."), a = dot < 0 ? t : t.slice(0, dot), b = dot < 0 ? "" : t.slice(dot); return k === n ? `What’s left is about as ${as} as ${a}${b}.` : `What’s left is ${as === "big" ? "a bit smaller" : as === "long" ? "a bit shorter" : "a bit narrower"} than ${a}.`;
}
export const count = (n) => n < 1 ? "" : n === 1 ? "One person’s taken half." : `${n} people have taken half.`;
/* how many times you can halve it before there's nothing smaller. how many of the smallest piece there are in one */
export const MONEY = [["a dollar", 100, "a penny"], ["a tez", 1e6, "a mutez"], ["a bitcoin", 1e8, "a satoshi"], ["a sol", 1e9, "a lamport"], ["an ether", 1e18, "a wei"], ["a donut", ATOMS, "an atom"]];
export const cuts = (u) => Math.floor(Math.log2(u));
/* what the last one on the plate is called, and where we found it. [the word, whose, what it comes to, where we read it] */
export const NAMES = [
  ["la de la vergüenza", "Spain", "the one of shame", "The Local", "https://www.thelocal.es/20210311/why-do-spaniards-find-it-shameful-to-eat-the-last-piece-of-food"],
  ["das Anstandsstück", "Germany", "the decency piece", "Langenscheidt", "https://en.langenscheidt.com/german-english/anstandsstueck"],
  ["遠慮のかたまり", "Kansai, Japan", "a lump of holding back", "Maggie Sensei", "https://maggiesensei.com/?p=833"],
  ["関東の一つ残し", "Kanto, Japan", "Kanto’s one left over", "Walkerplus", "https://www.walkerplus.com/article/1114624/"],
  ["津軽衆", "Tsugaru, Japan", "the Tsugaru folk. Whoever’s brave enough to eat it is called the hero of Tsugaru", "Nikkei", "https://www.nikkei.com/article/DGXMZO49794720T10C19A9AA1P00/"],
  ["肥後のいっちょ残し", "Kumamoto, Japan", "Higo’s one left over. Higo’s the old name for Kumamoto", "Toyo Keizai", "https://toyokeizai.net/articles/-/930914?page=2"],
  ["佐賀んもんのいっちょ残し", "Saga, Japan", "one left over by people from Saga", "Toyo Keizai", "https://toyokeizai.net/articles/-/930914?page=2"],
  ["schaambrokje", "the Netherlands", "a little bite of shame", "Serious Eats", "https://www.seriouseats.com/history-of-eating-the-last-piece-8719134"],
  ["the dyahe piece", "the Philippines", "the shy piece", "A Way with Words", "https://waywordradio.org/name-for-last-food/"],
  ["la creanza", "Italy", "the good manners", "Serious Eats", "https://www.seriouseats.com/history-of-eating-the-last-piece-8719134"],
  ["trivselbit", "Sweden", "the comfort piece", "Serious Eats", "https://www.seriouseats.com/history-of-eating-the-last-piece-8719134"],
  ["a vergoña", "Galicia, Spain", "the shame", "The Local", "https://www.thelocal.es/20210311/why-do-spaniards-find-it-shameful-to-eat-the-last-piece-of-food"],
  ["the manners piece", "an old one in English", "you’d leave it to be polite", "A Way with Words", "https://waywordradio.org/name-for-last-food/"],
  ["แฟนหล่อ", "Thailand", "a handsome boyfriend. Whoever takes it gets one, so people race for it", "USC Digital Folklore Archives", "https://folklore.usc.edu/fan-lhor/"],
  ["(no name)", "Minnesota", "they cut it in half again", "MPR News", "https://www.mprnews.org/story/2016/09/21/just-take-the-last-piece-minnesota"],
];
