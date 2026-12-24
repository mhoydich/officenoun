// /fire/. The papers other people put in, read by one of us before the page shows any of them.
//   node scripts/fire.mjs                      reads the room and prints what's new, with a number each, and what's on the page
//   node scripts/fire.mjs --keep 3,4,9         puts those numbers on the page (words and name only)
//   node scripts/fire.mjs --drop 12,13         takes those numbers off the page
//   --from room.json  --data fire.json  --list list.json      for tests: read and write somewhere else
// --keep and --drop go by the numbers from the last time it printed, so nothing moves if somebody new turns up.
import { readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { API, ROOM, check, read } from "../public/fire/rules.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const same = (p) => `${p.words}\n${p.name}`.toLowerCase();
/* only words and a name ever go in the file, and only ones the page itself would take */
export const clean = (papers) => (Array.isArray(papers) ? papers : []).map((p) => check(p?.words, p?.name)).filter((c) => !c.why).map((c) => ({ words: c.words, name: c.name }));

/* what gets printed: the new ones from the room, then what's on the page, numbered straight through */
export function list(data, room) {
  const had = new Set(data.papers.map(same)), seen = new Set(), fresh = [], held = [];
  for (const p of read(room)) {
    if (had.has(same(p)) || seen.has(same(p))) continue; seen.add(same(p));
    (p.why ? held : fresh).push(p);
  }
  let n = 0;
  return { fresh: fresh.map((p) => ({ n: ++n, words: p.words, name: p.name })), kept: data.papers.map((p) => ({ n: ++n, ...p })), held };
}
export function keep(data, listed, numbers) {
  const add = listed.fresh.filter((p) => numbers.includes(p.n)), had = new Set(data.papers.map(same));
  return { ...data, papers: [...data.papers, ...clean(add).filter((p) => !had.has(same(p)))] };
}
export function drop(data, listed, numbers) {
  const gone = new Set(listed.kept.filter((p) => numbers.includes(p.n)).map(same));
  return { ...data, papers: data.papers.filter((p) => !gone.has(same(p))) };
}

export async function buildFire(root, distDir, now = Date.now()) {
  const data = JSON.parse(await readFile(path.join(root, "data/fire.json"), "utf8"));
  await writeFile(path.join(distDir, "fire/fire.json"), JSON.stringify({ papers: clean(data.papers) }) + "\n");
  /* after the 26th, a browser with no script isn't told about a fire that's over */
  if (now >= Date.parse("2026-12-27T00:00:00-08:00")) {
    const file = path.join(distDir, "fire/index.html");
    await writeFile(file, (await readFile(file, "utf8")).replace(/<p class="nojs">[^<]*<\/p>/, ""));
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const arg = (name) => { const i = process.argv.indexOf(name); return i < 0 ? "" : process.argv[i + 1] || ""; };
  const file = arg("--data") || path.join(ROOT, "data/fire.json"), listFile = arg("--list") || path.join(tmpdir(), "officenoun-fire-list.json");
  const numbers = (s) => s.split(",").map((x) => Number(x.trim())).filter((x) => Number.isInteger(x) && x > 0);
  const data = JSON.parse(await readFile(file, "utf8"));
  const adding = process.argv.includes("--keep"), dropping = process.argv.includes("--drop");
  if (adding || dropping) {
    const wanted = numbers(arg(adding ? "--keep" : "--drop"));
    if (!wanted.length) { console.error("say which: --keep 3,4,9 or --drop 12"); process.exit(1); }
    let listed;
    try { listed = JSON.parse(await readFile(listFile, "utf8")); } catch { console.error("run it with nothing first, so there are numbers to go by."); process.exit(1); }
    const next = adding ? keep(data, listed, wanted) : drop(data, listed, wanted);
    await writeFile(file, JSON.stringify(next, null, 1) + "\n");
    console.log(adding ? `kept: ${next.papers.length - data.papers.length}. ${next.papers.length} on the page.` : `dropped: ${data.papers.length - next.papers.length}. ${next.papers.length} on the page.`);
  } else {
    let room;
    if (arg("--from")) room = JSON.parse(await readFile(arg("--from"), "utf8"));
    else {
      const r = await fetch(`${API}?to=${encodeURIComponent(ROOM)}&since=0`);
      if (!r.ok) throw new Error("the room isn't answering: " + r.status);
      room = await r.json();
    }
    const listed = list(data, room);
    await writeFile(listFile, JSON.stringify(listed));
    /* strangers' words go to the terminal as plain text, with anything that could drive it taken out */
    const show = (p) => `${String(p.n).padStart(4)}  ${p.words.replace(/[\p{Cc}\p{Cf}]/gu, "")}${p.name ? `  (${p.name.replace(/[\p{Cc}\p{Cf}]/gu, "")})` : ""}`;
    console.log(listed.fresh.length ? `new:\n${listed.fresh.map(show).join("\n")}` : "nothing new.");
    console.log(listed.kept.length ? `on the page:\n${listed.kept.map(show).join("\n")}` : "nothing on the page.");
    if (listed.held.length) console.log(`${listed.held.length} in the room that the page wouldn't take, so they can't be kept${listed.held.some((p) => p.why === "heavy") ? ". at least one is the careful kind: somebody should look at the room." : "."}`);
  }
}
