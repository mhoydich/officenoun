import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import films from "../lib/films.js";
import { N, SEG, START, T, at, coming, file, onNow, partAt, plan, playlist, shift, when } from "../lib/walls.js";
import { LEAD, PER, cuts, isKey, list, minute, tidy } from "../lib/youtube.js";
const PUBLIC = process.env.PUBLIC || "public", { reels, from: FROM } = films.at(-1), have = existsSync(PUBLIC + file(reels[0], 0));
const get = (seq) => { const p = plan(seq, films); return shift(new Uint8Array(readFileSync(PUBLIC + p.file)), p.ticks, p.cc); };
const probe = (bufs, what) => { const d = mkdtempSync(tmpdir() + "/w-"); writeFileSync(d + "/x.ts", Buffer.concat(bufs)); return execFileSync("ffprobe", ["-v", "error", "-select_streams", what, "-show_entries", "packet=pts,flags", "-of", "csv=p=0", d + "/x.ts"], { maxBuffer: 1 << 28 }).toString().trim().split("\n").map((l) => l.split(",")); };
const joins = (bufs) => { const last = {}; let bad = 0; for (const b of bufs) for (let o = 0; o < b.length; o += 188) { const pid = ((b[o + 1] & 31) << 8) | b[o + 2], c = b[o + 3] & 15; if ((b[o + 3] >> 4) & 1) { if (pid in last && c !== (last[pid] + 1) % 16) bad++; last[pid] = c; } } return bad; };

