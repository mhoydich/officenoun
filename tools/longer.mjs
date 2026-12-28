// The film gets longer: node tools/longer.mjs <reels.json> [how many minutes from now, at the soonest]
// reels.json is every reel in the order it plays, the way renderer/pack.py writes them. The new film takes over where the one that's on has just finished its last part,
// and carries on counting where it got to. Put it up before then, or everybody who's watching gets a jump.
import { readFileSync, writeFileSync } from "node:fs";
import films from "../lib/films.js"; import { N, START, T, partAt, plan } from "../lib/walls.js";
const at = new URL("../lib/films.js", import.meta.url), head = readFileSync(at, "utf8").split("export default")[0], old = films.at(-1), trip = (s) => (s - START) / T, now = Date.now() / 1000;
if (old.from > trip(now)) throw new Error("the last one hasn't even started yet");
const reels = JSON.parse(readFileSync(process.argv[2], "utf8")).map(({ v, rest, more, cc }) => ({ v, ...(rest ? { rest, more } : {}), cc }));
let from = Math.ceil(trip(now + 60 * Number(process.argv[3] ?? 20))); while (partAt(from, [old])) from++;
const next = [old, { from, cc: plan(from * N, [old]).cc, reels }];
writeFileSync(at, head + "export default " + JSON.stringify(next).replaceAll('{"v"', '\n  {"v"').replaceAll('{"from"', '\n {"from"') + ";\n");
console.log(`${reels.length} parts from ${new Date((START + from * T) * 1000).toLocaleString("en-US", { timeZone: "America/Los_Angeles" })} Pacific`);
