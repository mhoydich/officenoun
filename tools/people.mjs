// One film for each person with two or more pieces on our walls: twenty seconds a piece, end to end, nothing encoded again.
//   node tools/people.mjs <the site's data/by.json> [name ...]     writes public/by/<name>.mp4
// It stops at seven, because X takes two minutes and twenty seconds. A picture that isn't on a reel yet comes from MINI, a folder of <slug>.ts, each a thirty-second reel of its own.
import { readFile, writeFile, mkdir } from "node:fs/promises";
import show from "../lib/show.js"; import films from "../lib/films.js"; import { file } from "../lib/walls.js"; import { open, box4, needs, SPAN } from "../lib/mp4.js";
const FPS = 30, PER = 48000 / 1024, { people } = JSON.parse(await readFile(process.argv[2], "utf8")); await mkdir("public/by", { recursive: true });
const only = process.argv.slice(3);
for (const who of people.filter((p) => p.pieces.length > 1 && (!only.length || only.includes(p.slug)))) {
  const some = who.pieces.slice(0, 7), last = some.length === 7 ? 594 : 600, video = [], audio = []; let set, sent = 0;
  for (const slug of some) {
    const r = show.findIndex((row) => row.some((p) => p.slug === slug)), k = r < 0 ? 0 : show[r].findIndex((p) => p.slug === slug), { from } = SPAN(k);
    const all = await Promise.all((r < 0 ? [0] : needs(k)).map(async (piece) => open(new Uint8Array(await readFile(r < 0 ? `${process.env.MINI}/${slug}.ts` : "public" + file(films.at(-1).reels[r], piece))), piece)));
    const mark = [all[0].sps, all[0].pps, all[0].asc].map((x) => Buffer.from(x).toString("hex")).join(); set ??= { ...all[0], mark }; if (set.mark !== mark) throw new Error(slug + " was made with other settings");
    const v = all.flatMap((p) => p.video).filter((f) => f.n >= from * FPS && f.n < from * FPS + last), a = all.flatMap((p) => p.audio).filter((f) => f.t >= from - 0.005); if (v.length !== last || !v[0].key) throw new Error(slug + " doesn't start clean");
    video.push(...v); const want = Math.round((video.length / FPS) * PER) - sent; audio.push(...a.slice(0, want)); sent += want;
  }
  const b = box4({ video, audio, sps: set.sps, pps: set.pps, asc: set.asc }); await writeFile(`public/by/${who.slug}.mp4`, b); console.log(who.slug, some.length, (video.length / FPS).toFixed(1) + "s", (b.length / 1e6).toFixed(1) + " MB");
}
