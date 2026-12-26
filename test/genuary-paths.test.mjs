import test from 'node:test';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {network,kettleState,tileState,queueState,ribbon,phase} from '../public/genuary/paths-core.js';
import * as kettle from '../public/genuary/18/piece.js';
import * as tiles from '../public/genuary/24/piece.js';
import * as queue from '../public/genuary/28/piece.js';
// Record actual canvas commands: detects frame history and seam differences.
function recording(){const commands=[];const ctx=new Proxy({}, {get:(_,key)=>(...args)=>commands.push([key,...args]),set:(_,key,value)=>{commands.push([key,value]);return true;}});return {ctx,commands};}
for(const [name,mod,state] of [['kettle',kettle,kettleState],['tiles',tiles,tileState],['queue',queue,queueState]]){
 test(`${name}: full drawing is deterministic, seeks out of order, and closes`,()=>{
  const render=t=>{const {ctx,commands}=recording();mod.draw(ctx,t);return commands;};
  assert.deepEqual(render(0),render(mod.seconds));
  const middle=render(mod.seconds*.6);render(2.35);assert.deepEqual(render(mod.seconds*.6),middle);
  assert.notDeepEqual(render(0),middle);
  for(const t of [0,1.25,4,9.5,-2])assert.deepEqual(render(t),render(t+mod.seconds));
  assert.deepEqual(state(0),state(mod.seconds));
  for(let t=0;t<mod.seconds;t+=.25)for(const cmd of render(t))for(const v of cmd)if(typeof v==='number')assert.ok(Number.isFinite(v));
 });
}
test('seeded attraction fixes every desk and the capital; routes really bundle',()=>{
 const a=network();assert.deepEqual(a,network());assert.notDeepEqual(a,network(19));
 a.roads.forEach((road,i)=>{assert.deepEqual(road[0],a.desks[i]);assert.deepEqual(road.at(-1),a.capital);});
 const distance=roads=>roads.reduce((n,r,i)=>n+(i?Math.hypot(r[25][0]-roads[i-1][25][0],r[25][1]-roads[i-1][25][1]):0),0);
 assert.ok(distance(a.roads)<distance(a.straight));
 assert.equal(kettleState(0).bundle,0);assert.equal(kettleState(18).bundle,0);
});
test('ceiling builds from one to two to all, with one late closure',()=>{
 const count=t=>tileState(t).opens.filter(o=>o>0).length;
 assert.equal(count(0),0);assert.equal(count(1.5),1);assert.equal(count(2.5),2);
 assert.ok(tileState(11.5).opens.every(o=>o===1));assert.equal(tileState(11.5).panorama,1);
 assert.equal(count(16),1);assert.equal(count(19.5),0);
 for(let t=0;t<20;t+=.025){const s=tileState(t);assert.ok(s.opens.every(o=>o>=0&&o<=1));if(s.noun>0){assert.equal(s.opens[20],1);assert.equal(s.panorama,0);}}
});
test('every ceiling aperture has its own miniature composition',()=>{
 const scenes=Array.from({length:36},(_,i)=>{const {ctx,commands}=recording();tiles.scene(ctx,i,tileState(9.5));return JSON.stringify(commands);});
 assert.equal(new Set(scenes).size,36);
});
test('queue has fine independent strands, opaque crossings, and successive plant growth',()=>{
 assert.ok(queue.strandCount>=30);
 assert.deepEqual(queue.crossings(10),[.5]);assert.deepEqual(queue.crossings(0),[]);
 assert.ok(queueState(5).growth<queueState(10).growth);assert.ok(queueState(10).growth<queueState(14).growth);
 for(let j=0;j<queue.strandCount;j++)assert.deepEqual(queue.strand(.3,0,j),queue.strand(.3,20,j));
 const {ctx,commands}=recording();queue.draw(ctx,10);
 const mask=commands.findIndex(c=>c[0]==='fill');assert.ok(mask>0);
 assert.ok(commands.slice(mask+1).filter(c=>c[0]==='stroke').length>=queue.strandCount);
 assert.ok(commands.filter(c=>c[0]==='lineWidth').every(c=>c[1]<=2));
});
test('exact captions, local resources, noindex, and readable canvas typography',()=>{
 const lines={18:'nobody planned the roads. everybody just wanted tea.',24:'the ceiling is fine. please stop looking at it.',28:"we've passed this plant before."};
 for(const [day,line] of Object.entries(lines)){
  const html=readFileSync(new URL(`../public/genuary/${day}/index.html`,import.meta.url),'utf8');
  assert.ok(html.includes(`<footer><p>${line}</p>`));assert.match(html,/<meta name="robots" content="noindex">/);
  assert.doesNotMatch(html,/(?:src|href)="https?:/);
  const mod={18:kettle,24:tiles,28:queue}[day],{ctx,commands}=recording();mod.draw(ctx,7.15);
  for(const c of commands.filter(c=>c[0]==='font'))assert.ok(Number(c[1].match(/(\d+)px/)[1])>=26);
 }
});
test('ribbon returns every strand to its place, with a smooth seam',()=>{
 for(let i=0;i<=100;i++){const u=i/100;assert.deepEqual(ribbon(u,0,30),ribbon(u,20,30));const a=ribbon(u,19.9999,30),b=ribbon(u,.0001,30);assert.ok(Math.hypot(a[0]-b[0],a[1]-b[1])<.001);}
 assert.equal(queueState(0).fold,0);assert.equal(queueState(10).fold,1);
});
test('invalid capture times fail explicitly',()=>{for(const t of [NaN,Infinity,-Infinity])assert.throws(()=>phase(t,18),TypeError);});

test('player honors reduced motion, pauses captures, resumes, and stops when hidden',async()=>{
 const {mount}=await import('../public/genuary/paths-player.js');
 const saved=Object.fromEntries(['document','window','matchMedia','requestAnimationFrame','cancelAnimationFrame'].map(k=>[k,globalThis[k]]));
 const handlers={},requests=new Map(),frames=[];let id=0;
 const {ctx}=recording(),button={setAttribute(k,v){this[k]=v;},addEventListener(k,fn){handlers[k]=fn;}};
 const media={matches:true,addEventListener(k,fn){handlers.media=fn;}};
 try{
  globalThis.window={};globalThis.document={hidden:false,fonts:{load:async()=>[]},querySelector:s=>s==='canvas'?{getContext:()=>ctx}:button,addEventListener(k,fn){handlers[k]=fn;}};
  globalThis.matchMedia=()=>media;globalThis.requestAnimationFrame=fn=>{requests.set(++id,fn);return id;};globalThis.cancelAnimationFrame=n=>requests.delete(n);
  await mount(18,(_,t)=>frames.push(t),10);
  assert.deepEqual(frames,[10]);assert.equal(requests.size,0);assert.equal(button['aria-pressed'],'true');
  handlers.click();assert.equal(requests.size,1);assert.equal(button['aria-pressed'],'false');
  window.piece.draw(3);assert.equal(requests.size,0);assert.equal(frames.at(-1),3);
  window.piece.draw(0);assert.equal(frames.at(-1),0);
  handlers.click();assert.equal(requests.size,1);
  document.hidden=true;handlers.visibilitychange();assert.equal(requests.size,0);
  document.hidden=false;handlers.visibilitychange();assert.equal(requests.size,1);
  media.matches=true;handlers.media();assert.equal(requests.size,0);
 }finally{for(const [k,v]of Object.entries(saved))if(v===undefined)delete globalThis[k];else globalThis[k]=v;}
});
