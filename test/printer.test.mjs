import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFileSync, statSync } from "node:fs";
import * as C from "../public/printer/cards.js";
const at = (p) => new URL("../public/" + p, import.meta.url), read = (p) => readFileSync(at(p), "utf8"), box = vm.createContext({}); box.window = box; vm.runInContext(read("billion/data.js"), box);
const D = box.OfficeStaffData, K = [D.images.bodies, D.images.accessories, D.images.heads, D.images.glasses], art = (n) => C.nounFor(K, D.palette, n), page = read("printer/index.html") + read("printer/printer.js");
const NAMES = ["Bo", "Ana", "@averylonghandle", "Maria del Carmen Hernández-Ortiz", "WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW", "中村 ひかり", "o'neil & sons"];
test("every stock takes every name, front and back, and nothing runs off the card", async () => {
  const a = await art("ana");
  for (const [id] of C.STOCKS) for (const name of NAMES) for (const side of ["front", "back"]) {
    const s = C.card(C.make({ name, stock: id, title: "secretary of the interior of this jacket", line: "x.com/averylonghandle_and_then_some" }), a, side); assert.match(s, /^<svg [^>]+>.+<\/svg>$/s); assert.doesNotMatch(s, /NaN|undefined|Infinity/);
    for (const m of s.matchAll(/<text x="([\d.-]+)" y="([\d.-]+)" font-family="([^"]+)" font-weight="(\d+)"( font-style="italic")? font-size="([\d.]+)" fill="[^"]+"(?: text-anchor="(\w+)")?(?: letter-spacing="([\d.-]+)")?[^>]*>([^<]*)</g)) {
      const [, x, y, fam, wt, it, z, anc, ls, t] = m; if (+z > 400) continue; /* the giant letter on "headline" is meant to run off */
      const face = { Jost: "jost" + wt[0], "IBM Plex Mono": "plex", Limelight: "lime", Yellowtail: "tail", "Abril Fatface": "abril", Monoton: "mono", "Bodoni Moda": it ? "bodi" : "bod", "Poiret One": "poiret" }[fam], w = C.wide(face, t.replace(/&amp;/g, "&").replace(/&#39;/g, "'"), (+ls || 0) / z) * z, left = anc === "middle" ? x - w / 2 : anc === "end" ? x - w : +x;
      assert.ok(left >= 20 && left + w <= C.W - 20, `${id} ${side} "${t}" ${left.toFixed()} to ${(left + w).toFixed()}`); assert.ok(+y > 20 && +y <= C.H - 12, `${id} "${t}" at ${y}`); assert.ok(+z >= 11, `${id} "${t}" at size ${z}`);
    }
  }
});
test("a name is all it takes, and the same name always gets the same card", () => {
  const a = C.make({ name: "  ana  " }), b = C.make({ name: "ana" }); assert.deepEqual(a, b); assert.ok(C.TITLES.includes(a.title)); assert.match(a.line, /^ext\. \d{3,4}$/); assert.equal(a.stock, "monday"); assert.equal(C.make({ name: "ana", stock: "nope" }).stock, "monday");
  assert.equal(new Set(C.TITLES).size, C.TITLES.length); for (const t of C.TITLES) assert.ok(t.length <= 44, t);
});
test("a card fits in a link and comes out the same", () => {
  for (const [i, name] of NAMES.entries()) for (const x of [{}, { title: "dean of soup. and salad", line: "a.b/c?d=e#f" }]) { const c = C.make({ name, stock: C.STOCKS[i][0], ...x }), k = C.keyOf(c); assert.match(k, /^[A-Za-z0-9%_.-]+$/); assert.deepEqual(C.make(C.parse("#" + k)), c); }
  assert.equal(C.keyOf(C.make({ name: "ana", stock: "bank" })), "ana.-.-.4"); for (const bad of ["", "#", "ana", "ana.-.-.x", "-.-.-.1", "%zz...1", "a.b.c.d.e"]) assert.equal(C.parse(bad), null, bad);
});
test("what somebody types can't turn into markup", async () => {
  const s = C.card(C.make({ name: '<img src=x onerror="a()">', title: "</text><script>", line: "a & b", stock: "memo" }), await art("x")); assert.doesNotMatch(s, /<img|<script|onerror="/); assert.match(s, /a &amp; b/);
});
test("the Noun is the one that name gets everywhere else", async () => {
  const c = vm.createContext({ module: { exports: {} }, encodeURIComponent, decodeURIComponent }); vm.runInContext(read("two/two.js"), c); const { createHash } = await import("node:crypto");
  for (const name of ["mike", "officenoun", "paraxenod", "ana"]) { const p = [...c.module.exports.picks(createHash("sha256").update(name).digest().readUInt32BE(0), K.map((k) => k.length))]; if (K[2][p[2]][0] === "void") p[2]++; const cols = new Set(); p.forEach((n, i) => { const b = K[i][n][1].match(/../g).map((x) => parseInt(x, 16)); for (let j = 6; j < b.length; j += 2) if (b[j]) cols.add("#" + D.palette[b[j]]); }); const mine = [...(await art("@" + name.toUpperCase())).matchAll(/fill="(#[0-9a-f]+)"/gi)].map((m) => m[1]); assert.ok(mine.length > 3); for (const q of mine) assert.ok(cols.has(q), name + " " + q); }
});
test("no coin, no sign-up, and it says where the letters came from", () => {
  assert.doesNotMatch(page, /\$OFFICENOUN|8eR2JE36|memecoin|pump\.fun|localStorage/i); assert.match(page, /not affiliated with Nouns DAO/); assert.match(page, /The lettering is open/); statSync(at("printer/card.jpg")); for (const f of ["limelight", "yellowtail", "abril-fatface", "monoton", "bodoni-moda-700", "bodoni-moda-500-italic", "poiret-one"]) assert.ok(statSync(at(`printer/type/${f}.woff2`)).size > 4000);
});

import {readyFonts,fontBytes} from '../public/printer/export.js';
test('names normalize accents and never split a grapheme at their limit',()=>{
 assert.equal(C.clean('e\u0301',1),'é');assert.equal(C.clean('👩🏽‍💻X',1),'👩🏽‍💻');
 for(const name of ['ليلى أحمد','אביגיל לוי','中村 ひかり','e\u0301'.repeat(34)])assert.deepEqual(C.make(C.parse('#'+C.keyOf(C.make({name})))),C.make({name}));
});
test('export waits for fonts and rejects failures instead of timing out to a fallback',async()=>{
 let resolve,finished=false;const pending=new Promise(r=>resolve=r),fonts=[{load:()=>pending}];fonts.ready=Promise.resolve();
 const task=readyFonts(fonts).then(()=>finished=true);await Promise.resolve();assert.equal(finished,false);resolve();await task;assert.equal(finished,true);
 await assert.rejects(readyFonts([{load:()=>Promise.reject(Error('offline'))}]),/offline/);
});
test('font download failures retry; successful bytes are reused',async()=>{
 let calls=0;const fetcher=async()=>{calls++;return {ok:calls>1,arrayBuffer:async()=>new Uint8Array([65,66]).buffer};};
 await assert.rejects(fontBytes('test-font',fetcher));assert.equal(await fontBytes('test-font',fetcher),'QUI=');assert.equal(await fontBytes('test-font',fetcher),'QUI=');assert.equal(calls,2);
});
