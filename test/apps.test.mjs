import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
const at = (f) => new URL("../public/" + f, import.meta.url), read = (f) => readFileSync(at(f), "utf8");
const kept = {}; globalThis.localStorage ??= { getItem: (k) => kept[k] ?? null, setItem: (k, v) => { kept[k] = v; } };
const { APPS, GROUPS, been, visit, nextDoor } = await import("../public/apps/list.js");
const page = read("apps/index.html");

test("twelve apps, four to a group, each with its moving picture on the shelf", () => {
  assert.equal(APPS.length, 12); assert.equal(new Set(APPS.map((a) => a.id)).size, 12);
  for (const g of GROUPS) assert.equal(APPS.filter((a) => a.group === g.id).length, 4);
  for (const a of APPS) {
    assert.ok(page.includes(`data-app="${a.id}" href="${a.url}"`), a.id); assert.ok(page.includes(a.line), a.line);
    for (const e of ["mp4", "jpg"]) { const f = at(`apps/clips/${a.id}.${e}`); assert.ok(existsSync(f), a.id + e); assert.ok(statSync(f).size < 300000, a.id + e); }
  }
});
test("next door walks through all twelve once, then says so", () => {
  let id = "sit"; const seen = [id];
  for (let n = nextDoor(id, seen); n; n = nextDoor(id, seen)) { id = n.id; assert.ok(!seen.includes(id)); seen.push(id); }
  assert.equal(seen.length, 12);
});
test("where you've been is kept on the phone, once each, latest last", () => {
  visit("sit"); visit("hum"); visit("sit"); visit("not-an-app"); assert.deepEqual(been(), ["hum", "sit"]);
  assert.doesNotMatch(read("apps/list.js") + read("apps/next.js") + read("apps/apps.js"), /fetch\(|sendBeacon|XMLHttp/);
});
test("our own apps carry the joining piece and a home-screen icon", () => {
  for (const a of APPS.filter((x) => x.url.startsWith("https://officenoun.xyz/"))) {
    const html = read(`${a.id}/index.html`); assert.match(html, new RegExp(`src="/apps/next.js" data-app="${a.id}"`)); assert.ok(html.includes(`/apps/icons/${a.id}-192.png`)); assert.doesNotMatch(html, /README\.md/);
    const m = JSON.parse(read(`apps/m/${a.id}.webmanifest`)); assert.equal(m.start_url, `/${a.id}/`); for (const i of m.icons) assert.ok(existsSync(at(i.src.slice(1))));
  }
});
test("no coin on the shelf", () => { assert.doesNotMatch(page + read("apps/next.js") + read("apps/list.js"), /OFFICENOUN|\$[A-Z]{3,}|coin/); });

const {watchClips,readShelf}=await import('../public/apps/list.js');
test('clips load only in view, pause when hidden, and obey motion changes',()=>{
 let intersect,allowed=true;const events={},env={document:{hidden:false,addEventListener:(n,f)=>events[n]=f},addEventListener:(n,f)=>events[n]=f,IntersectionObserver:class{constructor(f){intersect=f;}observe(){}}};
 const v={src:'',playing:false,play(){this.playing=true;return Promise.resolve();},pause(){this.playing=false;}};
 const sync=watchClips([v],()=> 'local.mp4',()=>allowed,env);assert.equal(v.src,'');
 intersect([{target:v,isIntersecting:true,intersectionRatio:.1}]);assert.equal(v.src,'');
 intersect([{target:v,isIntersecting:true,intersectionRatio:.5}]);assert.equal(v.playing,true);
 env.document.hidden=true;events.visibilitychange();assert.equal(v.playing,false);env.document.hidden=false;events.visibilitychange();assert.equal(v.playing,true);
 allowed=false;sync();assert.equal(v.playing,false);allowed=true;intersect([{target:v,isIntersecting:false,intersectionRatio:0}]);assert.equal(v.playing,false);
});
test('shelf restoration rejects malformed or blocked session storage',()=>{
 assert.deepEqual(readShelf(()=>JSON.stringify({y:420,still:true})),{y:420,still:true});
 for(const value of ['null','{}','{"y":-1,"still":true}','{"y":1,"still":"false"}','bad'])assert.equal(readShelf(()=>value),null);
 assert.equal(readShelf(()=>{throw Error('blocked');}),null);
});
test('shelf has its own manifest using existing local icons',()=>{
 const m=JSON.parse(read('apps/m/apps.webmanifest'));assert.equal(m.start_url,'/apps/');assert.equal(m.scope,'/apps/');for(const icon of m.icons)assert.ok(existsSync(at(icon.src.slice(1))));
});
