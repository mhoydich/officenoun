import test from 'node:test';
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
test('only one tile opens and all return flush between turns',()=>{
 for(const t of [0,4,8,12,16])assert.equal(tileState(t).open,0);
 const visited=new Set();for(let t=0;t<16;t+=.05){const s=tileState(t);assert.ok(s.open>=0&&s.open<=1);assert.ok(s.index>=0&&s.index<36);visited.add(s.index);}assert.equal(visited.size,4);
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
