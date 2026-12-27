/* the finished pieces, with tonight's numbers already on the panel, so there's never an empty one */
import { readFileSync, writeFileSync } from "node:fs"; import * as p from "/tmp/live/live-lib/floor/paint.js";
const D = "/tmp/wk/all/live/", O = "/tmp/live/public/live/r124/", raw = (f) => { const b = readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const L = p.letters(raw(D + "glyphs.bin")), a = new Uint8Array(raw(D + "a.yuv")), b = new Uint8Array(raw(D + "b.yuv")), s = JSON.parse(readFileSync(D + "state.json")), now = Date.now() / 1000; let ms = 0;
for (let i = 0; i < 60; i++) { const t = new Uint8Array(raw(`/tmp/wk/all/sega/${String(i).padStart(3, "0")}.ts`)), spots = raw(O + String(i).padStart(3, "0") + ".bin"), q = performance.now(); const two = i % 6 < 4 ? [p.numbers(a, L, s, now), p.numbers(a, L, s, now + 3)] : [p.sold(b, L, s, now), p.sold(b, L, s, now + 3)]; p.put(t, spots, two); ms += performance.now() - q; writeFileSync(O + String(i).padStart(3, "0") + ".ts", t); }
console.log("ms a piece", (ms / 60).toFixed(1)); for (const f of ["glyphs.bin", "a.yuv", "b.yuv"]) writeFileSync(O + f, readFileSync(D + f));
