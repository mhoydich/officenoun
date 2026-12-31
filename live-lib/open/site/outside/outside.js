/* The outside department: one small thing a day, and what to do when something's wrong. Pure: nothing here touches the page.
   Every small thing says why, and where we read it. The Nouns are official art, CC0. */
import { unpack, clean, tooPrivate } from "../pets/pets.js";
export { clean, tooPrivate };
export const HOME = "https://officenoun.xyz/outside/", ROOM = "#outside";
/* taken down by the desk, by message id */
export const HIDE = [];
/* key, the noun next to it, the wall behind it, the thing, why, where we read it, and a second link if there's somewhere to go. season: only on the list between those days */
export const THINGS = [
  { key: "count", head: "raven", body: "red", wall: "#8fb4ff", say: "Count some birds.", why: "The Christmas Bird Count is on until January 5. It's been going since 1900, it's free, and you don't have to be any good at birds.", src: ["Audubon", "https://www.audubon.org/community-science/christmas-bird-count/join-christmas-bird-count"], season: ["12-14", "01-05"] },
  { key: "tap", head: "firehydrant", body: "computerblue", wall: "#79d3bd", say: "Fix the tap that drips.", why: "One drip a second is more than 3,000 gallons a year. That's over 180 showers nobody took. It's usually the washer.", src: ["EPA WaterSense", "https://www.epa.gov/watersense/fix-leak-week"] },
  { key: "salt", head: "mug", body: "gold", wall: "#ff9fb0", say: "Measure the salt in a mug.", why: "One mug is enough for a 20-foot driveway. One teaspoon spoils five gallons of water, and once it's in there it doesn't come out.", src: ["Minnesota's pollution agency", "https://www.pca.state.mn.us/news-and-stories/in-de-icing-season-a-less-is-more-approach-best-protects-lakes-and-streams"] },
  { key: "leftovers", head: "sandwich", body: "teal", wall: "#ffb81f", say: "Eat the leftovers.", why: "Homes throw out more than a billion meals a day. That's more food than all the shops and restaurants put together.", src: ["the UN", "https://www.unep.org/news-and-stories/press-release/world-squanders-over-1-billion-meals-day-un-report"] },
  { key: "phone", head: "cordlessphone", body: "purple", wall: "#5ed06a", say: "Take the old phone out of the drawer.", why: "A million recycled phones give back 75 pounds of gold, 772 of silver and 35,000 of copper. Yours has been sitting on its share.", src: ["the EPA", "https://19january2021snapshot.epa.gov/smm-electronics/frequent-questions-about-sustainable-materials-management-smm-electronics-challenge_.html"], go: ["where to take it, in the US", "https://www.epa.gov/recycle/electronics-donation-and-recycling"] },
  { key: "feeder", head: "owl", body: "rust", wall: "#b79bff", say: "Move the bird feeder.", why: "Put it within 3 feet of the window, or more than 30. Up close, a bird can't get going fast enough to hurt itself on the glass. Farther out, it has time to turn.", src: ["Audubon", "https://mn.audubon.org/node/4341"] },
  { key: "tree", head: "fir", body: "darkbrown", wall: "#dfe9ff", say: "Have the tree turned into mulch.", why: "A cut tree gives off methane when it rots in a landfill. Chipping it takes about 80% off its footprint. Plenty of towns do it in January. Take the lights off first.", src: ["American Forests", "https://americanforests.org/blog/an-eco-friendly-christmas"], season: ["12-14", "01-31"] },
  { key: "cold", head: "washingmachine", body: "blue sky", wall: "#ff5f3f", say: "Wash it cold.", why: "Going from hot to warm can halve the energy a load uses, and cold saves more. It's fine for most things that aren't oily.", src: ["ENERGY STAR", "https://www.energystar.gov/products/clothes_washers"] },
  { key: "engine", head: "taxi", body: "grayscale 1", wall: "#79d3bd", say: "Turn the engine off while you wait.", why: "After ten seconds, idling burns more fuel than starting the car again. Not in traffic, though.", src: ["the US energy department", "https://www.energy.gov/eere/vehicles/articles/fotw-1239-may-23-2022-idling-engine-little-10-seconds-will-use-more-fuel"] },
  { key: "toilet", head: "toiletpaper full", body: "magenta", wall: "#8fb4ff", say: "Put food coloring in the toilet tank.", why: "Wait ten minutes. If there's color in the bowl, it's leaking, and a quiet leak can lose thousands of gallons a year. Then flush, or you'll have a green tank.", src: ["EPA WaterSense", "https://www.epa.gov/watersense/fix-leak-week"] },
  { key: "leaves", head: "mushroom", body: "green", wall: "#ffb81f", say: "Leave the leaves.", why: "Most butterflies and moths don't fly south. They spend the winter in the leaves, and some of them are dressed as one.", src: ["the Xerces Society", "https://xerces.org/blog/leave-the-leaves"] },
  { key: "native", head: "flower", body: "slimegreen", wall: "#ff9fb0", say: "Plant something that's from around here.", why: "One nest of chickadees takes 6,000 to 9,000 caterpillars to raise, and most caterpillars will only eat the plants they grew up with.", src: ["Audubon", "https://www.audubon.org/magazine/new-research-further-proves-native-plants-offer-more-bugs-birds"] },
  { key: "peat", head: "bonsai", body: "bege crt", wall: "#b79bff", say: "Buy the compost that says peat-free.", why: "Peat bogs cover about 3% of the land, and they're holding more carbon than all the forests.", src: ["the IUCN", "https://iucn.org/resources/issues-brief/peatlands-and-climate-change"] }
];
/* what to do when it isn't a small thing */
export const HELP = [
  { key: "animal", title: "A hurt animal", say: "Call somebody before you pick it up. Don't give it food or water, even if it's asking. Keep people and dogs back. If they tell you to box it, somewhere dark, warm and quiet.", links: [["who's nearest, in the US", "https://ahnow.org"], ["Cornell's wildlife hospital, on what to do", "https://www.vet.cornell.edu/hospitals/janet-l-swanson-wildlife-hospital/what-do-if-you-find-injured-animal"]] },
  { key: "beach", title: "Something big on the beach", say: "A whale, a dolphin, a seal, a turtle. Don't push it back in. Stay 150 feet off, keep dogs away, and call. A seal on its own is often just resting.", links: [["NOAA's numbers, coast by coast", "https://www.fisheries.noaa.gov/report"], ["the US West Coast: 866-767-6114", "tel:+18667676114"]] },
  { key: "spill", title: "Oil or chemicals in the water", say: "Don't touch it. Note where it is, when you saw it and what it looks like, and call. Somebody's up all night for this.", links: [["the US: 800-424-8802", "tel:+18004248802"], ["who that is", "https://www.epa.gov/emergency-response/national-response-center"]] },
  { key: "smoke", title: "Smoke", say: "Call 911 in the US and Canada, or 112 anywhere in the EU. Say where you are and which way it's blowing. Don't wait to see if somebody else has.", links: [["how 112 works", "https://europa.eu/youreurope/citizens/travel/security-and-emergencies/emergency/index_en.htm"]] },
  { key: "air", title: "Air you can smell", say: "Look it up before you go out. If it's bad, shut the windows and save the run for tomorrow.", links: [["the US", "https://www.airnow.gov"], ["Europe", "https://airindex.eea.europa.eu"]] },
  { key: "dumping", title: "Somebody dumping something", say: "Take a photo from where you are, and don't go over there. If nobody's in danger, it's a form, not a phone call.", links: [["the US: tell the EPA", "https://www.epa.gov/tips"]] }
];
const pad = (n) => String(n).padStart(2, "0"), mmdd = (d) => pad(d.getMonth() + 1) + "-" + pad(d.getDate());
export const open = (t, d) => { if (!t.season) return true; const [a, b] = t.season, m = mmdd(d); return a <= b ? m >= a && m <= b : m >= a || m <= b; };
/* some days pick themselves */
const DAYS = { "12-23": "count", "12-24": "feeder", "12-25": "leftovers", "12-26": "phone", "01-06": "tree" };
const dayNo = (d) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
export function today(d = new Date()) { const set = THINGS.find((t) => t.key === DAYS[mmdd(d)]); if (set && open(set, d)) return set; const all = THINGS.filter((t) => open(t, d)); return all[dayNo(d) % all.length]; }
export const byKey = (h) => THINGS.find((t) => t.key === String(h || "").replace(/^#/, "")) || null;
export const after = (t, d = new Date()) => { const all = THINGS.filter((x) => open(x, d)), i = all.findIndex((x) => x.key === t.key); return all[(i + 1) % all.length]; };
export const words = (t) => `one small thing: ${t.say.charAt(0).toLowerCase() + t.say.slice(1)}\n\n${HOME}#${t.key}`;

/* ---- the art ---- */
const flat = (s) => String(s).toLowerCase().replace(/[-_]/g, " "), find = (l, n) => { const e = l.find(([x]) => flat(x) === n); if (!e) throw new Error("no " + n); return e[1]; };
/* a whole Noun, as a 32 x 32 grid of colors ("" where you can see through) */
export function noun(staff, head, body = "computerblue", glasses = "square black") { const g = unpack(find(staff.images.bodies, body)); unpack(find(staff.images.heads, head), g); unpack(find(staff.images.glasses, glasses), g); return g.map((r) => r.map((n) => n ? staff.palette[n] : "")); }

/* ---- what's out there ---- */
/* 0 is new, .5 is full */
export const moonAge = (d = new Date()) => { const p = ((d.getTime() - Date.UTC(2000, 0, 6, 18, 14)) / 864e5 / 29.530588853) % 1; return p < 0 ? p + 1 : p; };
export const part = (h) => h < 5 || h >= 20 ? "night" : h < 8 ? "dawn" : h < 16 ? "day" : "dusk";
export const WEATHER = ["snow", "clear", "rain", "leaves", "blossom"];
const SOUTH = /^(Australia|Antarctica|Pacific\/(Auckland|Chatham|Fiji|Apia|Tongatapu)|America\/(Sao_Paulo|Argentina|Buenos_Aires|Santiago|Montevideo|Asuncion|La_Paz|Lima)|Africa\/(Johannesburg|Maputo|Harare|Windhoek|Gaborone|Lusaka))/;
export const season = (d = new Date(), zone = "") => ["snow", "snow", "blossom", "blossom", "clear", "clear", "clear", "clear", "leaves", "leaves", "rain", "snow"][(d.getMonth() + (SOUTH.test(zone) ? 6 : 0)) % 12];
export const CALLERS = { night: ["owl", "fox", "bat", "raven", "frog", "otter", "moose", "mouse"], day: ["rabbit", "duck", "moose", "otter", "crane", "bear", "goat", "chicken", "frog", "cow", "horse deepfried", "flamingo"] };
export const COATS = ["red", "gold", "teal", "purple", "green", "rust", "computerblue", "orange", "bluegrey", "magenta"];
const PLAIN = { "horse deepfried": "horse" };
/* who's walking past, and it's the same for everybody at the same minute */
export function caller(t, h) { const n = Math.floor(t / 24000), l = CALLERS[part(h) === "night" ? "night" : "day"], k = Math.imul(n ^ 0x5bd1, 2654435761) >>> 0; return { head: l[(n + (k >>> 28)) % l.length], coat: COATS[(k >>> 9) % COATS.length], left: !!(k >>> 5 & 1), at: (t % 24000) / 24000 }; }
export const called = (head) => { const n = PLAIN[head] || head; return (/^[aeiou]/.test(n) ? "an " : "a ") + n; };

/* ---- other people's small things ---- */
export function read(list, hide = HIDE) {
  const out = []; for (const m of (Array.isArray(list) ? list : []).slice().sort((a, b) => (b.seq || 0) - (a.seq || 0))) {
    if (!m || m.hidden || m.via || m.parent || hide.includes(m.id) || (m.from || {}).kind !== "human") continue; const x = /^a small thing: (.{2,140})$/m.exec(String(m.body || "")); if (!x) continue; const say = clean(x[1], 140), who = clean((m.from || {}).name, 24); if (say && who && !out.some((o) => o.say.toLowerCase() === say.toLowerCase())) out.push({ id: m.id, say, who });
  } return out;
}
