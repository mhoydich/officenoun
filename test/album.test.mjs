import test from 'node:test';
import assert from 'node:assert/strict';
import {TRACKS,duration,pitch,position,score,instrument,measure,render,wav} from '../public/album/score.mjs';
import {artState,drawArt} from '../public/album/art.mjs';
import {readFile} from 'node:fs/promises';
test('eight distinct complete scores, keys, tempos, meters, melodies and instruments',()=>{
 assert.equal(TRACKS.length,8);
 for(const field of ['id','key','bpm','meter','voice','melody','rhythm'])assert.equal(new Set(TRACKS.map(t=>JSON.stringify(t[field]))).size,8,field);
 const fingerprints=TRACKS.map(t=>t.melody.slice(1).map((n,i)=>pitch(t,n)-pitch(t,t.melody[i])).join(','));assert.equal(new Set(fingerprints).size,8);
 for(const t of TRACKS){assert.ok(duration(t)>=60&&duration(t)<=120);assert.equal(pitch(t,0),t.root);assert.equal(pitch(t,-7),t.root-12);assert.ok(Math.abs(position(t,-1)-(duration(t)-1))<1e-9);assert.equal(position(t,duration(t)),0);const notes=score(t);assert.deepEqual(notes,score(t));assert.ok(notes.length>100);assert.ok(notes.every(e=>e.at>=0&&e.at<duration(t)&&e.length>0&&e.amp>0&&Math.abs(e.pan)<=1));for(let i=1;i<notes.length;i++)assert.ok(notes[i].at>=notes[i-1].at);}
});
test('every instrument starts and ends at zero, and is finite between',()=>{for(let v=0;v<18;v++){assert.equal(instrument(v,0,0,1),0);assert.equal(Math.abs(instrument(v,2,1,1)),0);assert.ok(Number.isFinite(instrument(v,3,.2,1)));}});
test('full stereo renders: length, headroom, comparable RMS, quiet seams and deterministic PCM',()=>{
 const levels=[];
 for(const track of TRACKS){const audio=render(track,44100);assert.equal(audio.channels[0].length,Math.round(duration(track)*44100));assert.ok(audio.peak<=.701&&audio.peak>.15);assert.ok(audio.db>-24&&audio.db<-18);levels.push(audio.db);
 for(const c of audio.channels){assert.ok(c.every(Number.isFinite));assert.ok(Math.abs(c[0]-c.at(-1))<.025,`${track.id} seam`);}
 assert.deepEqual(measure(audio.channels),{peak:audio.peak,rms:audio.rms,db:audio.db});
 const bytes=wav(audio),dv=new DataView(bytes.buffer);assert.equal(new TextDecoder().decode(bytes.slice(0,4)),'RIFF');assert.equal(dv.getUint32(24,true),44100);assert.equal(dv.getUint16(22,true),2);assert.equal(dv.getUint32(40,true),audio.channels[0].length*4);assert.equal(bytes.length,44+audio.channels[0].length*4);
 if(track.id==='lift')assert.deepEqual(audio.channels,render(track,44100).channels);
 console.log(`${track.id}: ${audio.duration.toFixed(2)}s, peak ${audio.peak.toFixed(3)}, RMS ${audio.db.toFixed(2)} dBFS`);
 }
 assert.ok(Math.max(...levels)-Math.min(...levels)<1.5);
 assert.throws(()=>render(TRACKS[0],100),RangeError);assert.throws(()=>render({},44100),RangeError);
});
test('art clock is repeatable, periodic and every drawing executes in node',()=>{
 for(let i=0;i<8;i++) {assert.deepEqual(artState(i,0),artState(i,duration(TRACKS[i])));assert.deepEqual(artState(i,3),artState(i,3));const calls=[];const ctx=new Proxy({canvas:{width:512}},{get:(o,k)=>k in o?o[k]:(...a)=>calls.push([k,...a]),set:(o,k,v)=>{o[k]=v;return true;}});drawArt(ctx,i,3);assert.ok(calls.some(c=>c[0]==='fillRect'));assert.equal(calls[0][0],'save');assert.equal(calls.at(-1)[0],'restore');assert.ok(calls.flat().filter(x=>typeof x==='number').every(Number.isFinite));}
});
test('local assets, usable static list, worker and filming hooks',async()=>{
 const page=await readFile(new URL('../public/album/index.html',import.meta.url),'utf8');assert.equal((page.match(/data-track=/g)||[]).length,8);assert.match(page,/role="status"/);assert.match(page,/<noscript>/);
 const app=await readFile(new URL('../public/album/app.mjs',import.meta.url),'utf8');assert.match(app,/window.draw=draw/);assert.match(app,/prefers-reduced-motion/);assert.match(app,/new Worker/);
 const scene=await readFile(new URL('../public/album/scene.mjs',import.meta.url),'utf8');assert.match(scene,/\.\.\/hum\/vendor\/three-used.module.min.js/);
});

