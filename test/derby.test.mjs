import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { mix, pixels, course, poseIndex, snapshot, pacific } from '../public/track/3d/model.mjs';
const w={};const context=vm.createContext({window:w});
for(const file of ['horses','guests','race','calls','track'])vm.runInContext(fs.readFileSync(`public/track/${file}.js`,'utf8'),context);
const {RACE:R,TRACK:T,HORSES:H,HORSE_MAPS:M}=w,hex='a7'.repeat(32);
const plain=x=>x===undefined?undefined:JSON.parse(JSON.stringify(x));
test('every second of guest race 877 is the flat track, including late and absent numbers',()=>{
  assert.deepEqual([...R.field(877).runs],[12,13,14,2,4,6,8,9]);
  assert.deepEqual(plain(H.slice(12).map(h=>h.rider)),[48,49,51,50,41,4,52,53,29,23,54,21,55,56,57,2,27,58]);
  for(const numbers of [{},{877:hex},{877:{hex,seen:R.start(877)+135000}}])for(let second=0;second<300;second++){
    const ms=R.start(877)+second*1000,a=snapshot(T,ms,numbers),b=T.at(ms,numbers);
    assert.equal(a.n,b.n);assert.deepEqual(plain(a.result),plain(b.result));
    for(let i=0;i<8;i++){const {point,...horse}=a.horses[i];assert.deepEqual(plain(horse),plain(b.horses[i]));assert.deepEqual(point,course(b.horses[i].s??0,i));}
  }
});
test('Sunday guest clock and next race roll over correctly',()=>{
  assert.match(pacific(R.start(877)+120000),/Sun.*3:02:00 PM PST/);
  assert.match(pacific(R.start(877)+R.AT.off*1000),/Sun.*3:01:55 PM PST/);
  assert.equal(snapshot(T,R.start(878)-1,{}).n,877);assert.equal(snapshot(T,R.start(878),{}).n,878);
  assert.equal(snapshot(T,R.start(877)+220000,{}).known,false);
});
test('all horse voxels preserve map occupancy and valid hash-prefixed palette colors',()=>{
  assert.equal(mix('#000000','#ffffff',.5),'#808080');assert.equal(mix('#13204d','#ffeecb',0),'#13204d');assert.equal(mix('#13204d','#ffeecb',1),'#ffeecb');
  for(const horse of H)for(const poses of Object.values(M))for(const pose of poses){
    const p=pixels(pose,horse);assert.equal(p.length,[...pose.map].filter(c=>'bdsmhe'.includes(c)).length);
    assert.ok(p.length<1600);p.forEach(v=>{assert.match(v.color,/^#[0-9a-f]{6}$/);assert.ok(Number.isFinite(v.x)&&Number.isFinite(v.y));});
    const rows=pose.map.split('\n').slice(1);const eye=p.find(v=>v.color==='#14141a');const y=rows.findIndex(row=>row.includes('e'));
    assert.equal(eye.x,(rows[y].indexOf('e')-28)*.065);assert.equal(eye.y,(33-y)*.065);
  }
});
test('poses wrap, including negative parade gait; course closes and faces its tangent',()=>{
  for(const kind of Object.keys(M)){assert.equal(poseIndex(kind,0,M),0);assert.equal(poseIndex(kind,1,M),0);assert.equal(poseIndex(kind,-.01,M),M[kind].length-1);}
  for(let lane=0;lane<8;lane++){
    const gate=course(5,lane),finish=course(405,lane);assert.ok(Math.abs(gate.x-finish.x)<1e-10);assert.equal(gate.z,finish.z);
    for(let d=0;d<450;d++){const p=course(d,lane),q=course(d+.001,lane);assert.ok([p.x,p.z,p.yaw].every(Number.isFinite));assert.ok(Math.abs(Math.cos(p.yaw)-(q.x-p.x)/Math.hypot(q.x-p.x,q.z-p.z))<.001);}
  }
});
test('static page has local dependencies and accessible controls',()=>{
  const html=fs.readFileSync('public/track/3d/index.html','utf8'),css=fs.readFileSync('public/track/3d/derby.css','utf8');
  assert.match(html,/Every horse has the same chance/);assert.match(html,/There is nothing to win/);
  for(const camera of ['side','chase','finish'])assert.match(html,new RegExp(`data-camera="${camera}"`));
  assert.match(html,/id="runners"/);assert.match(html,/aria-live="polite"/);assert.match(css,/min-height:44px/);
  assert.doesNotMatch(html,/<(?:script|link)[^>]+(?:src|href)="https?:/);
});
