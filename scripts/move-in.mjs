// Who's asked for an office, and opening the door for them once somebody's looked.
//   node scripts/move-in.mjs                    who's waiting, what the sign says and where the door goes
//   node scripts/move-in.mjs open m_1a2b3c      puts them in public/space/suites.json (then a pull request, like anything else)
//   node scripts/move-in.mjs gone m_1a2b3c      leaves a message out: somebody's moved out, or it wasn't one we'd open
// Look first: does the address go where the sign says, is it who it says it is, and would you mind it next door?
import { readFileSync, writeFileSync } from "node:fs";
import { Parts } from "../public/no-peeking/noun.js";
import { ROOM, tenants, write } from "../public/space/suite.js";

const at = (p) => new URL(p, import.meta.url), file = at("../public/space/suites.json"), [what, id] = process.argv.slice(2);
const parts = new Parts(JSON.parse(readFileSync(at("../public/bots/build/traits.json"), "utf8"))), book = JSON.parse(readFileSync(file, "utf8"));
const said = (await (await fetch(`https://pointcast.xyz/api/loom?to=${encodeURIComponent(ROOM)}&since=0`)).json()).messages || [];
const all = tenants(book, said.filter((m) => m.from?.kind !== "robot"), parts), waiting = [...all.values()].filter((o) => !o.open), keep = () => writeFileSync(file, JSON.stringify(book, null, 1) + "\n");

if (what === "open") {
  const o = waiting.find((w) => w.id === id); if (!o) throw new Error(`nobody's waiting under ${id}`);
  book.in.push({ look: write(o), from: id, since: new Date().toISOString().slice(0, 10) }); keep(); console.log(`suite ${o.suite} is open: ${o.sign}${o.door ? " → " + o.door : ""}`);
} else if (what === "gone") {
  book.in = book.in.filter((t) => t.from !== id); if (!book.gone.includes(id)) book.gone.push(id); keep(); console.log(`${id} is out`);
} else for (const o of waiting) console.log(`${o.id}  suite ${o.suite}${o.wanted !== o.suite ? ` (asked for ${o.wanted})` : ""}\n  sign: ${o.sign}\n  back: ${o.back || "-"}\n  door: ${o.door || "-"}`);
console.log(`${all.size} in, ${waiting.length} waiting`);
