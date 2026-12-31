// cuts room.264 into 250 pieces of six seconds, with the desks' box taken out of them. node pack.mjs ROOM.264 OUT
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { clip, read } from "../../scripts/open-race-pack.mjs";
const [, , from, out] = process.argv, film = read(await readFile(from)), n = 180; let t = 0, most = 0;
if (film.pics.length !== 45000) throw new Error("twenty-five minutes is 45,000 pictures, and this is " + film.pics.length);
await mkdir(out, { recursive: true });
for (let i = 0; i < film.pics.length; i += n) { const b = clip({ bits: film.bits, pics: film.pics.slice(i, i + n) }); t += b.length; most = Math.max(most, b.length); await writeFile(`${out}/r-${String(i / n).padStart(3, "0")}.bin`, b); }
console.log(`250 pieces, ${(t / 1e6).toFixed(1)} MB, the biggest ${(most / 1e3).toFixed(0)} KB`);
