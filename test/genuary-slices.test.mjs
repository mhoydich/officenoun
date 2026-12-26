import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {seconds as mugSeconds,pose,slices,makeSlice} from '../public/genuary/21/model.js';
import {seconds as corridorSeconds,state as corridor,route} from '../public/genuary/26/model.js';
import {seconds as sourceSeconds,state as source,runningSource,cells} from '../public/genuary/29/model.js';
import '../public/office-traits.js';
import '../public/office-noun.js';
const near=(a,b,epsilon=1e-9)=>assert.ok(Math.abs(a-b)<epsilon,`${a} != ${b}`);
test('all three clocks are deterministic, periodic and close from either side',()=>{
  for(const [seconds,state] of [[mugSeconds,t=>pose(t,7)],[corridorSeconds,corridor],[sourceSeconds,source]]){
    assert.ok(seconds>=12&&seconds<=20);
    assert.deepEqual(state(0),state(seconds));
    for(const t of [0,1.25,7.5,11]){
      const first=state(t);state(3.2);assert.deepEqual(state(t),first);
      for(const key of Object.keys(first))near(state(t+seconds)[key],first[key]);
    }
    // Phase and lap counters wrap by design; visible positions close below.
  }
});
test('twenty contiguous planar cuts cover the mug and return every vertex to its place',()=>{
  assert.equal(slices.length,20);near(slices[0].lo,-1);near(slices.at(-1).hi,1);
  slices.forEach((slice,i)=>{
    assert.deepEqual(slice,makeSlice(i));
    if(i)near(slice.lo,slices[i-1].hi);
    assert.ok(slice.triangles.length>200);
    for(const face of slice.triangles)for(const vertex of face.v){
      assert.ok(vertex.every(Number.isFinite));
      assert.ok(vertex[1]>=slice.lo-1e-10&&vertex[1]<=slice.hi+1e-10);
    }
    for(const time of [0,15.5,16])assert.deepEqual(pose(time,i),pose(0,i));
    assert.equal(pose(8,i).spread,1);
    assert.ok(slice.triangles.some(f=>f.kind==='cut'&&f.v.every(v=>Math.abs(v[1]-slice.lo)<1e-9)));
    assert.ok(slice.triangles.some(f=>f.kind==='cut'||f.kind==='rim'));
  });
  assert.equal(new Set(slices.map((_,i)=>JSON.stringify(pose(8,i)))).size,20);
});
test('courier completes seven trips while snail completes one, arriving at the shared seam',()=>{
  let prev=0;
  for(let i=0;i<180;i++){
    const s=corridor(i/10);assert.ok(s.progress>=prev);prev=s.progress;near(s.courier,7*s.snail);
    for(const laps of [s.courier,s.snail])assert.ok(Object.values(route(laps)).every(Number.isFinite));
  }
  const end=corridor(corridorSeconds-1e-5);
  near(end.courier,7);near(end.snail,1);
  for(const laps of [end.courier,end.snail]){near(route(laps).x,route(0).x);near(route(laps).y,route(0).y);}
  near(route(7).x,route(1).x);near(route(7).y,route(1).y);
});
test('the source is the running function, and every nonempty Noun cell is retained',()=>{
  function self(){return runningSource(self);}
  assert.equal(runningSource(self),self());
  assert.ok(self().includes('return runningSource(self)'));
  const grid=OfficeNoun.forDay(29).grid,all=cells(grid);
  assert.equal(all.length,grid.flat().filter(Boolean).length);
  for(const {x,y,color} of all)assert.equal(grid[y][x],color);
  const app=readFileSync(new URL('../public/genuary/29/piece.js',import.meta.url),'utf8');
  assert.match(app,/source=runningSource\(render\)/);
  assert.match(app,/glyph=source\[cursor\+\+%source.length\]/);
});
test('pages expose the capture contract and retain local, accessible controls',()=>{
  for(const day of [21,26,29]){
    const base=new URL(`../public/genuary/${day}/`,import.meta.url);
    const html=readFileSync(new URL('index.html',base),'utf8');
    const js=readFileSync(new URL('piece.js',base),'utf8');
    assert.match(html,/<meta name="robots" content="noindex">/);
    assert.match(html,/width="1080" height="1080"/);assert.match(html,/type="module"/);
    assert.match(js,/window.piece=\{seconds,draw\}/);assert.match(js,/prefers-reduced-motion/);
    assert.doesNotMatch(js,/fetch\(|localStorage|innerHTML|Math.random/);
  }
  assert.equal(new Set([18,16,29].map(d=>(d-1)%10)).size,3);
});
