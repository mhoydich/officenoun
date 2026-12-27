import test from 'node:test';
import assert from 'node:assert/strict';
import {stretches,routine,frame,clock,calendar,pose} from '../public/stretch/logic.mjs';
import {readFileSync} from 'node:fs';
test('all ten stretches have written steps and static guide entries',()=>{
 assert.equal(stretches.length,10);assert.equal(new Set(stretches.map(s=>s.name)).size,10);
 const guide=readFileSync(new URL('../public/stretch/guide.html',import.meta.url),'utf8');
 stretches.forEach(s=>{assert.equal(s.steps.length,3);assert.ok(guide.includes(s.name));s.steps.forEach(step=>assert.ok(guide.includes(step)));});
});
test('routines offer unhurried, unique movements and end with looking away',()=>{
 for(const m of [1,3,5]){const r=routine(m);assert.equal(r.length,new Set(r).size);assert.equal(r.at(-1),9);assert.ok(m*60/r.length>=20);}
 assert.deepEqual(routine(5),[0,1,2,3,4,5,6,7,8,9]);for(const m of [0,2,NaN,'1'])assert.throws(()=>routine(m));
});
test('timer boundaries, clamping, completion and single-stretch mode',()=>{
 assert.equal(frame(1,-5).remaining,60);assert.equal(frame(1,19.999).index,0);assert.equal(frame(1,20).index,1);assert.equal(frame(1,40).index,9);
 for(const m of [1,3,5]){const end=frame(m,m*60);assert.equal(end.done,true);assert.equal(end.remaining,0);assert.equal(end.stepRemaining,0);assert.deepEqual(frame(m,9999),end);}
 for(let i=0;i<10;i++){assert.equal(frame(1,0,i).index,i);assert.equal(frame(1,30,i).done,true);}
 assert.throws(()=>frame(1,NaN));assert.throws(()=>frame(1,0,10));assert.throws(()=>frame(1,0,-1));
});
test('clock rounds up and pads seconds',()=>{assert.equal(clock(0),'0:00');assert.equal(clock(.1),'0:01');assert.equal(clock(60),'1:00');assert.equal(clock(299.1),'5:00');assert.throws(()=>clock(-1));assert.throws(()=>clock(Infinity));});
test('calendar uses UTC, exact duration, CRLF and a single event',()=>{
 const now=new Date('2026-12-25T00:00:00Z'),start=new Date('2027-01-01T23:59:00-08:00');
 for(const m of [1,3,5]){const text=calendar(start,m,now);assert.ok(text.includes('DTSTART:20270102T075900Z\r\n'));assert.ok(text.endsWith('END:VCALENDAR\r\n'));assert.equal(text.split('BEGIN:VEVENT').length,2);assert.ok(text.includes(`DTEND:20270102T080${m-1}00Z`));assert.ok(!/(?<!\r)\n/.test(text));assert.ok(text.split('\r\n').every(l=>Buffer.byteLength(l)<=75));}
 assert.throws(()=>calendar(now,1,now));assert.throws(()=>calendar(new Date('bad'),1,now));assert.throws(()=>calendar(start,2,now));assert.equal(calendar(start,3,now),calendar(start,3,now));
});
test('every pose stays whole with drawing clearance throughout its cycle',()=>{
 const signatures=new Set();
 for(let i=0;i<10;i++){signatures.add(JSON.stringify(pose(i,1)));for(let t=0;t<Math.PI*2;t+=.05){for(const [key,point] of Object.entries(pose(i,t))){const margin=key==='head'?12:4;assert.ok(point.every(Number.isFinite));assert.ok(point[0]>=margin&&point[0]<=160-margin);assert.ok(point[1]>=margin&&point[1]<=180-margin);}}}
 assert.equal(signatures.size,10);assert.throws(()=>pose(-1,0));assert.throws(()=>pose(10,0));assert.throws(()=>pose(0,NaN));
});
test('the class: six different whole Nouns, and every pose draws in both layouts',async()=>{
 const {cast,draw,wide,tall}=await import('../public/stretch/scene.mjs');assert.equal(new Set(cast.map(String)).size,6);
 const log=[],ctx=new Proxy({}, {get:(o,k)=>k==='createLinearGradient'?()=>({addColorStop(){}}):(...a)=>{log.push([k,...a]);},set:()=>true}),sheets={day:{},night:{}};
 for(const size of [wide,tall])for(let i=0;i<10;i++)for(const phase of [0,1.6,4.7]){log.length=0;draw(ctx,size,sheets,{index:i,phase,playing:true});
  assert.equal(log.filter(c=>c[0]==='drawImage').length,size===wide?6:4);assert.equal(log.filter(c=>c[0]==='save').length,log.filter(c=>c[0]==='restore').length);assert(log.flat().every(v=>typeof v!=='number'||Number.isFinite(v)));}
});

test('wall clock includes sleep, pauses exactly and rejects malformed saved time',async()=>{
 const {elapsedAt}=await import('../public/stretch/logic.mjs');
 assert.equal(elapsedAt(7,1000,true,46000),52);
 assert.equal(elapsedAt(7,1000,false,46000),7);
 assert.equal(elapsedAt(7,1000,true,0),7);
 assert.equal(elapsedAt(null,undefined,true,46000),0);
 assert.equal(frame(1,elapsedAt(0,1000,true,121000)).done,true);
});

test('session stops scheduling when idle or hidden, catches up after sleep, and tolerates blocked storage',async()=>{
 const {runInNewContext}=await import('node:vm');
 const logic=await import('../public/stretch/logic.mjs');
 let now=1000,next=0,wakeRequests=0,releaseWake;const pending=new Map(),listeners={},elements=new Map();
 const element=id=>{if(!elements.has(id))elements.set(id,{dataset:{},setAttribute(){},addEventListener(type,fn){this[type]=fn;},getContext(){return null;}});return elements.get(id);};
 const document={hidden:false,getElementById:element,querySelectorAll:()=>[],addEventListener:(type,fn)=>listeners[type]=fn};
 const source=readFileSync(new URL('../public/stretch/app.mjs',import.meta.url),'utf8').replace(/^import .*;$/gm,'');
 runInNewContext(source,{...logic,document,window:{addEventListener(){}},navigator:{wakeLock:{request(){wakeRequests++;return new Promise(resolve=>releaseWake=resolve);}}},location:{search:''},URLSearchParams,
 localStorage:{getItem(){throw Error('blocked');},setItem(){throw Error('blocked');}},Date:{now:()=>now},
 matchMedia:()=>({matches:false,addEventListener(){}}),wide:{w:1200,h:720},tall:{w:720,h:960},load:()=>Promise.resolve(null),
 setTimeout:fn=>{pending.set(++next,fn);return next;},clearTimeout:id=>pending.delete(id)});
 assert.equal(pending.size,0);
 element('start').click();assert.equal(pending.size,1);
 listeners.visibilitychange();listeners.visibilitychange();assert.equal(wakeRequests,1);
 document.hidden=true;listeners.visibilitychange();assert.equal(pending.size,0);
 now+=45000;document.hidden=false;listeners.visibilitychange();assert.equal(element('time').textContent,'0:15');assert.equal(pending.size,1);
 listeners.click({target:{closest:()=>null}});assert.equal(element('start').textContent,'resume');assert.equal(pending.size,0);
 element('start').click();now+=20000;listeners.visibilitychange();assert.equal(element('start').textContent,'start again');assert.equal(pending.size,0);
 let released=0;releaseWake({release(){released++;return Promise.resolve();}});await new Promise(setImmediate);assert.equal(released,1,'late wake grant is released after completion');
});
