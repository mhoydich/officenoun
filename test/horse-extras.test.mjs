import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import vm from "node:vm";
import { rules } from "../scripts/form-book.mjs";
import { buildHorsePages } from "../scripts/horse-pages.mjs";

const src = name => readFile(new URL("../public/track/extras/" + name, import.meta.url), "utf8");
const window = {};
vm.runInNewContext(await src("files.js"), { window, TextEncoder });
const { gif, zip, crc } = window.FILES;

// Reads back the first frame, so the packing is checked by something that didn't do it.
function unpack(file, w, h) {
  const bits = (file[10] & 7) + 1; let at = 13 + 3 * (1 << bits);
  while (file[at] !== 0x2c) { at += 2; while (file[at]) at += file[at] + 1; at++; }
  at += 10; const min = file[at++], data = [];
  while (file[at]) { data.push(...file.slice(at + 1, at + 1 + file[at])); at += file[at] + 1; }
  const clear = 1 << min, out = []; let size = min + 1, dict, was = null, bit = 0;
  const reset = () => { dict = Array.from({ length: clear + 2 }, (_, i) => [i]); size = min + 1; was = null; };
  reset();
  for (;;) {
    let code = 0; for (let i = 0; i < size; i++, bit++) code |= (data[bit >> 3] >> (bit & 7) & 1) << i;
    if (code === clear) { reset(); continue; }
    if (code === clear + 1) break;
    const entry = dict[code] || [...was, was[0]]; out.push(...entry);
    if (was && dict.length < 4096) dict.push([...was, entry[0]]);
    if (dict.length === 1 << size && size < 12) size++;
    was = entry;
  }
  assert.equal(out.length, w * h); return out;
}

test("a gif keeps every dot, even when the picture's busy enough to fill the table", () => {
  const w = 128, h = 128, data = new Uint8Array(w * h * 4); let n = 7;
  const want = []; for (let i = 0; i < w * h; i++) { n = n * 16807 % 2147483647; const k = n % 90; want.push(k); if (k) data.set([k, k * 2, 9, 255], i * 4); }
  const file = gif([{ data }, { data }], w, h), got = unpack(file, w, h);
  assert.equal(String.fromCharCode(...file.slice(0, 6)), "GIF89a"); assert.equal(file.at(-1), 0x3b);
  got.forEach((k, i) => assert.equal(k ? file[13 + k * 3] : 0, want[i]));
});

test("the zip's sums and offsets are right", () => {
  const enc = new TextEncoder(); assert.equal(crc(enc.encode("123456789")), 0xcbf43926);
  const z = zip([{ name: "a.txt", data: enc.encode("hay") }, { name: "東.txt", data: enc.encode("oats") }]), v = new DataView(z.buffer), end = z.length - 22;
  assert.equal(v.getUint32(end, true), 0x06054b50); assert.equal(v.getUint16(end + 10, true), 2);
  assert.equal(v.getUint32(v.getUint32(end + 16, true), true), 0x02014b50);
});

test("every horse has an extras page, and so does one you've made yourself", async t => {
  const dir = await mkdtemp(join(tmpdir(), "horse-extras-")); t.after(() => rm(dir, { recursive: true, force: true }));
  await buildHorsePages(dir, "https://officenoun.xyz");
  const { HORSES } = await rules(), page = p => readFile(join(dir, "track/horse", p, "index.html"), "utf8");
  for (const [i, h] of [...HORSES].entries()) {
    const html = await page(`${i + 1}/extras`);
    assert.ok(html.includes(h.name)); assert.ok(html.includes(`data-id="${i}"`)); assert.doesNotMatch(html, /undefined|NaN|noindex/);
    assert.ok((await page(String(i + 1))).includes(`href="/track/horse/${i + 1}/extras/"`));
  }
  assert.match(await page("yours/extras"), /noindex[\s\S]*bring\/choices\.js/);
});

test("it's all drawn here. nothing's fetched and nothing's sent", async () => {
  for (const f of ["files.js", "extras.js"]) assert.doesNotMatch(await src(f), /innerHTML|outerHTML|document\.write|fetch\(|sendBeacon|XMLHttpRequest|WebSocket|eval\(|document\.cookie/);
});
