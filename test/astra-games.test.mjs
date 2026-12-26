import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {start as lift,travel,done,SHIFTS} from '../public/play/lift/model.js';
import {start,act,won,solve,adjacent} from '../public/play/last-out/model.js';
import {LEVELS} from '../public/play/last-out/levels.js';

test('all thirty fixed night plans have independent legal witnesses and shortest solver proofs',()=>{
 assert.equal(LEVELS.length,30);
 assert.equal(new Set(LEVELS.map(l=>JSON.stringify([l.width,l.wires,l.lights]))).size,30);
 LEVELS.forEach((level,index)=>{
  const n=level.wires.length;
  assert.ok(level.lights>0 && level.lights < 1<<n);
  level.wires.forEach((w,r)=>assert.ok(adjacent(level,r,w),`board ${index+1} wire ${r}`));
  // Replay without using act() to avoid having the proof merely repeat a model bug.
  let room=0,lights=level.lights,sealed=0;
  for(const target of level.solution){
   if(target===room){
    const mask=(1<<room)|(1<<level.wires[room]);assert.equal(mask&sealed,0);lights^=mask;
   }else{
    assert.ok(adjacent(level,room,target));assert.equal(lights&(1<<room),0);assert.equal(sealed&(1<<target),0);
    sealed|=1<<room;room=target;
   }
   assert.equal(lights&sealed,0);
  }
  assert.equal(room,n-1);assert.equal(lights,0);
  const path=solve(level);assert.ok(path);assert.equal(path.length,level.par);
  let state=start(level);
  for(const target of path){const old=structuredClone(state);const next=act(level,state,target);assert.deepEqual(state,old);assert.ok(next);state=next;}
  assert.ok(won(level,state));assert.equal(act(level,state,state.room),null);
  assert.equal(state.moves,level.par);
  if(index>0 && level.wires.length===LEVELS[index-1].wires.length)assert.ok(level.par>=LEVELS[index-1].par);
 });
});
test('night rules reject lit departures, diagonals, sealed rewiring, invalid inputs; switch is reversible',()=>{
 const level={width:2,wires:[1,3,0,2],lights:3};const state=start(level);
 for(const target of [1,2,3,-1,4,1.5,NaN])assert.equal(act(level,state,target),null);
 const dark=act(level,state,0);assert.equal(dark.lights,0);assert.equal(act(level,dark,0).lights,3);
 const moved=act(level,dark,2);assert.equal(moved.sealed,1);assert.equal(act(level,moved,2),null);assert.equal(act(level,moved,0),null);
 assert.equal(adjacent(level,1,2),false);assert.equal(adjacent(level,0,3),false);
 assert.equal(solve(level,{room:2,lights:4,sealed:1,moves:2}),null);
 assert.deepEqual(solve(level,{room:3,lights:0,sealed:0,moves:0}),[]);
});
test('lift has fair, fully deliverable routes through three increasingly busy rounds',()=>{
 const routes=[[0,2,3,1,0],[0,1,3,4,2,0],[0,1,3,4,2,1,0]];let score=0;
 const days=[];
 routes.forEach((route,round)=>{
  let s=lift(round,score);days.push(...s.people.map(p=>p.day));assert.equal(s.people.length,[4,6,8][round]);
  for(const floor of route){const before=structuredClone(s);const next=travel(s,floor);assert.deepEqual(s,before);assert.ok(next.people.filter(p=>p.status==='riding').length<=4);s=next;}
  assert.ok(done(s));assert.equal(s.delivered,SHIFTS[round].length);assert.equal(s.missed,0);assert.ok(s.score>score);score=s.score;
  assert.equal(travel(s,2),s);
 });
 assert.equal(new Set(days).size,18);assert.ok(days.every(d=>d>10));
});
test('lift costs distance plus doors, unloads before boarding and honors exact deadline',()=>{
 let s=lift();s=travel(s,0);assert.equal(s.time,1);assert.equal(s.people.filter(p=>p.status==='riding').length,2);
 assert.equal(travel(s,2).time,4);
 const people=Array.from({length:6},(_,id)=>({id,day:31+id,from:2,to:id===0?2:4,patience:10,left:10,status:id===0?'riding':'waiting'}));
 s={...lift(),floor:0,people};const next=travel(s,2);
 assert.equal(next.delivered,1);assert.equal(next.people.filter(p=>p.status==='riding').length,4);assert.equal(next.people[5].status,'waiting');
 const exact=travel({...s,people:[{...people[0],left:3}]},2);assert.equal(exact.delivered,1);assert.equal(exact.score,100);
 const late=travel({...s,people:[{...people[0],left:2}]},2);assert.equal(late.missed,1);assert.equal(late.score,0);assert.equal(late.people[0].left,0);
});
test('lift boards lowest patience first, does not mutate data, and every run terminates',()=>{
 const base=lift();for(const f of [-1,5,1.5,NaN])assert.equal(travel(base,f),base);
 const people=Array.from({length:5},(_,id)=>({id,from:0,to:1,patience:20,left:20-id,status:'waiting'}));
 const next=travel({...base,people},0);assert.equal(next.people[0].status,'waiting');assert.equal(next.people[4].status,'riding');
 let s=lift(2);for(let i=0;i<30;i++)s=travel(s,0);assert.ok(done(s));assert.equal(s.missed,8);assert.equal(s.delivered,0);
 assert.equal(lift().people[0].left,SHIFTS[0][0].patience);
});
test('game sources remain local, storage-free and safe DOM only',()=>{
 for(const file of ['common.js','lift/app.js','lift/index.html','last-out/app.js','last-out/index.html','games.css']){
  const src=readFileSync(new URL('../public/play/'+file,import.meta.url),'utf8');
  assert.doesNotMatch(src,/innerHTML|localStorage|sessionStorage|https?:\/\/|fetch\(/);
 }
});
