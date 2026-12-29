/* roll call: every office day's Noun, 1 to 130 (august 24 to december 31, 2026), as plain grids for film.py.
   node data.mjs SRC OUT   SRC holds office-noun.js, office-traits.js and the ten canon svgs from public/ */
import { readFileSync, writeFileSync } from "node:fs";
import vm from "node:vm";
const [src, out] = process.argv.slice(2), DAYS = 130, FIRST = Date.UTC(2026, 7, 24);
for (const f of ["office-traits.js", "office-noun.js"]) vm.runInThisContext(readFileSync(`${src}/${f}`, "utf8"));
const DEPARTMENTS = [["scheduling", "scheduler"], ["accounts", "accountant"], ["binding", "binder"], ["morale", "morale officer"], ["reception", "receptionist"], ["mailroom", "mail clerk"], ["it", "technician"], ["break room", "break room attendant"], ["drafting", "drafter"], ["systems", "systems clerk"]];
/* the same titles as the org chart in scripts/build.mjs, as they stand on day 130 */
function orgTitle(index, size, [dept, role]) {
  if (index === 0) return `head of ${dept}`;
  if (index === size - 1 && size > 1) return `intern, ${dept}`;
  if (index === 1) return `deputy head of ${dept}`;
  if (index === 2) return `senior ${role}`;
  if (index >= size - 4 && index <= size - 2) return `junior ${role}`;
  if (index >= 4) return `associate ${role}`;
  return role;
}
function canon(name) {
  const grid = Array.from({ length: 32 }, () => new Array(32).fill(null)), svg = readFileSync(`${src}/${name}.svg`, "utf8");
  for (const m of svg.matchAll(/<rect width="(\d+)" height="(\d+)" x="(\d+)" y="(\d+)" fill="(#[0-9a-fA-F]{6})" \/>/g)) {
    const [w, h, x, y] = m.slice(1, 5).map((n) => Number(n) / 10);
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) grid[j][i] = m[5];
  }
  return grid;
}
const size = DAYS / 10, days = [];
for (let day = 1; day <= DAYS; day++) {
  const n = OfficeNoun.forDay(day), dept = (day - 1) % 10, index = Math.floor((day - 1) / 10), date = new Date(FIRST + (day - 1) * 86400000);
  days.push({ day, dept, row: index, department: DEPARTMENTS[dept][0], title: orgTitle(index, size, DEPARTMENTS[dept]), traits: n.traitLine, date: date.toISOString().slice(0, 10),
    grid: n.canon ? canon(n.name) : n.grid });
}
if (days.at(-1).date !== "2026-12-31") throw new Error("day 130 should be new year's eve");
writeFileSync(out, JSON.stringify({ background: OfficeNoun.background, days }));
console.log(days.length, "nouns;", days[0].date, days[0].title, "to", days.at(-1).date, days.at(-1).title);
