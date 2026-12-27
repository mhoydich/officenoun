import test from 'node:test';
import assert from 'node:assert/strict';
import { duration, score, voices, floors, pulse, render, sampleRate } from '../public/hum/score.mjs';
import { wav } from '../scripts/hum-wav.mjs';
test('hum: complete 64-second score, six instruments and three floors',()=>{
 const notes=score();assert.equal(duration,64);assert.equal(notes.length,352);
 assert.deepEqual([...new Set(notes.map(n=>n.voice))].sort(),[...voices].sort());
 for(const n of notes){assert.equal(n.floor,floors[n.voice]);assert.ok(n.time>=0&&n.time<duration);assert.ok(n.length>0);assert.ok(n.gain>0&&n.gain<1);assert.ok(Number.isFinite(n.midi));}
 notes[0].time=999;assert.equal(score()[0].time,0);
});
test('hum: each visible pulse begins exactly at its note and wraps deterministically',()=>{
 for(const n of score()){assert.equal(pulse(n.voice,n.time),1);assert.equal(pulse(n.voice,n.time+duration),1);}
 for(const v of voices){assert.equal(pulse(v,12.125),pulse(v,76.125));assert.equal(pulse(v,-.125),pulse(v,63.875));}
});
test('hum: shared synthesis is repeatable, bounded, and equal to the sum of its stems',()=>{
 const rate=2000,mix=render(null,rate),sum=new Float32Array(mix.length);
 assert.equal(mix.length,duration*rate);assert.deepEqual(mix,render(null,rate));
 for(const v of voices){const stem=render(v,rate);assert.ok(stem.some(s=>s!==0));stem.forEach((s,i)=>sum[i]+=s);}
 mix.forEach((s,i)=>{assert.ok(Number.isFinite(s)&&Math.abs(s)<1);assert.ok(Math.abs(s-sum[i])<1e-6);});
 assert.equal(mix[0],0);assert.equal(mix.at(-1),0);
});
test('hum: WAV is mono 16-bit PCM with exact duration and matching samples',()=>{
 const samples=render(),b=wav(samples);
 assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WAVE');
 assert.equal(b.readUInt32LE(4),b.length-8);assert.equal(b.readUInt16LE(22),1);assert.equal(b.readUInt32LE(24),sampleRate);assert.equal(b.readUInt16LE(34),16);
 assert.equal(b.readUInt32LE(40),duration*sampleRate*2);
 for(let i=0;i<samples.length;i+=997)assert.equal(b.readInt16LE(44+i*2),Math.round(samples[i]*32767) || 0);
});

test("the Nouns in the building have their colors", async () => {
  const { readFileSync } = await import("node:fs");
  const page = readFileSync(new URL("../public/hum/hum.js", import.meta.url), "utf8");
  // office-noun.js hands out colors that already start with #
  assert.doesNotMatch(page, /'#'\s*\+\s*color/);
});

test('mix links round-trip all eight combinations and reject malformed values',async()=>{
 const {readMix,mixHash,readSaved,saveMix}=await import('../public/hum/state.mjs');
 for(let n=0;n<8;n++){const floors=[!!(n&1),!!(n&2),!!(n&4)];assert.deepEqual(readMix(mixHash(floors)),floors);}
 for(const value of ['',null,'#mix=1111','#mix=1x0','#mix=01'])assert.equal(readMix(value),null);
 let value;const storage={getItem:()=>value,setItem:(_,v)=>value=v};saveMix(storage,[true,false,true],true,true);
 assert.deepEqual(readSaved(storage),{enabled:[true,false,true],muted:true,still:true});value='{';assert.deepEqual(readSaved(storage),{});
 const blocked={getItem(){throw Error();},setItem(){throw Error();}};assert.deepEqual(readSaved(blocked),{});assert.doesNotThrow(()=>saveMix(blocked,[true,true,true],false,false));
});
test('drawing ticker keeps at most one callback and cancels it completely',async()=>{
 const {ticker}=await import('../public/hum/state.mjs');let id=0,calls=0;const pending=new Map();
 const clock=ticker(()=>calls++,(fn,delay)=>{pending.set(++id,{fn,delay});return id;},id=>pending.delete(id));
 assert.equal(pending.size,0);clock.next(50);clock.next(250);assert.equal(pending.size,1);assert.equal([...pending.values()][0].delay,250);
 clock.stop();assert.equal(pending.size,0);assert.equal(calls,0);clock.next(50);[...pending.values()][0].fn();assert.equal(calls,1);
});
test('every production-rate stem has a silent loop boundary',()=>{
 for(const voice of voices){const stem=render(voice);assert.equal(stem[0],0,voice);assert.equal(stem.at(-1),0,voice);}
});