test("the list always has ten pieces, one after the other", () => {
  const now = START + 5e5, l = playlist(now).split("\n"), seqs = l.filter((x) => x.startsWith("walls/")).map((x) => parseInt(x.slice(6)));
  assert.equal(seqs.length, 10); seqs.forEach((s, i) => i && assert.equal(s, seqs[i - 1] + 1)); assert.equal(seqs.at(-1), at(now)); assert.ok(l.includes("#EXT-X-MEDIA-SEQUENCE:" + seqs[0]));
});
test("the reels take turns and then start again", () => {
  const order = Array.from({ length: reels.length * 2 }, (_, i) => plan((FROM + i) * N + 3, films).reel.v); assert.deepEqual(order.slice(0, reels.length), reels.map((r) => r.v)); assert.deepEqual(order.slice(reels.length), order.slice(0, reels.length));
});
const smooth = (seq, n = 3) => {
  const b = Array.from({ length: n }, (_, i) => get(seq + i)); assert.equal(joins(b), 0, "counters at " + seq);
  const v = probe(b, "v:0").map((x) => +x[0]), a = probe(b, "a:0").map((x) => +x[0]);
  v.forEach((p, i) => i && assert.equal((p - v[i - 1] + 2 ** 33) % 2 ** 33, 3000)); a.forEach((p, i) => i && assert.ok(Math.abs(((p - a[i - 1] + 2 ** 33) % 2 ** 33) - 1920) <= 1, "sound " + i + " " + (p - a[i - 1])));
  assert.equal(v.length, n * 900);
};
test("nothing jumps where one reel becomes the next, or where the show starts over", { skip: !have }, () => {
  for (const seq of [N * (FROM + 40) - 1, N * (FROM + reels.length * 7) - 1, N * 265 * Math.ceil((FROM + 1) / 265)] /* the last one is where a video clock runs out and starts again, after 26 and a half hours */) smooth(seq);
});
test("nothing jumps where a longer film takes over from the one before, or anywhere in the first round of it", { skip: !have }, () => {
  if (films.length > 1) { assert.equal(partAt(FROM - 1, films), films.at(-2).reels.length - 1, "the old one finishes its last part first"); assert.equal(partAt(FROM, films), 0); smooth(N * FROM - 2, 4); }
  for (let r = 0; r < reels.length; r++) smooth(N * (FROM + r) - 1); /* the end of the part before, the new first thirty seconds, and the old film after it */
  let last = {}; for (let seq = N * (FROM - 1); seq < N * (FROM + reels.length + 1); seq++) { const b = get(seq); for (let o = 0; o < b.length; o += 188) { const pid = ((b[o + 1] & 31) << 8) | b[o + 2], c = b[o + 3] & 15; if ((b[o + 3] >> 4) & 1) { if (pid in last) assert.equal(c, (last[pid] + 1) % 16, "piece " + seq); last[pid] = c; } } }
});
test("the counts in the list are the counts in the files", { skip: !have }, () => {
  for (const f of films) for (const r of f.reels) { const n = {}; for (let i = 0; i < N; i++) { const b = readFileSync(PUBLIC + file(r, i)); for (let o = 0; o < b.length; o += 188) if ((b[o + 3] >> 4) & 1) { const pid = ((b[o + 1] & 31) << 8) | b[o + 2]; n[pid] = (n[pid] ?? 0) + 1; } } assert.deepEqual(n, r.cc, r.v); }
});
test("youtube gets every second of it once, in order, a minute early", { skip: !have }, async () => {
  for (const base of [at(START + 900000), FROM * N - 4]) { /* some day, and the minutes when the longer film takes over */
  const t0 = START + base * SEG - LEAD, sent = [], lists = []; let clock;
  for (let m = 0; m < 4; m++) {
    clock = t0 + m * 60 + [0, 7, 1, 0][m];
    const r = await minute(t0 + m * 60, { base, load: async (n) => get(n), now: () => clock, sleep: async (ms) => { clock += ms / 1000; }, send: async (f, b) => { clock += 0.1; f.endsWith(".ts") ? sent.push([f, b.slice(), clock]) : lists.push(b); return 200; } });
    assert.deepEqual(r.said, []);
  }
  assert.equal(sent.length, 4 * 2 * PER); sent.forEach(([f], i) => assert.ok(f.endsWith("-" + i + ".ts"), f));
  const all = sent.map((x) => x[1]); assert.equal(joins(all), 0);
  const v = probe(all, "v:0"); assert.equal(v.length, 240 * 30); v.forEach((p, i) => i && assert.equal((p[0] - v[i - 1][0] + 2 ** 33) % 2 ** 33, 3000));
  for (const b of all.slice(0, 20)) { const p = probe([b], "v:0"); assert.match(p[0][1], /K/); assert.equal(((b[1] & 31) << 8) | b[2], 0); }
  sent.forEach(([, , at], i) => { const due = START + base * SEG + Math.floor(i / PER) * SEG + (i % PER) * 4; assert.ok(due - at > 45 && due - at <= LEAD, "file " + i + " was " + (due - at) + " s early"); });
  lists.forEach((l, i) => { const n = l.split("\n").filter((x) => x.endsWith(".ts")); assert.ok(n.length >= 1 && n.length <= 3); assert.ok(n.at(-1).endsWith("-" + i + ".ts")); });
  }
});
test("it stops for the minute if youtube says no, and carries on past a piece that won't load", async () => {
  const base = at(START + 900000), t = START + base * SEG - LEAD, still = { base, now: () => t, sleep: async () => {} }; let n = 0;
  const no = await minute(t, { ...still, load: async () => (have ? get(base) : null), send: async () => (n++, 401) }); if (have) { assert.equal(no.stopped, true); assert.equal(n, 2); }
  const gap = await minute(t, { ...still, load: async () => null, send: async () => 200 }); assert.equal(gap.said.length, 2);
});
test("the key is tidied, and nothing odd gets through", () => {
  assert.equal(tidy(" https://a.upload.youtube.com/http_upload_hls?cid=abcd-efgh-ijkl-mnop-qrst&copy=0&file= \n"), "abcd-efgh-ijkl-mnop-qrst"); assert.ok(isKey("abcd-efgh-ijkl-mnop-qrst")); assert.ok(!isKey("abc&cid=1")); assert.ok(!isKey(undefined));
});
test("what's on now matches the film", () => {
  const show = [0, 1].map((r) => Array.from({ length: 16 }, (_, k) => r * 100 + k)), z = START + T * 2 * 9;
  assert.equal(onNow(z + 3, show).now, null); assert.equal(onNow(z + 3, show).next, 0); assert.equal(onNow(z + 8.1, show).now, 0); assert.equal(onNow(z + 30.1, show).now, 1); assert.equal(onNow(z + 359, show).now, 15); assert.equal(onNow(z + 359, show).next, 100); assert.equal(onNow(z + T + 9, show).now, 100); assert.equal(onNow(z + 2 * T - 1, show).next, 0);
});
test("every piece has a short name of its own and a time it's on", async () => {
  const { default: show } = await import("../lib/show.js"), all = show.flat();
  assert.equal(all.length, reels.length * 16); assert.equal(new Set(all.map((p) => p.slug)).size, all.length); assert.equal(show.length, reels.length); show.forEach((row) => assert.equal(row.length, 16));
  for (const p of all) { assert.match(p.slug, /^[a-z0-9-]{2,60}$/); assert.ok(p.name && p.by && p.line && p.know, p.slug); assert.match(p.link, /^https:\/\//); p.x.forEach((x) => assert.match(x, /^\w{1,15}$/)); assert.doesNotMatch(p.line + p.know, /officenoun|\bbuy\b|worth it|to the moon/i); }
  const z = START + 1e6; for (const p of [all[0], all[17], all[127], all.at(-1)]) { const w = when(p.slug, z, show); assert.ok(w.next + 21 >= z && w.next < z + w.every); assert.equal(onNow(w.next + 5, show).now.slug, p.slug); assert.equal(when(p.slug, w.next + 5, show).now, true); assert.equal(when(p.slug, w.next + 22, show).next, w.next + w.every); }
  assert.equal(when("nope", z, show), null);
});
test("while a longer film is on its way, the new pictures already know when they're on, and the guide has no gaps", async () => {
  const { default: show } = await import("../lib/show.js"), day = START + FROM * T; if (films.length < 2) return; const old = films.at(-2).reels.length, fresh = show[old][3], first = show[0][0];
  assert.deepEqual([onNow(day - 1, show, films).part, onNow(day - 1, show, films).of, onNow(day - 1, show, films).next.slug], [old, old, first.slug]); assert.deepEqual([onNow(day + 9, show, films).part, onNow(day + 9, show, films).of, onNow(day + 9, show, films).now.slug], [1, reels.length, first.slug]);
  assert.equal(onNow(day + old * T - 1, show, films).next.slug, show[old][0].slug); assert.equal(onNow(day + old * T + 9, show, films).now.slug, show[old][0].slug);
  for (const early of [day - 7 * 3600, day - 60, day + 60]) { const w = when(fresh.slug, early, show, films); assert.equal(w.next, day + old * T + 8 + 22 * 3); assert.equal(w.every, reels.length * T); }
  assert.equal(when(first.slug, day - 60, show, films).next, day + 8); assert.equal(when(first.slug, day + 60, show, films).next, day + reels.length * T + 8); assert.equal(when(first.slug, day - 7 * 3600, show, films).every, old * T);
  const g = coming(day - 3600, show, films); g.forEach((x, i) => i && assert.equal(Date.parse(x.at) - Date.parse(g[i - 1].at), T * 1000)); assert.ok(Date.parse(g[0].at) / 1000 <= day - 3600); assert.ok(Date.parse(g.at(-1).at) / 1000 + T >= day - 3600 + 25 * 3600);
  for (const x of g) { const n = onNow(Date.parse(x.at) / 1000 + 9, show, films); assert.deepEqual([n.part, n.of], [x.part, x.of]); assert.ok(x.by.includes(n.now.by)); }
  assert.deepEqual([...new Set(g.map((x) => x.of))], [old, reels.length]);
});
test("a clip is twenty seconds of picture and sound, the same as the film", { skip: !have }, async () => {
  const { clip, needs } = await import("../lib/mp4.js"), d = mkdtempSync(tmpdir() + "/c-");
  for (const [r, k] of [[0, 0], [3, 9], [7, 15], [8, 6]]) {
    const b = clip(k, needs(k).map((piece) => ({ piece, b: new Uint8Array(readFileSync(PUBLIC + file(reels[r], piece))) }))); writeFileSync(d + "/x.mp4", b);
    const [v, a] = ["v:0", "a:0"].map((s) => execFileSync("ffprobe", ["-v", "error", "-count_frames", "-select_streams", s, "-show_entries", "stream=nb_read_frames,duration", "-of", "csv=p=0", d + "/x.mp4"]).toString().trim().split(",").map(Number));
    assert.deepEqual(v, [20, 600]); assert.ok(Math.abs(a[0] - 20) < 0.03 && a[1] >= 937 && a[1] <= 938, String(a)); assert.equal(execFileSync("ffmpeg", ["-v", "warning", "-i", d + "/x.mp4", "-f", "null", "-"], { stdio: ["ignore", "pipe", "pipe"] }).toString(), "");
  }
});
test("a picture that came after the long film has twenty seconds of its own, and it's at the same kind of address", async () => {
  const { default: extra, own } = await import("../lib/extra.js"), { default: show } = await import("../lib/show.js"), { onRequest } = await import("../functions/clip/[name].js"), all = show.flat(), old = new Set(all.map((p) => p.slug)), theirs = own.map((s) => all.find((p) => p.slug === s));
  const ask = (name, h = {}) => onRequest({ request: new Request("https://x.test/clip/" + name, { headers: h }), params: { name: name.split("?")[0] }, waitUntil() {}, env: { ASSETS: { fetch: async (u) => new Response(readFileSync("public" + new URL(u).pathname)) } } });
  for (const p of extra) assert.ok(!old.has(p.slug), p.slug + " is in the long film now");
  for (const p of [...extra, ...theirs]) {
    assert.deepEqual(Object.keys(p), Object.keys(show[0][0])); assert.doesNotMatch(p.line + p.know, /officenoun|\bsold\b|\bprice|\bpaid\b/i);
    const r = await ask(p.slug + ".mp4"), b = Buffer.from(await r.arrayBuffer()); assert.equal(r.status, 200); assert.equal(r.headers.get("content-type"), "video/mp4"); assert.equal(b.subarray(4, 8).toString(), "ftyp"); assert.ok(b.length < 6e6);
    const some = await ask(p.slug + ".mp4", { range: "bytes=0-99" }); assert.equal(some.status, 206); assert.equal((await some.arrayBuffer()).byteLength, 100); assert.match((await ask(p.slug + ".mp4?save")).headers.get("content-disposition"), /attachment/);
  }
  assert.equal((await ask("nobody-at-all.mp4")).status, 404);
});
test("the real ones: only the ten, only the artist's own files, and always sealed off", async () => {
  const { asked, onRequest, DOORS } = await import("../functions/real/[[path]].js"), { default: real } = await import("../lib/real.js"), { default: show } = await import("../lib/show.js"), { default: extra } = await import("../lib/extra.js");
  const known = new Set([...show.flat(), ...extra].map((p) => p.slug)); assert.equal(Object.keys(real).length, 10); for (const [slug, r] of Object.entries(real)) { assert.ok(known.has(slug), slug); assert.match(r.at, /^(Qm[1-9A-HJ-NP-Za-km-z]{44}|bafy[a-z2-7]{55})$/); }
  assert.deepEqual(asked("/real/horatio/"), { path: real.horatio.at + "/index.html", type: "text/html; charset=utf-8" }); assert.equal(asked("/real/horatio/js/main.js").type, "text/javascript; charset=utf-8"); assert.equal(asked("/real/yellowtail/").type, "image/svg+xml");
  for (const bad of ["/real/horatio/../QmOther/index.html", "/real/horatio/..%2fx.html", "/real/horatio/%2e%2e/x.html", "/real/horatio//x.html", "/real/horatio/js\\x.js", "/real/horatio/x.exe", "/real/horatio/js/", "/real/nobody/", "/real/constructor/", "/real/yellowtail/more.html", "/real/", "/realm/horatio/"]) assert.equal(asked(bad), null, bad);
  const old = [globalThis.fetch, globalThis.caches], kept = new Map(), went = []; let shut = 0;
  globalThis.caches = { default: { match: async (k) => kept.get(k.url)?.clone(), put: async (k, r) => void kept.set(k.url, r) } };
  globalThis.fetch = async (u) => { went.push(u); return DOORS.findIndex((d) => u.startsWith(d)) < shut ? new Response("<p>closed</p>", { status: 200, headers: { "content-type": "text/html" } }) : new Response("hello there", { headers: { "content-type": "application/octet-stream", "set-cookie": "a=b", "content-security-policy": "default-src 'none'" } }); };
  const ask = (path, o = {}) => onRequest({ request: new Request("https://x.test" + path, o), waitUntil: (p) => p });
  try {
    const r = await ask("/real/horatio/js/main.js"); assert.equal(r.status, 200); assert.equal(await r.text(), "hello there"); assert.equal(r.headers.get("content-security-policy"), "sandbox allow-scripts allow-pointer-lock"); assert.equal(r.headers.get("access-control-allow-origin"), "*"); assert.equal(r.headers.get("set-cookie"), null); assert.equal(went.length, 1);
    await ask("/real/horatio/js/main.js"); assert.equal(went.length, 1, "the second time it's already here");
    shut = 1; const s = await ask("/real/horatio/models/clocky.glb"); assert.equal(s.status, 200); assert.equal(s.headers.get("content-type"), "model/gltf-binary"); assert.equal(await s.text(), "hello there", "a door that says it's closed gets walked past");
    shut = 9; assert.equal((await ask("/real/horatio/models/other.glb")).status, 502); shut = 0;
    const part = await ask("/real/horatio/js/main.js", { headers: { range: "bytes=0-4" } }); assert.equal(part.status, 206); assert.equal(await part.text(), "hello"); assert.equal(part.headers.get("content-range"), "bytes 0-4/11");
    const slash = await ask("/real/horatio"); assert.equal(slash.status, 301); assert.equal(slash.headers.get("location"), "https://x.test/real/horatio/"); assert.equal((await ask("/real/nobody/")).status, 404); assert.equal((await ask("/real/horatio/", { method: "POST" })).status, 405);
  } finally { [globalThis.fetch, globalThis.caches] = old; }
});
test("an iphone can ask for a film a bit at a time, whoever's it is", async () => {
  const by = (await import("../functions/by/[name].js")).onRequest, tidy = (await import("../functions/tidy.mp4.js")).onRequest, sheet = (await import("../functions/cloth.mp4.js")).onRequest, env = { ASSETS: { fetch: async (u) => { const p = "public" + new URL(u).pathname; return existsSync(p) ? new Response(readFileSync(p), { headers: { "content-type": "video/mp4" } }) : new Response("<p>no", { status: 404, headers: { "content-type": "text/html" } }); } } };
  const ask = (path, o = {}) => (path.startsWith("/by/") ? by : path.startsWith("/cloth") ? sheet : tidy)({ request: new Request("https://x.test" + path, o), env, params: { name: path.slice(4) } });
  for (const path of ["/by/lucas.mp4", "/by/p1.mp4", "/tidy.mp4", "/cloth.mp4"]) {
    const size = readFileSync("public" + path).length, bit = await ask(path, { headers: { range: "bytes=0-1" } }), end = await ask(path, { headers: { range: "bytes=-500" } }), all = await ask(path), head = await ask(path, { method: "HEAD" });
    assert.deepEqual([bit.status, bit.headers.get("content-range"), (await bit.arrayBuffer()).byteLength, bit.headers.get("content-type")], [206, `bytes 0-1/${size}`, 2, "video/mp4"]);
    assert.deepEqual([end.status, end.headers.get("content-range"), (await end.arrayBuffer()).byteLength], [206, `bytes ${size - 500}-${size - 1}/${size}`, 500]);
    assert.deepEqual([all.status, all.headers.get("accept-ranges"), (await all.arrayBuffer()).byteLength], [200, "bytes", size]); assert.deepEqual([head.status, head.headers.get("content-length"), (await head.arrayBuffer()).byteLength], [200, String(size), 0]);
    assert.equal((await ask(path, { headers: { range: `bytes=${size}-` } })).status, 416);
  }
  assert.equal((await ask("/by/nobody-at-all.mp4")).status, 404); assert.equal((await ask("/by/../film.mp4")).status, 404); assert.equal((await ask("/by/lucas.mp4", { method: "POST" })).status, 405);
  const kept = async (path) => { const r = await by({ request: new Request("https://x.test" + path), env, params: { name: path.slice(4).split("?")[0] } }); return r.headers.get("content-disposition"); }; assert.equal(await kept("/by/lucas.mp4?save"), 'attachment; filename="lucas, on the wall.mp4"'); assert.equal(await kept("/by/lucas.mp4"), null);
  const old = await ask("/by/froggos.mp4"); assert.deepEqual([old.status, old.headers.get("location")], [302, "https://x.test/by/lucas.mp4"]);
});
