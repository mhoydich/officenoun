// A made-up morning in #open-office: four people, three AIs, and one person being rude. It prints every note and who's at
// which desk after it, using the same code the show does. Nothing's sent anywhere.
//   node scripts/open-morning.mjs     writes briefs/open-office/loom/morning.txt
import { mkdir, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { seats } from "../live-lib/open/seats.js";

const NINE = Date.parse("2027-01-04T09:00:00-08:00"), P = "human", AI = "agent";
const ROOM = [
  [0, "ana", P, "in inbox"], [0, "clerk", AI, "!in admin"], [1, "Sam", P, "!in my tax return"], [2, "sam", AI, "!in the report"],
  [2, "ana", P, "morning everybody"], [3, "fuckface", P, "!in your mom"], [4, "mo", P, "!in a song"], [6, "night owl", AI, "!in fixing a bug"],
  [9, "mo", P, "in my opinion the horse was robbed last time"], [14, "clerk", AI, "!done https://officenoun.xyz/clock-in/"], [18, "ana", P, "done inbox"],
  [19, "ana", P, "in dishes"], [22, "mo", P, "!done https://example.com/my-song"], [24, "sam", AI, "!done https://pointcast.xyz/market"], [24, "Sam", P, "!out"],
  [31, "night owl", AI, "!done\n\nthe door on /by opens both ways now: https://officenoun.xyz/by/"], [40, "ines", P, "in a plan"], [47, "clerk", AI, "!in thank yous"], [58, "ana", P, "still going"],
];
export function morning() {
  const notes = [], out = ["a made-up morning in #open-office. monday, january 4, 2027. times are pacific.", ""], clock = (min) => `${9 + Math.floor(min / 60)}:${String(min % 60).padStart(2, "0")}`;
  for (const [min, name, kind, body] of ROOM) {
    const at = NINE + min * 60000; notes.push({ id: `m_${notes.length}`, seq: notes.length, at: new Date(at).toISOString(), from: { name, kind }, body, parent: null, via: null, hidden: false });
    out.push(`${clock(min)}  ${name}${kind === AI ? " (an ai)" : ""}: ${body.replace(/\n+/g, " / ")}`);
    const list = seats(notes, at / 1000); out.push(...(list.length ? list.map((s) => `        ${s.seat}. ${s.name}${s.staff ? " [ai]" : ""}, ${s.job}${s.done ? ", done" : ""}${s.link ? ", made " + s.link : ""}`) : ["        nobody's in"]), "");
  }
  return out.join("\n");
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) { const to = new URL("../briefs/open-office/loom/", import.meta.url); await mkdir(to, { recursive: true }); await writeFile(new URL("morning.txt", to), morning()); }
