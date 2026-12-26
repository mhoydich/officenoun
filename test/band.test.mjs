import test from 'node:test';
import assert from 'node:assert/strict';
import {seconds,beat,players,events,wrap,frequency,activity,sample,sound} from '../public/scenes/band/score.js';
test('band score: five eight-bar movements, office ensemble and solo bookends',()=>{
 assert.equal(seconds,40*4*beat);assert.equal(beat,60/100);
 assert.equal(new Set(players).size,8);assert.deepEqual(new Set(events.map(e=>e.player)),new Set(players));
 assert(events.filter(e=>e.time<4.8||e.time>=91.2).every(e=>e.player==='stapler'));
 assert.equal(new Set(events.filter(e=>e.time>=88.8&&e.time<91.2).map(e=>e.player)).size,8);
 assert.deepEqual(new Set(events.filter(e=>e.player==='phones').map(e=>e.voice)),new Set([0,1,2,3]));
 for(const e of events){assert(e.time>=0&&e.time+e.duration<seconds);assert(Number.isFinite(e.pitch));assert(e.duration>0);assert(Object.isFrozen(e));}
 assert(Object.isFrozen(events));
 const melodies=events.filter(e=>e.player==='band');assert(melodies.length>80);assert(melodies.every(e=>[0,2,4,5,7,9,10].includes(e.pitch%12)));
});
test('band time and animation envelopes are stateless, periodic, and match note lifetimes',()=>{
 assert.equal(wrap(-1),95);assert.equal(wrap(96),0);assert.throws(()=>wrap(NaN));assert.equal(frequency(69),440);
 for(const e of events){assert(activity(e.player,e.time+.02,e.voice).strength>0);assert(sample(e,0,24000)===0);assert(sample(e,e.duration,24000)===0);}
 for(const p of players)for(const t of [0,.1,12.4,51,95.9]){
  const a=activity(p,t);assert(a.strength>=0&&a.strength<=1);assert(Math.abs(a.strength-activity(p,t+96).strength)<1e-10);
 }
 assert.deepEqual(activity('band',95),{strength:0,progress:0});
});
test('eight different whole Nouns from the hello staff sheets',async()=>{
 const {cast}=await import('../public/scenes/band/scene.js');assert.equal(cast.length,8);assert.equal(new Set(cast.map(String)).size,8);
 for(const [sheet,i] of cast){assert(['day','night'].includes(sheet));assert(Number.isInteger(i)&&i>=0&&i<14);}
});
test('full production-rate stereo render is finite, click-free at the seam, and below ceiling',()=>{
 const a=sound(44100);assert.equal(a.left.length,seconds*44100);assert.equal(a.right.length,a.left.length);
 let peak=0,energy=0,stereo=0,delta=0;
 for(let i=0;i<a.left.length;i++){assert(Number.isFinite(a.left[i])&&Number.isFinite(a.right[i]));peak=Math.max(peak,Math.abs(a.left[i]),Math.abs(a.right[i]));energy+=a.left[i]**2;stereo+=Math.abs(a.left[i]-a.right[i]);if(i)delta=Math.max(delta,Math.abs(a.left[i]-a.left[i-1]));}
 assert(peak<.8&&peak>.08);assert(Math.sqrt(energy/a.left.length)>.005);assert(stereo>10);assert(delta<.3);
 for(const channel of [a.left,a.right]){assert.equal(channel[0],0);assert.equal(channel.at(-1),0);assert(channel.slice(-4410).every(v=>v===0));}
});
test('synthesis repeats exactly and rejects unsupported rates',()=>{
 assert.deepEqual(sound(8000),sound(8000));for(const rate of [0,7999,44100.5,NaN,192001])assert.throws(()=>sound(rate));
 for(const e of events.slice(0,15))assert.equal(sample(e,.01,44100),sample(e,.01,44100));
});
test('scene contract: cached layers, complete frames, arbitrary order and loop seam',async()=>{
 const previousDocument=globalThis.document,previousFont=globalThis.FontFace,previousImage=globalThis.Image;
 let id=0;const log=[];
 const context=()=>new Proxy({}, {set(o,k,v){log.push(['set',k,v]);o[k]=v;return true;},get(o,k){if(k==='createLinearGradient'||k==='createRadialGradient')return()=>({addColorStop(){}});return k in o?o[k]:(...args)=>log.push([k,...args.map(a=>a&&typeof a==='object'?a.id:a)]);}});
 globalThis.document={createElement:()=>({id:++id,getContext:context}),fonts:{add(){}}};globalThis.FontFace=class{async load(){return this;}};globalThis.Image=class{width=448;height=32;async decode(){}};
 try{
  const scene=await import('../public/scenes/band/scene.js');assert.deepEqual(scene.size,{w:1280,h:720});assert.equal(scene.seconds,96);
  await scene.load();const layers=id;await scene.load();assert.equal(id,layers);assert.equal(layers,3);
  const ctx=context(),record=t=>{log.length=0;scene.draw(ctx,t);return JSON.stringify(log);};
  for(const t of [0,.1,4.81,19.21,40,64.85,88.83,95.99]){const first=record(t);record(53);assert.equal(record(t),first);}
  assert.equal(record(0),record(96));assert.equal(record(-1),record(95));assert.equal(id,layers);
  for(let frame=0;frame<2880;frame++){
   scene.draw(ctx,frame/30);
   assert(log.every(command=>command.every(arg=>typeof arg!=='number'||Number.isFinite(arg))));log.length=0;
  }
 }finally{globalThis.document=previousDocument;globalThis.FontFace=previousFont;globalThis.Image=previousImage;}
});
