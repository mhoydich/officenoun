// The Office Noun's parts as letters, for the phone apps. The web page reads the site's own trait file, and the
// phones can't, so this writes the same parts out as source they can compile in. Each part is cut down to the
// box it fills, with where that box sits on the 32 by 32 grid.
//
//   node scripts/ping-nouns.mjs          says whether the two files are up to date
//   node scripts/ping-nouns.mjs --write  writes them
//
// test/ping.test.mjs fails if either file falls behind public/office-traits.js or public/ping/noun.js.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { SIZE, cells, specs, tone } from "../public/ping/noun.js";

const traits = globalThis.OFFICE_TRAITS;
export const FILES = {
  kotlin: new URL("../apps/ping/android/core/src/main/kotlin/xyz/officenoun/ping/core/NounParts.kt", import.meta.url),
  swift: new URL("../apps/ping/ios/Sources/PingCore/NounParts.swift", import.meta.url),
};

/** One part as { label, left, top, rows }. A part with nothing in it, like no accessory, has no rows and no label. */
function part(trait, letter) {
  const found = cells(trait), bare = trait.filename === "accessory-none";
  if (!found.length) return { label: bare ? "" : trait.label, left: 0, top: 0, rows: [] };
  const xs = found.map(([x]) => x), ys = found.map(([, y]) => y), left = Math.min(...xs), top = Math.min(...ys);
  const rows = Array.from({ length: Math.max(...ys) - top + 1 }, () => new Array(Math.max(...xs) - left + 1).fill("."));
  for (const [x, y, hex] of found) rows[y - top][x - left] = letter(hex, x, y);
  return { label: bare ? "" : trait.label, left, top, rows: rows.map((row) => row.join("")) };
}

export function parts() {
  const plain = (hex) => tone(hex);
  return {
    heads: traits.heads.map((t) => part(t, plain)), bodies: traits.bodies.map((t) => part(t, plain)),
    accessories: traits.accessories.map((t) => part(t, plain)), glasses: traits.glasses.map((t) => part(t, specs)),
  };
}

const NOTE = "Made by scripts/ping-nouns.mjs from public/office-traits.js (the Nouns art, CC0). Don't change it by hand.";
const quote = (text) => JSON.stringify(text);

export function kotlin() {
  const all = parts(), list = (name, items) => `    val ${name}: List<Part> = listOf(\n${items.map((p) => `        Part(${quote(p.label)}, ${p.left}, ${p.top}, listOf(${p.rows.map(quote).join(", ")})),`).join("\n")}\n    )`;
  return `// ${NOTE}\npackage xyz.officenoun.ping.core\n\n/** The Office Noun's parts as letters: "." is nothing, "0" to "3" are tones from light to dark, and "g", "w" and "k" are noggles. */\ninternal object NounParts {\n    const val SIZE = ${SIZE}\n\n    /** A part, cut down to the box it fills. [left] and [top] say where the box sits on the grid. */\n    class Part(val label: String, val left: Int, val top: Int, val rows: List<String>)\n\n${["heads", "bodies", "accessories", "glasses"].map((name) => list(name, all[name])).join("\n\n")}\n}\n`;
}

export function swift() {
  const all = parts(), list = (name, items) => `    static let ${name}: [Part] = [\n${items.map((p) => `        Part(label: ${quote(p.label)}, left: ${p.left}, top: ${p.top}, rows: [${p.rows.map(quote).join(", ")}]),`).join("\n")}\n    ]`;
  return `// ${NOTE}\n\n/// The Office Noun's parts as letters: "." is nothing, "0" to "3" are tones from light to dark, and "g", "w" and "k" are noggles.\nenum NounParts {\n    static let size = ${SIZE}\n\n    /// A part, cut down to the box it fills. \`left\` and \`top\` say where the box sits on the grid.\n    struct Part {\n        let label: String\n        let left: Int\n        let top: Int\n        let rows: [String]\n    }\n\n${["heads", "bodies", "accessories", "glasses"].map((name) => list(name, all[name])).join("\n\n")}\n}\n`;
}

export const fresh = () => ({ kotlin: kotlin(), swift: swift() });

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const made = fresh();
  if (process.argv.includes("--write")) { for (const [name, url] of Object.entries(FILES)) { writeFileSync(url, made[name]); console.log(`wrote ${fileURLToPath(url)}`); } }
  else for (const [name, url] of Object.entries(FILES)) { let on = ""; try { on = readFileSync(url, "utf8"); } catch { /* not written yet */ } console.log(`${name}: ${on === made[name] ? "up to date" : "behind. run it with --write"}`); }
}
