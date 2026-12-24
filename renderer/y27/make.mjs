import tz from "@photostructure/tz-lookup"; import { createRequire } from "node:module"; import fs from "node:fs";
const require = createRequire(import.meta.url), cities = require("all-the-cities"), topo = require("world-atlas/land-50m.json"), { feature } = require("topojson-client");
const T = Date.UTC(2026, 11, 31, 18), fmt = new Map();
export const off = (z, t = T) => { let f = fmt.get(z); if (!f) fmt.set(z, f = new Intl.DateTimeFormat("en-US", { timeZone: z, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" })); const p = Object.fromEntries(f.formatToParts(t).map((x) => [x.type, +x.value])); return (Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - t) / 36e5; };
/* land test: scan each ring once per latitude row */
const land = feature(topo, topo.objects.land), polys = (land.features ? land.features : [land]).flatMap((f) => f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates);
/* a ring that crosses the date line keeps going past 180 instead of jumping back across the whole map */
const rings = polys.flat().map((r) => { let add = 0; return r.map(([x, y], i) => { if (i) { const d = x - r[i - 1][0]; if (d > 180) add -= 360; else if (d < -180) add += 360; } return [x + add, y]; }); }).filter((r) => Math.abs(r[0][0] - r[r.length - 1][0]) < 1);
function row(lat) { const xs = []; for (const r of rings) for (let i = 1; i < r.length; i++) { const [x0, y0] = r[i - 1], [x1, y1] = r[i]; if ((y0 > lat) !== (y1 > lat)) { const x = x0 + (lat - y0) * (x1 - x0) / (y1 - y0); xs.push(x - 360, x, x + 360); } } return xs.sort((a, b) => a - b); }
const inside = (xs, lon) => { let n = 0; for (const x of xs) { if (x > lon) break; n++; } return n % 2 === 1; };
const step = +(process.argv[2] || 1.5), top = 78, bottom = -56, zones = new Map(), id = (o) => { if (!zones.has(o)) zones.set(o, zones.size); return zones.get(o); };
const lines = []; let dots = 0;
for (let lat = top - step / 2; lat > bottom; lat -= step) { const xs = row(lat); let s = []; for (let lon = -180 + step / 2; lon < 180; lon += step) { if (!inside(xs, lon)) { s.push(null); continue; } s.push(off(tz(lat, lon))); dots++; } lines.push(s); }
/* islands too small for the squares get one each, from the time zone list's own towns */
let extra = 0; for (const l of fs.readFileSync("/usr/share/zoneinfo/zone.tab", "utf8").split("\n")) { if (!l || l[0] === "#") continue; const [, c, z] = l.split("\t"), m = c.match(/^([+-]\d+)([+-]\d+)$/), deg = (v, d) => { const sg = v[0] === "-" ? -1 : 1, b = v.slice(1); return sg * (+b.slice(0, d) + +b.slice(d, d + 2) / 60); }, lat = deg(m[1], 2), lon = deg(m[2], 3), j = Math.floor((top - lat) / step), i = Math.floor((lon + 180) / step); if (lines[j] && lines[j][i] === null) { lines[j][i] = off(z); extra++; dots++; } }
console.log("islands added", extra);
console.log("rows", lines.length, "cols", lines[0].length, "dots", dots);
/* people: each country's own total, shared between its zones the way its cities are */
const ne = JSON.parse(fs.readFileSync("ne50.json")).features.map((f) => f.properties), pop = new Map(); for (const p of ne) { const c = p.ISO_A2_EH && p.ISO_A2_EH !== "-99" ? p.ISO_A2_EH : p.ISO_A2; pop.set(c, (pop.get(c) || 0) + Number(p.POP_EST)); }
const byC = new Map(); for (const c of cities) { if (!c.population) continue; const [lon, lat] = c.loc.coordinates, o = off(tz(lat, lon)); const m = byC.get(c.country) || byC.set(c.country, new Map()).get(c.country); m.set(o, (m.get(o) || 0) + c.population); }
const per = new Map(); let total = 0, missing = []; for (const [c, n] of pop) { const m = byC.get(c); total += n; if (!m) { missing.push(c + ":" + n); continue; } const s = [...m.values()].reduce((a, b) => a + b, 0); for (const [o, v] of m) per.set(o, (per.get(o) || 0) + n * v / s); }
console.log("world", (total / 1e9).toFixed(2), "bn; no cities for", missing.join(" "));
let run = 0; for (const o of [...per.keys()].sort((a, b) => b - a)) { run += per.get(o); console.log(String(o).padStart(6), (per.get(o) / 1e6).toFixed(2).padStart(9), "m", (100 * run / total).toFixed(1).padStart(6) + "%"); }
for (const z of ["America/Vancouver", "America/Edmonton", "America/Regina", "Africa/Casablanca", "America/Nuuk", "Asia/Almaty", "America/Mexico_City", "America/Sao_Paulo", "America/Santiago", "America/Asuncion", "Europe/Istanbul", "Europe/Kyiv", "Asia/Manila", "Europe/Chisinau"]) console.log(z, off(z));
fs.writeFileSync(`grid-${step}.json`, JSON.stringify({ step, top, bottom, lines }));
fs.writeFileSync("people.json", JSON.stringify(Object.fromEntries(per)));
