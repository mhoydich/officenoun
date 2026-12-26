import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {layout,fit,walkable,move,tourAt} from '../public/wall/walk/layout.mjs';
import {link} from '../public/wall/chain.mjs';
const pieces=JSON.parse(readFileSync(new URL('../public/wall/pieces.json',import.meta.url))).pieces;
test('walk: every live picture fits its true shape, with local art and an individual link',()=>{
 const plan=layout(pieces);assert.equal(plan.works.length,pieces.length);
 for(const w of plan.works){assert.ok(Math.abs(w.width/w.height-w.piece.w/w.piece.h)<1e-10);assert.ok(w.width<=2.5&&w.height<=2.5);assert.ok(existsSync(new URL('../public/wall/art/'+w.piece.pic,import.meta.url)));assert.match(link(w.piece.c,w.piece.t),/^https:\/\/(objkt.com\/tokens|mallow.art\/artwork)\//);}
});
test('walk: pure deterministic layout grows without moving existing hangings',()=>{
 const input=pieces.slice(0,6).map(p=>Object.freeze({...p}));Object.freeze(input);
 const a=layout(input),b=layout([...input,pieces[6]]);assert.deepEqual(a,layout(input));assert.deepEqual(a.works,b.works.slice(0,6));assert.equal(a.rooms.length,1);assert.equal(b.rooms.length,2);assert.equal(b.corridors.length,1);assert.equal(layout([]).rooms.length,1);
 for(const n of [1,6,7,60,601]){const p=layout(Array.from({length:n},(_,i)=>({...pieces[i%pieces.length]})));assert.equal(p.works.length,n);assert.equal(p.rooms.length,Math.ceil(n/6));assert.equal(new Set(p.works.map(w=>`${w.x},${w.z}`)).size,n);}
});
test('walk: fitting handles wide, tall and missing dimensions',()=>{
 assert.deepEqual(fit(400,200),{width:2.5,height:1.25});assert.deepEqual(fit(200,400),{width:1.25,height:2.5});for(const v of [0,-1,NaN,Infinity,undefined])assert.deepEqual(fit(v,200),{width:2.5,height:2.5});assert.deepEqual(fit(4,2,8),{width:8,height:4});
});
test('walk: all rooms connect through a continuous walkable aisle',()=>{
 const p=layout(pieces);for(let z=6;z>=p.rooms.at(-1).z-6;z-=.05)assert.ok(walkable(p,0,z),`gap at ${z}`);
 const end={x:0,z:p.rooms.at(-1).z};const actual=move(p,{x:0,z:6},end);assert.ok(Math.abs(actual.z-end.z)<1e-8);assert.equal(actual.x,0);
 assert.equal(walkable(p,6,0),false);assert.equal(walkable(p,3,-9),false);assert.equal(walkable(p,0,8),false);assert.equal(walkable(p,3,0),false);
});
test('walk: movement cannot tunnel through walls or furniture and slides along them',()=>{
 const p=layout(pieces);const result=move(p,{x:0,z:0},{x:100,z:0});assert.ok(result.x<1.6);assert.ok(walkable(p,result.x,result.z));
 const wall=move(p,{x:5,z:4},{x:20,z:5});assert.ok(wall.x<=5.7);assert.ok(Math.abs(wall.z-5)<1e-8);
 assert.deepEqual(move(p,{x:0,z:0},{x:0,z:0}),{x:0,z:0});
});
test('walk: slow tour visits every picture and remains in the aisle, including empty and completed tours',()=>{
 const p=layout(pieces);p.works.forEach((w,i)=>{const pose=tourAt(p,i*9);assert.equal(pose.z,w.z);assert.equal(pose.yaw,-w.side*Math.PI/2);});
 for(let t=0;t<p.works.length*9+10;t+=.13){const pose=tourAt(p,t);assert.ok(walkable(p,pose.x,pose.z));}
 assert.deepEqual(tourAt(layout([]),10),{x:0,z:5,yaw:0});assert.deepEqual(tourAt(p,-1),tourAt(p,0));assert.deepEqual(tourAt(p,1e6),tourAt(p,p.works.length*9));
});