test('saved record survives valid state and ignores blocked or malformed storage',async()=>{
 const {restoreRecord,saveRecord,linkedRecord}=await import('../public/album/transport.mjs');let value;
 const storage={getItem:()=>value,setItem:(_,v)=>value=v};
 for(let i=0;i<8;i++)assert.equal(linkedRecord('#track='+TRACKS[i].id,TRACKS),i);
 for(const hash of ['', '#track=missing','#track=rain&x=1'])assert.equal(linkedRecord(hash,TRACKS),-1);
 saveRecord(storage,TRACKS[4].id,23.5,true);assert.deepEqual(restoreRecord(storage,TRACKS),{index:4,offset:23.5,muted:true});
 value='{';assert.equal(restoreRecord(storage,TRACKS),null);
 value=JSON.stringify({id:TRACKS[1].id,offset:-4});assert.equal(restoreRecord(storage,TRACKS).offset,0);
 const blocked={getItem(){throw Error();},setItem(){throw Error();}};assert.equal(restoreRecord(blocked,TRACKS),null);assert.doesNotThrow(()=>saveRecord(blocked,'lift',0,false));
});
test('lock-screen transport installs supported actions even when one is unavailable',async()=>{
 const {mediaControls}=await import('../public/album/transport.mjs');const installed=[];let next=0;
 const session={setActionHandler(name,fn){if(name==='seekto')throw Error();installed.push(name);fn();}};
 mediaControls(session,{title:'record'},{seekto(){},nexttrack(){next++;},previoustrack(){next--;},play(){next++;}});
 assert.deepEqual(installed,['nexttrack','previoustrack','play']);assert.equal(next,1);assert.equal(session.metadata.title,'record');assert.doesNotThrow(()=>mediaControls(null,null,{}));
});

test('media element plays worker output, pauses in place and cancels idle frames',async()=>{
 const {runInNewContext}=await import('node:vm');const helpers=await import('../public/album/transport.mjs');
 const elements=new Map(),frames=new Map();let next=0,worker,record;
 const el=id=>{if(!elements.has(id))elements.set(id,{setAttribute(){},addEventListener(){}});return elements.get(id);};
 class Audio{constructor(){record=this;this.currentTime=0;this.volume=1;this.events={};}play(){return Promise.resolve();}pause(){this.events.pause?.();}load(){}removeAttribute(){}addEventListener(k,f){this.events[k]=f;}}
 class Worker{constructor(){worker=this;}postMessage(){}terminate(){}}
 const source=(await readFile(new URL('../public/album/app.mjs',import.meta.url),'utf8')).replace(/^import .*;$/gm,'').replaceAll('import.meta.url',JSON.stringify('http://localhost/album/app.mjs')).replace("await import('./art.mjs')","({drawArt(){}})").replace("await import('./scene.mjs')","({createScene(){return {draw(){}};}})");
 const window={addEventListener(){}};
 await runInNewContext(`(async()=>{${source}})()`,{...helpers,TRACKS,duration,position,wav,Audio,Worker,window,navigator:{},location:{href:'http://localhost/album/'},URL,Blob,Float32Array,
 document:{getElementById:el,querySelectorAll:()=>[],fonts:{ready:Promise.resolve()},addEventListener(){},hidden:false},
 localStorage:{getItem(){throw Error();},setItem(){throw Error();}},matchMedia:()=>({matches:false,addEventListener(){}}),performance:{now:()=>0},
 setInterval:()=>1,clearInterval(){},requestAnimationFrame:fn=>{frames.set(++next,fn);return next;},cancelAnimationFrame:id=>frames.delete(id)});
 assert.equal(frames.size,0);await el('play').onclick();assert.equal(window.album.state().busy,true);
 const preparing=worker;await el('play').onclick();assert.equal(worker,preparing,'duplicate play does not abandon a worker');
 worker.onmessage({data:{request:1,bytes:new Uint8Array(44)}});await new Promise(setImmediate);
 assert.equal(window.album.state().playing,true);assert.equal(record.loop,true);assert.equal(frames.size,1);
 record.currentTime=19;await el('play').onclick();assert.equal(window.album.state().time,19);assert.equal(window.album.state().playing,false);
 const frame=[...frames.values()][0];frames.clear();frame();assert.equal(frames.size,0);
 assert.throws(()=>window.album.select(8));
 el('play').onclick();window.album.select(1);await new Promise(setImmediate);assert.equal(window.album.state().playing,false);assert.equal(window.album.state().track,TRACKS[1].id);
});
