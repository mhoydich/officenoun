/**
 * Draws public/day/<weekday>.gif, the version of the day machine that works inside a post, and public/day/card.png.
 * Not part of the build. To run it again: npm i --no-save @resvg/resvg-wasm, have ffmpeg on the path, then
 * node scripts/day-gifs.mjs
 *
 * One reel moves at a time, three steps a second, on one flat color, so no part of the picture changes more than
 * once a second. Keep it that way: fast flashing color can hurt people.
 */
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Resvg, initWasm } from '@resvg/resvg-wasm';
import * as D from '../public/day/core.js';

const need = createRequire(import.meta.url), out = new URL('../public/day/', import.meta.url);
await initWasm(await readFile(need.resolve('@resvg/resvg-wasm/index_bg.wasm')));
const png = (svg, width) => Buffer.from(new Resvg(svg, { fitTo: { mode: 'width', value: width }, font: { loadSystemFonts: false } }).render().asPng());
const rays = (x, y, r) => `<g fill="#fff" opacity=".2">${Array.from({ length: 14 }, (_, i) => { const a = (i * Math.PI) / 7, q = (t) => `${Math.round(x + r * Math.cos(t))} ${Math.round(y + r * Math.sin(t))}`; return `<path d="M${x} ${y}L${q(a)}L${q(a + Math.PI / 14)}z"/>`; }).join('')}</g>`;
const line = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${D.INK}"/>`;

function frame(day, p) {
  const head = day + '.', what = /\.$/.test(D.WHAT[p.what]) ? D.WHAT[p.what] : D.WHAT[p.what] + '.', size = D.wrap(what, 700, 82, 1072).length > 2 ? 70 : 82, top = `close your eyes. count to three. open them.`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 1500"><rect width="1200" height="1500" fill="${D.SUITS[p.suits[0]]}"/>${rays(600, 700, 1300)}`
    + D.text(top, 64, 132, 1072 / D.measure(top)) + line(64, 166, 1072, 9)
    + D.text(head, 58, 391, Math.min(256, 1064 / D.measure(head, 700, -30)), { track: -30 }) + D.scene(p, 64, 468, 1072, 528)
    + D.text(D.WHO[p.who], 62, 1080, 80, { track: -15 }) + D.text(`was ${D.WHERE[p.where]} and`, 64, 1152, 60, { weight: 500 })
    + D.wrap(what, 700, size, 1072).map((l, i) => D.text(l, 64, 1256 + i * size * 1.04, size, { track: -8 })).join('')
    + D.text(`that was your ${day}.`, 64, 1450, 46) + D.text('officenoun.xyz/day', 1136, 1450, 34, { anchor: 'end' }) + '</svg>';
}
/** a fixed shuffle, so running this twice draws the same files */
const deal = (list, seed) => { const a = [...list]; let s = seed; for (let i = a.length - 1; i > 0; i--) { s = (s * 48271) % 2147483647; const j = s % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const of = (n, suit) => Array.from({ length: n }, (_, i) => i).filter((i) => i % 4 === suit);

const WEEK = { monday: 3, tuesday: 0, wednesday: 2, thursday: 1, friday: 3, saturday: 0, sunday: 2 };
const only = process.argv.slice(2);
for (const [n, [day, suit]] of Object.entries(WEEK).entries()) {
  if (only.length && !only.includes(day)) continue;
  const who = deal(of(D.WHO.length, suit), 101 + n), what = deal(of(D.WHAT.length, suit), 211 + n), eight = deal(of(D.WHERE.length, suit), 307 + n), where = [...eight, ...eight.slice(1).reverse().slice(0, 7)];
  const dir = await mkdtemp(join(tmpdir(), 'day-'));
  for (let k = 0; k < 45; k++) {
    const p = D.pull(D.numberOf(who[Math.floor((k + 2) / 3) % 15], where[Math.floor((k + 1) / 3) % 15], what[Math.floor(k / 3) % 15]));
    await writeFile(join(dir, `f${String(k).padStart(3, '0')}.png`), png(frame(day, p), 540));
  }
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '3', '-i', join(dir, 'f%03d.png'), '-vf', 'split[a][b];[a]palettegen=max_colors=96:stats_mode=full[p];[b][p]paletteuse=dither=none:diff_mode=rectangle', '-loop', '0', new URL(`${day}.gif`, out).pathname]);
  await rm(dir, { recursive: true });
}
if (!only.length || only.includes('card')) {
  const p = D.pull(1), words = D.wrap('a slot machine that only pays out in days at the office.', 700, 47, 440);
  await writeFile(new URL('card.png', out), png(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630"><rect width="1200" height="630" fill="${D.SUITS[0]}"/>${rays(344, 300, 1200)}${D.scene(p, 0, 0, 688, 630)}${D.text('pull a day.', 722, 142, 96, { track: -25 })}${line(726, 190, 420, 7)}${words.map((l, i) => D.text(l, 725, 256 + i * 53, 47, { track: -8 })).join('')}${D.text('officenoun.xyz/day', 725, 588, 34)}</svg>`, 1200));
}
