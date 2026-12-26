import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import {createFrameLoop} from '../public/build/frame-loop.js';
import {references,localReference} from '../scripts/speed-inventory.mjs';

test('frame loop has one pending frame, rests when inactive and resumes without catch-up',()=>{
 let active=true,id=0;const queue=new Map(),deltas=[];
 const loop=createFrameLoop({request:fn=>{queue.set(++id,fn);return id;},cancel:id=>queue.delete(id),active:()=>active,render:d=>deltas.push(d)});
 const step=t=>{const [id,fn]=queue.entries().next().value;queue.delete(id);fn(t);};
 loop.sync();loop.sync();assert.equal(queue.size,1);step(100);step(116);step(10000);assert.deepEqual(deltas,[0,.016,.05]);
 active=false;loop.sync();assert.equal(queue.size,0);loop.sync();assert.equal(queue.size,0);
 active=true;loop.sync();step(90000);assert.equal(deltas.at(-1),0);
 active=false;step(91000);assert.equal(queue.size,0);assert.equal(deltas.length,4);
});
test('a scene may stop during its own render',()=>{let active=true,pending;const loop=createFrameLoop({request:fn=>{pending=fn;return 0;},cancel:()=>{},active:()=>active,render:()=>{active=false;}});loop.sync();pending(10);assert.equal(active,false);});
test('inventory resolves resources, not links or external data',()=>{
 assert.deepEqual(references('<a href="print.jpg">print</a><img src="thumb.webp"><script src="app.js"></script><link rel="stylesheet" href="app.css">','.html'),['thumb.webp','app.js','app.css']);
 assert.deepEqual(references("import {a} from './a.js'; import('./later.js'); x{src:url(../font.woff2)}",'.js'),['./a.js','./later.js','../font.woff2']);
 assert.equal(localReference('../font.woff2','/page/index.html'),'/font.woff2');assert.equal(localReference('https://elsewhere.test/a','/page/'),null);
});
async function worker({online=true,entries={},keys=['stamp-v2','stamp-v3','ducks-v4','office-useful-v1']}={}){
 const handlers={},deleted=[],writes=[],fetches=[];const cache={match:async r=>entries[typeof r==='string'?r:r.url],put:async(r,res)=>writes.push([r.url,await res.text()]),addAll:async()=>{}};
 vm.runInNewContext(await readFile(new URL('../public/stamps/sw.js',import.meta.url),'utf8'),{URL,Response,Promise,self:{location:new URL('https://office.test/stamps/sw.js'),addEventListener:(n,fn)=>handlers[n]=fn,skipWaiting:async()=>{},clients:{claim:async()=>{}}},caches:{open:async()=>cache,keys:async()=>keys,delete:async k=>deleted.push(k)},fetch:async(r,options)=>{fetches.push(options);if(!online)throw Error('offline');return new Response('fresh');}});
 async function get(path,mode='cors',method='GET'){let result;const waits=[];handlers.fetch({request:{url:'https://office.test'+path,mode,method},respondWith:p=>result=p,waitUntil:p=>waits.push(p)});const res=await result;await Promise.all(waits);return res;}
 return {handlers,deleted,writes,fetches,get};
}
test('stamp worker keeps other apps caches and revalidates fresh responses',async()=>{const w=await worker();let done;w.handlers.activate({waitUntil:p=>done=p});await done;assert.deepEqual(w.deleted,['stamp-v2']);assert.equal(await (await w.get('/stamps/')).text(),'fresh');assert.equal(w.fetches[0].cache,'no-cache');assert.deepEqual(w.writes,[['https://office.test/stamps/','fresh']]);assert.equal(await w.get('/stamps/','cors','POST'),undefined);});
test('offline cache uses exact queries and never substitutes HTML for missing assets',async()=>{const w=await worker({online:false,entries:{'./':new Response('shell'),'https://office.test/stamps/app.js?v=1':new Response('old')}});assert.equal(await (await w.get('/stamps/app.js?v=1')).text(),'old');assert.equal((await w.get('/stamps/app.js?v=2')).type,'error');assert.equal((await w.get('/stamps/missing.png')).type,'error');assert.equal(await (await w.get('/stamps/index.html','navigate')).text(),'shell');assert.equal((await w.get('/stamps/missing','navigate')).type,'error');});
test('responsive previews preserve original links and intrinsic dimensions',async()=>{const images=JSON.parse(await readFile(new URL('../docs/performance/speed-images.json',import.meta.url)));assert.equal(images.length,8);for(const i of images){const html=await readFile(new URL('../public'+i.page,import.meta.url),'utf8');assert.ok(html.includes(`href="${i.original}"`));assert.ok(html.includes(`${i.original} ${i.width}w`));assert.ok(html.includes(`width="${i.width}" height="${i.height}"`));for(const v of i.variants){assert.ok(v.bytes<i.bytes);assert.ok((await readFile(new URL(`../public${i.page.replace('index.html','')}${v.file}`,import.meta.url))).length===v.bytes);}}});
