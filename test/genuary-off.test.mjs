import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import '../public/office-traits.js';import '../public/office-noun.js';
import {pixels,pose,seconds as holiday} from '../public/genuary/27/model.js';
import {score,state,mechanism,sampleAt,renderSamples,seconds as copier} from '../public/genuary/23/model.js';
import {validate,landscape,sun,seconds as mountains} from '../public/genuary/13/model.js';
const path=p=>new URL('../public/genuary/'+p,import.meta.url);
const sample=JSON.parse(readFileSync(path('13/sample.json'),'utf8'));
const cells=pixels(OfficeNoun.forDay(27).grid);
test('every occupied Noun pixel leaves, stays inside the square, and returns to its own exact cell',()=>{
 assert.ok(cells.length>200);assert.equal(new Set(cells.map(p=>p.id)).size,cells.length);
 cells.forEach((p,i)=>{const first=pose(p,i,0);assert.equal(first.x,first.home.x);assert.equal(first.y,first.home.y);
 for(const t of [16,17.9,18,36,-18])assert.deepEqual(pose(p,i,t),first);
 const vacation=pose(p,i,8);assert.equal(vacation.away,1);assert.notDeepEqual([vacation.x,vacation.y],[first.x,first.y]);
 for(let t=0;t<18;t+=.125){const s=pose(p,i,t);assert.ok(s.x>=0&&s.x+18<1080&&s.y>=0&&s.y+18<1080);}
 });
});
test('holiday has no collisions throughout its beach activities',()=>{
 for(const t of [6.5,8,10.5]){
 const spots=cells.map((p,i)=>pose(p,i,t));
 for(let i=0;i<spots.length;i++)for(let j=i+1;j<spots.length;j++)assert.ok(Math.abs(spots[i].x-spots[j].x)>=12||Math.abs(spots[i].y-spots[j].y)>=12);
 }
});
test('poses, score, and mountains are deterministic out of order and close their loops',()=>{
 const lines=validate(sample);
 for(const t of [0,.125,3.5,7,12.25]){
 const poses=cells.map((p,i)=>pose(p,i,t));cells.map((p,i)=>pose(p,i,9));assert.deepEqual(cells.map((p,i)=>pose(p,i,t)),poses);
 assert.deepEqual(cells.map((p,i)=>pose(p,i,t+holiday)),poses);
 assert.deepEqual(state(t),state(t+copier));assert.equal(sampleAt(t),sampleAt(t+copier));
 assert.deepEqual(landscape(lines,t),landscape(lines,t+mountains));assert.deepEqual(sun(t),sun(t+mountains));
 }
 assert.deepEqual(landscape(lines,0),landscape(lines,mountains));
 const a=landscape(lines,.00001),b=landscape(lines,mountains-.00001);assert.ok(Math.max(...a.flatMap((r,j)=>r.map((v,i)=>Math.abs(v-b[j][i]))))<.001);
});
test('score highlight describes exactly the sounding event; samples are finite and repeatable',()=>{
 assert.equal(score.length,32);
 for(let i=0;i<32;i++){assert.equal(state(i*.5+.125).step,i);assert.equal(state(i*.5+.125).active,score[i].pitch>=0);assert.equal(state(i*.5+.45).active,false);assert.equal(sampleAt(i*.5+.45),0);}
 const a=renderSamples(8000),b=renderSamples(8000);assert.deepEqual(a,b);assert.equal(a.length,16*8000);
 assert.ok(a.every(Number.isFinite));assert.ok(Math.max(...a.subarray(0,8000))>.1);assert.ok(a.every(v=>Math.abs(v)<.5));assert.equal(a[0],0);assert.equal(a.at(-1),0);
 assert.throws(()=>renderSamples(0),RangeError);
});
test('sample is labeled honestly, has valid dimensions, and the inline JSON matches the file',()=>{
 assert.equal(validate(sample).length,24);assert.deepEqual(validate({...sample,kind:'recorded lines'}),sample.lines);
 const html=readFileSync(path('13/index.html'),'utf8');assert.deepEqual(JSON.parse(html.match(/<script id="sample" type="application\/json">(.*?)<\/script>/s)[1]),sample);
 assert.throws(()=>validate({...sample,lines:[[NaN]]}),TypeError);
});
test('pages have their own assets, local fonts, noindex, accessible controls, and separate whole Nouns',()=>{
 const heads=[27,28,19].map(d=>OfficeNoun.forDay(d).parts.head.filename);assert.equal(new Set(heads).size,3);
 for(const day of [27,23,13]){const html=readFileSync(path(`${day}/index.html`),'utf8'),js=readFileSync(path(`${day}/piece.js`),'utf8'),css=readFileSync(path(`${day}/piece.css`),'utf8');
 assert.match(html,/<meta name="robots" content="noindex">/);assert.match(html,/width="1080" height="1080"/);assert.match(html,/id="still"/);assert.match(css,/Jost/);assert.doesNotMatch(html+js,/\bfetch\(|localStorage|innerHTML|https?:\/\//);
 }
});
test('each public draw API emits identical canvas commands at the seam and on random access',async()=>{
 let commands=[];
 const g=new Proxy({}, {get:(_,key)=>(...args)=>{assert.ok(args.every(a=>typeof a!=='number'||Number.isFinite(a)),`${key}: finite coordinates`);commands.push([key,...args]);},set:(_,key,value)=>{commands.push([key,value]);return true;}});
 const button={textContent:'',setAttribute(){}};
 globalThis.window={};globalThis.matchMedia=()=>({matches:false,addEventListener(){}});globalThis.requestAnimationFrame=()=>0;
 globalThis.document={hidden:false,fonts:{ready:Promise.resolve()},querySelector(selector){return selector==='canvas'?{getContext:()=>g}:selector==='#sample'?{textContent:JSON.stringify(sample)}:selector==='#sound'?null:button;}};
 try{for(const day of [27,23,13]){
  const {piece}=await import(`../public/genuary/${day}/piece.js`);assert.equal(piece,window.piece);assert.ok(piece.seconds>=12&&piece.seconds<=20);
  const capture=t=>{commands=[];piece.draw(t);return commands;};
  assert.deepEqual(capture(0),capture(piece.seconds));const first=capture(8);capture(2);assert.deepEqual(capture(8),first);assert.ok(first.length>100);
 }}finally{delete globalThis.window;delete globalThis.document;delete globalThis.matchMedia;delete globalThis.requestAnimationFrame;}
});

test('holiday casts distinct activities and holds one late swimmer for a hurried return',()=>{
 assert.equal(cells.length,428);
 const roles=Object.groupBy(cells.map((p,i)=>pose(p,i,8)),p=>p.group);
 assert.deepEqual(Object.fromEntries(Object.entries(roles).map(([k,v])=>[k,v.length])),{chair:12,paddle:48,sleep:6,catch:2,lounge:200,swim:159,wave:1});
 assert.equal(cells.filter((p,i)=>pose(p,i,15).away===0).length,427);
 assert.equal(pose(cells.at(-1),427,15).away,1);
 assert.equal(pose(cells.at(-1),427,15.85).away,0);
 for(let t=0;t<18;t+=.05)for(const [i,p] of cells.entries())assert.ok(pose(p,i,t).y>110,'counter has a reserved band');
});
test('copier mechanisms follow the score and physically advance the paper',()=>{
 for(let i=0;i<32;i++){
  const t=i*.5+.215,m=mechanism(t);
  assert.equal(m.beat,score[i].pitch<0?0:1);
  assert.equal(mechanism(i*.5+.45).lid,0);
  assert.deepEqual(m,mechanism(t+16));
 }
 assert.ok(mechanism(1).paper>mechanism(.25).paper);
 assert.equal(mechanism(0).opacity,1);assert.ok(mechanism(1.999).opacity<.001);
 assert.deepEqual(mechanism(0),mechanism(16));
});
test('exact lowercase captions and minimal canvas type replace all slogans',()=>{
 const captions={27:'every pixel took the day off. there was nobody in.',23:'the photocopier knows one song.',13:'everybody drew a straight line. this is what that looks like.'};
 for(const day of [27,23,13]){
  const html=readFileSync(path(`${day}/index.html`),'utf8'),js=readFileSync(path(`${day}/piece.js`),'utf8');
  assert.ok(html.includes(`<p>${captions[day]}</p>`));
  assert.doesNotMatch(js,/one more, with feeling|a small score|nearly straight|sit a while|nothing scheduled|well rested|your place/);
  for(const match of js.matchAll(/text\(g,.*?,\s*(\d+),\s*(\d+),\s*(\d+)/g))assert.ok(Number(match[3])>=26);
 }
});
