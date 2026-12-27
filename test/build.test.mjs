import test from 'node:test';
import assert from 'node:assert/strict';
import {COLORS,PIECES,STARTERS,cleanName,cells,fits,valid,encode,decode,edit,route,pose} from '../public/build/model.js';
import '../public/office-traits.js';
import '../public/office-noun.js';
const empty=()=>({name:'little office',items:[],nouns:[]});
const piece=(k=0,x=0,z=0,r=0,c=0)=>({k,x,z,r,c});
test('twenty complete box recipes, six legal starters and thirty whole grids',()=>{assert.equal(PIECES.length,20);assert.equal(STARTERS.length,6);for(const p of PIECES)for(const b of p.boxes){assert.ok(b.length>=6);assert.ok(b.slice(3,6).every(n=>n>0));}for(const s of STARTERS)assert.ok(valid(s));for(let id=11;id<=40;id++){const n=OfficeNoun.forDay(id);assert.equal(n.grid.length,32);assert.ok(n.parts.body&&n.parts.head&&n.parts.glasses);assert.ok(n.grid.flat().filter(Boolean).every(c=>/^#[a-f0-9]{6}$/i.test(c)));}assert.equal(COLORS.length,8);});
test('names are short Unicode text, never markup interpreted',()=>{assert.equal(cleanName('a\nb\u0000'),'ab');assert.equal(Array.from(cleanName('🐈'.repeat(30))).length,24);assert.equal(cleanName('<img onerror=x>'),'<img onerror=x>');});
test('footprints rotate around anchor and cannot overlap or cross edges',()=>{assert.deepEqual(cells(piece(10,2,2,0)),[[2,2],[3,2],[4,2]]);assert.deepEqual(cells(piece(10,2,2,1)),[[2,2],[2,3],[2,4]]);assert.deepEqual(cells(piece(10,2,2,2)),[[2,2],[1,2],[0,2]]);assert.deepEqual(cells(piece(10,2,2,3)),[[2,2],[2,1],[2,0]]);assert.equal(fits([],piece(10,7,7)),false);assert.equal(fits([piece()],piece()),false);assert.equal(fits([piece()],piece(),0),true);assert.equal(fits([],piece(99)),false);assert.equal(valid({name:'x',items:[piece(),piece(99)],nouns:[]}),false);});
test('compact encoding round trips every piece, rotation, paint and all Nouns',()=>{for(let k=0;k<20;k++)for(let r=0;r<4;r++)for(let c=0;c<8;c++){const s={name:'office 🐈 <&>',items:[piece(k,3,3,r,c)],nouns:Array.from({length:30},(_,i)=>i)};assert.deepEqual(decode(encode(s)),s);}for(const s of STARTERS)assert.deepEqual(decode(encode(s)),s);const full={name:'🐈'.repeat(24),items:Array.from({length:64},(_,i)=>piece(0,i%8,Math.floor(i/8))),nouns:Array.from({length:30},(_,i)=>i)};assert.ok(encode(full).length<500);assert.deepEqual(decode(encode(full)),full);});
test('reject corrupt, truncated, future, oversized and invalid states',()=>{for(const str of ['', '!', 'x'.repeat(501),btoa(String.fromCharCode(2,0,0,0)),btoa(String.fromCharCode(1,0,1,255,0,0,0)).replace(/=+$/,'')])assert.throws(()=>decode(str));const str=encode(STARTERS[0]);for(let i=1;i<str.length;i++)assert.throws(()=>decode(str.slice(0,i)));assert.throws(()=>decode(str+'AA'));for(const s of [{...empty(),nouns:[0,0]},{...empty(),nouns:[30]},{...empty(),items:[piece(0,8)]},{...empty(),name:'x'.repeat(25)}]){assert.equal(valid(s),false);assert.throws(()=>encode(s));}});
test('immutable place, turn, paint, remove, name and invitation edits',()=>{const s=empty(),a=edit(s,{type:'place',p:piece()});assert.equal(s.items.length,0);assert.equal(a.items.length,1);assert.equal(edit(a,{type:'place',p:piece()}),a);const b=edit(a,{type:'change',index:0,patch:{r:1,c:5}});assert.equal(b.items[0].r,1);assert.equal(b.items[0].c,5);assert.equal(a.items[0].r,0);assert.equal(edit(b,{type:'remove',index:0}).items.length,0);assert.equal(edit(b,{type:'name',value:'new'}).name,'new');const n=edit(s,{type:'noun',id:29});assert.deepEqual(n.nouns,[29]);assert.deepEqual(edit(n,{type:'noun',id:29}).nouns,[]);assert.equal(edit(n,{type:'noun',id:30}),n);});
test('routes stay on connected clear squares and poses remain finite',()=>{for(const s of STARTERS)for(let id=0;id<30;id++){const p=route(s,id);for(let i=0;i<p.length;i++){assert.ok(p[i].every(n=>n>=0&&n<8));assert.ok(!s.items.filter(q=>![1,15,12].includes(q.k)).flatMap(cells).some(q=>q.join()==p[i].join()));if(i)assert.equal(Math.abs(p[i][0]-p[i-1][0])+Math.abs(p[i][1]-p[i-1][1]),1);}for(let t=0;t<80;t+=.3){const v=pose(p,t,id);assert.ok(Number.isFinite(v.x)&&Number.isFinite(v.z));}}assert.equal(pose([],0),null);for(let t=0;t<50;t++)assert.deepEqual(pose([[2,3]],t).x,2);const full={...empty(),items:Array.from({length:64},(_,i)=>piece(0,i%8,Math.floor(i/8)))};assert.deepEqual(route(full,0),[]);});

import {loadFloor,saveFloor,animationLoop} from '../public/build/lifecycle.js';
test('floor survives reopening and links override saved drafts; blocked storage is harmless',()=>{
 const first=STARTERS[0],second=STARTERS[1];let saved;
 saveFloor(first,v=>saved=v,encode);assert.deepEqual(loadFloor('',()=>saved,decode),first);
 assert.deepEqual(loadFloor('#'+encode(second),()=>saved,decode),second);
 assert.equal(loadFloor('',()=>{throw Error();},decode),null);assert.equal(loadFloor('',()=> 'broken',decode),null);
 assert.doesNotThrow(()=>saveFloor(first,()=>{throw Error();},encode));
});
test('animation cancels while idle or hidden and wakes without a time jump',()=>{
 let active=false,id=0;const jobs=new Map(),deltas=[];
 const loop=animationLoop(()=>active,dt=>deltas.push(dt),cb=>{jobs.set(++id,cb);return id;},id=>jobs.delete(id));
 loop.sync();assert.equal(jobs.size,0);active=true;loop.sync();loop.sync();assert.equal(jobs.size,1);
 const fire=t=>{const [id,cb]=jobs.entries().next().value;jobs.delete(id);cb(t);};fire(100);fire(120);assert.deepEqual(deltas,[0,.02]);
 active=false;loop.sync();assert.equal(jobs.size,0);active=true;loop.sync();fire(90000);assert.equal(deltas.at(-1),0);loop.stop();assert.equal(jobs.size,0);
});
test('moving furniture respects footprint collisions and preserves the undo snapshot',()=>{
 const s={...empty(),items:[piece(10,0,0),piece(0,4,0)]};
 assert.equal(edit(s,{type:'change',index:0,patch:{x:2}}),s);
 const moved=edit(s,{type:'change',index:0,patch:{z:1}});assert.equal(moved.items[0].z,1);assert.equal(s.items[0].z,0);
 assert.equal(edit(s,{type:'change',index:0,patch:{x:-1}}),s);
});
