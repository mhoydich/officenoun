import test from 'node:test';
import assert from 'node:assert/strict';
import {COURT,QUOTES,clamp,netHeight,difficulty,flight,launch,legalHit,createGame,move,release,step} from '../public/play/dinks/physics.mjs';
import {pickleTrait,makeNouns} from '../public/play/dinks/art.mjs';
import '../public/office-traits.js';
import '../public/office-noun.js';

test('dinks: court dimensions, sag and gradual difficulty',()=>{
 assert.equal(COURT.kitchen,7);assert.equal(COURT.halfLength*2,44);assert.equal(COURT.halfWidth*2,20);
 assert.equal(netHeight(0),34/12);assert.equal(netHeight(10),3);assert.equal(netHeight(-10),3);
 assert.equal(difficulty(10),0);assert.equal(difficulty(55),.5);assert.equal(difficulty(100),1);assert.equal(difficulty(200),1);assert.equal(clamp(-4,0,1),0);
});
test('dinks: exact drag flight composes and solved launch lands at target',()=>{
 const b=launch({x:2,y:7,z:1},-2,-4,.95),a=flight(b,.95),half=flight(flight(b,.475),.475);
 for(const key of ['x','y','z','vx','vy','vz'])assert.ok(Math.abs(a[key]-half[key])<1e-10);
 assert.ok(Math.abs(a.x+2)<1e-10);assert.ok(Math.abs(a.y+4)<1e-10);assert.ok(Math.abs(a.z-COURT.radius)<1e-10);
 assert.ok(Math.abs(a.vx)<Math.abs(b.vx));assert.ok(a.vz<0);
});
test('dinks: kitchen line and opening prohibit volleys on either side',()=>{
 for(const feetY of [-7,0,7])assert.equal(legalHit({feetY,bounces:0,opening:false}),false);
 for(const feetY of [-8,8]){assert.equal(legalHit({feetY,bounces:0,opening:false}),true);assert.equal(legalHit({feetY,bounces:0,opening:true}),false);}
 assert.equal(legalHit({feetY:4,bounces:1,opening:true}),true);
});
test('dinks: rate-limited movement and finite release buffer',()=>{
 const s=createGame();move(s,100,.1);assert.equal(s.playerX,4.2);move(s,100,10);assert.equal(s.playerX,8.5);
 release(s);assert.equal(s.pending,0);s.mode='rally';release(s,2);assert.equal(s.power,1);assert.equal(s.pending,.38);step(s);assert.ok(s.pending<.38);
});
test('dinks: real underhand diagonal serve and both opening bounces',()=>{
 const s=createGame();assert.equal(s.ball.y,-23);assert.ok(s.ball.z<3);assert.ok(s.ball.vz>0);
 const bounces=[];for(let i=0;i<1200&&s.opening;i++){step(s);if(s.events.includes('bounce'))bounces.push(Math.sign(s.ball.y));}
 assert.deepEqual(bounces,[1,-1]);assert.equal(s.mode,'rally');assert.equal(s.count,0);
});
function bouncedState(x=0,y=4){const s=createGame();Object.assign(s,{mode:'rally',opening:0,ball:{x,y,z:.121,vx:0,vy:0,vz:-2}});return s;}
test('dinks: out, double bounce, net and wrong-side faults end rallies',()=>{
 let s=bouncedState(11);step(s);assert.match(s.reason,/outside/);
 s=bouncedState();s.bounces=1;step(s);assert.match(s.reason,/two bounces/);
 s=bouncedState(0,-3);step(s);assert.match(s.reason,/own side/);
 s=bouncedState();s.ball={x:0,y:.01,z:1,vx:0,vy:-10,vz:0};step(s);assert.match(s.reason,/net/);
 const snapshot=structuredClone(s);step(s);assert.equal(s.count,snapshot.count);assert.deepEqual(s.ball,snapshot.ball);
});
test('dinks: high balls are attacked; soft balls remain cooperative',()=>{
 const s=bouncedState();Object.assign(s,{receiver:-1,opponentY:-7.6,ball:{x:0,y:-3.5,z:6,vx:0,vy:-5,vz:-2}});step(s);assert.ok(s.events.includes('smash'));assert.equal(s.receiver,1);assert.equal(s.count,0);
});
test('dinks: a simulated player reaches 100 using bounded movement and one release per incoming ball',()=>{
 for(const seed of [1,7,31,100,599]){
  const s=createGame(seed);let armed=true,bounces=0;
  for(let i=0;i<120*400&&!['won','over'].includes(s.mode);i++){
   if(s.mode==='rally'){
    move(s,s.ball.x,1/120);
    if(s.receiver===-1)armed=true;
    if(armed&&s.receiver===1&&s.bounces===1&&s.ball.z>.45){release(s,0);armed=false;}
   }
   step(s);if(s.events.includes('bounce'))bounces++;
  }
  assert.equal(s.mode,'won',`seed ${seed}: ${s.reason} at ${s.count}`);assert.equal(s.count,100);assert.ok(bounces>=202);
 }
});
test('dinks: absent input loses without awarding a dink',()=>{
 const s=createGame();for(let i=0;i<2000&&s.mode!=='over';i++)step(s);assert.equal(s.mode,'over');assert.equal(s.count,0);
});
test('dinks: quotes are exactly the six supplied year pairs',()=>{
 assert.deepEqual(QUOTES,[["little strokes fell great oaks",1750],["haste makes waste",1753],["he that can have patience can have what he will",1736],["well done is better than well said",1737],["great talkers, little doers",1733],["a penny sav'd is twopence clear",1737]]);
});
test('dinks: complete distinct Nouns and local original pickle trait preserve office pools',()=>{
 const traits=globalThis.OFFICE_TRAITS,snapshot=JSON.stringify(traits),n=makeNouns(OfficeNoun,traits);
 assert.equal(n.player.day,31);assert.equal(n.pickle.day,42);assert.equal(n.pickle.parts.head.label,'pickle head');assert.equal(n.player.grid.length,32);assert.equal(n.pickle.grid.length,32);
 for(const noun of Object.values(n)){assert.ok(noun.grid.every(row=>row.length===32));assert.ok(noun.grid[28].some(Boolean));}
 assert.equal(globalThis.OFFICE_TRAITS,traits);assert.equal(JSON.stringify(traits),snapshot);assert.match(pickleTrait().data,/^0x[0-9a-f]+$/);
});
