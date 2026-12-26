import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {seconds as mugSeconds,pose,slices,makeSlice} from '../public/genuary/21/model.js';
import {seconds as corridorSeconds,state as corridor,route} from '../public/genuary/26/model.js';
import {seconds as sourceSeconds,state as source,runningSource,cells,grid,palette} from '../public/genuary/29/model.js';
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
test('seven straight crossings per journey, shared arrival, and continuous return',()=>{
  for(const half of [0,1]){
    for(let leg=0;leg<=7;leg++){
      const s=corridor(half*10+9*leg/7);
      near(s.personX,(half+leg)%2?900:180,1e-6);
      near(s.courier,half*7+leg);
    }
    const s=corridor(half*10+9);
    near(s.personX,s.snailX);near(s.progress,1);
    const before=corridor(half*10+10-1e-6),after=corridor(half*10+10);
    for(const key of ['personX','snailX','facing','daylight'])near(before[key],after[key],1e-5);
  }
  for(let i=0;i<2000;i++){
    const s=corridor(i/100);
    assert.ok(s.personX>=180&&s.personX<=900);
    assert.ok(s.snailX>=180&&s.snailX<=900);
    assert.ok(s.trip>=0&&s.trip<7);
  }
  near(route(0).x,180);near(route(1).x,900);near(route(2).x,180);
  assert.equal(corridor(0).daylight,1);assert.equal(corridor(10).daylight,0);
});
test('source cursor executes every row of a complete block Noun in the office palette',()=>{
  function self(){return runningSource(self);}
  assert.equal(runningSource(self),self());
  const all=cells(grid);
  assert.equal(all.length,grid.flat().filter(Boolean).length);
  for(const {x,y,color} of all){assert.equal(grid[y][x],color);assert.ok(Object.values(palette).includes(color));}
  for(let y=0;y<28;y++)assert.equal(source((y+.5)*sourceSeconds/28).row,y);
  // Two clear frames, separate pupils and a complete torso, with canvas margins.
  for(const x of [4,13]){
    assert.equal(grid[6][x],palette.g);assert.equal(grid[7][x+1],palette.e);
    assert.equal(grid[7][x+4],palette.p);
  }
  assert.ok(grid[26].some(Boolean));
  const app=readFileSync(new URL('../public/genuary/29/piece.js',import.meta.url),'utf8');
  assert.match(app,/source=runningSource\(render\)/);
  assert.deepEqual([...app.matchAll(/^  row\((\d+)\);$/gm)].map(m=>Number(m[1])),Array.from({length:28},(_,i)=>i));
  assert.match(app,/active=y===s.row/);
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
  const captions={21:'one mug, twenty slices. it still holds coffee afterwards.',26:'he went seven times. she went once. they got there together.',29:"this is him. it's also what draws him."};
  for(const [day,line] of Object.entries(captions)){
    const html=readFileSync(new URL(`../public/genuary/${day}/index.html`,import.meta.url),'utf8');
    assert.ok(html.includes(`<footer><p>${line}</p>`));
    const js=readFileSync(new URL(`../public/genuary/${day}/piece.js`,import.meta.url),'utf8');
    for(const m of js.matchAll(/(\d+)px Jost/g))assert.ok(Number(m[1])>=26);
    assert.doesNotMatch(js,/every part|each edge|take your time|quiet lap|way home|OWN INSTRUCTIONS/);
  }
});
