import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as desk from '../public/genuary/17/model.js';
import * as typewriter from '../public/genuary/20/model.js';
import * as thermostat from '../public/genuary/22/model.js';
import {paint as drawDesk} from '../public/genuary/17/piece.js';
import {paint as drawTypewriter} from '../public/genuary/20/piece.js';
import {paint as drawThermostat} from '../public/genuary/22/piece.js';
const near=(a,b,tolerance=1e-9)=>assert.ok(Math.abs(a-b)<tolerance,`${a} ≈ ${b}`);
function recording(){const ops=[];return {ops,ctx:new Proxy({}, {set(target,key,value){ops.push([key,value]);target[key]=value;return true;},get(target,key){if(key in target)return target[key];return (...args)=>{for(const a of args)if(typeof a==='number')assert.ok(Number.isFinite(a));ops.push([key,...args]);};}})};}
for(const [model,draw] of [[desk,drawDesk],[typewriter,drawTypewriter],[thermostat,drawThermostat]]){
 test(`${model.seconds}s piece: exact loop, finite frames, independent random access`,()=>{
  const render=t=>{const {ctx,ops}=recording();draw(ctx,t);return ops;};
  assert.ok(model.seconds>=12&&model.seconds<=20);
  assert.deepEqual(model.state(0),model.state(model.seconds));
  assert.deepEqual(render(0),render(model.seconds));
  for(const t of [-1e-15,-2.375,0,2.375,8,13.8,17,model.seconds-.001]){const before=render(t);render(7.31);assert.deepEqual(render(t),before);}
  for(let i=0;i<model.seconds*8;i++)render(i/8);
  assert.throws(()=>model.state(NaN),TypeError);
 });
}
test('desk: genuine branching grammar, growth and cell learning return home',()=>{
 assert.equal(desk.lsystem(1),'F[+F]F[-F]F');assert.equal(desk.tree.length,625);
 assert.ok(desk.tree.some(b=>b.depth===4));
 for(const b of desk.tree)for(const [x,y] of [b.from,b.to]){assert.ok(x>100&&x<485);assert.ok(y>230&&y<725);}
 assert.deepEqual(desk.state(0),{growth:0,learn:0,bloom:0,breath:0});
 assert.equal(desk.state(12).learn,1);assert.equal(desk.state(12).bloom,1);
 for(const b of desk.tree){const p=desk.segment(b,desk.state(12));for(const v of [...p.from,...p.to])near(v/14,Math.round(v/14));assert.deepEqual(desk.segment(b,desk.state(0)),desk.segment(b,desk.state(18)));}
});
test('typewriter: complete source grid, exactly one wrong character, return and repair',()=>{
 const grid=globalThis.OfficeNoun.forDay(typewriter.nounDay).grid;
 assert.equal(typewriter.glyphs.length,grid.flat().filter(Boolean).length);
 for(const g of typewriter.glyphs)assert.equal(g.color,grid[g.y][g.x]);
 let previous=0;for(let t=0;t<11.4;t+=.01){const count=typewriter.state(t).count;assert.ok(count>=previous&&count-previous<=2);previous=count;}
 assert.equal(typewriter.state(12).count,typewriter.glyphs.length);
 assert.equal(typewriter.state(13.5).wrong,true);
 assert.equal(typewriter.state(13.5).cursor.x,typewriter.glyphs[typewriter.mistake].x);
 assert.equal(typewriter.state(13.5).cursor.y,typewriter.glyphs[typewriter.mistake].y);
 assert.equal(typewriter.state(14).paint,1);assert.equal(typewriter.state(14).corrected,false);
 assert.equal(typewriter.state(14.3).wrong,false);assert.equal(typewriter.state(14.3).corrected,true);
 assert.equal(typewriter.state(13).paint,0);
 assert.ok(typewriter.state(13.5).paint>0&&typewriter.state(13.5).paint<1);
 const frames=Array.from({length:1200},(_,i)=>typewriter.state(i/100));
 assert.ok(frames.some(s=>s.returning));
 assert.ok(Math.max(...frames.map(s=>s.carriage))-Math.min(...frames.map(s=>s.carriage))>80);
 assert.ok(typewriter.state(12).feed>40);
 near(typewriter.state(19.999).carriage,typewriter.state(0).carriage,1e-6);
 near(typewriter.state(19.999).feed,typewriter.state(0).feed,1e-6);
 assert.equal(typewriter.state(20).count,0);assert.equal(typewriter.state(19.999).fade<1e-8,true);
});
test('thermostat: exact periodic boundary and delayed differential equation',()=>{
 const {temperatures,targets,dt,tau,seconds,temperature}=thermostat;
 near(temperatures[0],temperatures.at(-1),1e-12);
 const decay=Math.exp(-dt/tau);
 for(let i=0;i<targets.length;i++)near(temperatures[i+1],decay*temperatures[i]+(1-decay)*targets[i],1e-12);
 for(let index=0;index<targets.length;index+=11){const t=(index+.37)*dt,h=1e-6;near((temperature(t+h)-temperature(t-h))/(2*h),(targets[index]-temperature(t))/tau,1e-6);near(temperature(t),temperature(t+seconds));}
 assert.ok(thermostat.command(4)<0);assert.ok(temperature(4)>0,'room heats while hands ask for cool');
 assert.ok(Math.abs(temperature(17.99))<.03,'last reply settles');
 assert.deepEqual(thermostat.hands(0),thermostat.hands(seconds));
});
test('distinct complete Nouns, local-only pages, still controls and noindex',()=>{
 const nouns=[17,20,22].map(day=>globalThis.OfficeNoun.forDay(day));assert.equal(new Set(nouns.map(n=>n.name)).size,3);
 for(const day of [17,20,22]){
  const html=readFileSync(new URL(`../public/genuary/${day}/index.html`,import.meta.url),'utf8');
  assert.match(html, /name="robots" content="noindex"/);assert.match(html,/id="still"/);assert.match(html,/width="1080" height="1080"/);
  const js=readFileSync(new URL(`../public/genuary/${day}/piece.js`,import.meta.url),'utf8');
  assert.doesNotMatch(html+js,/https?:|fetch\(|localStorage|innerHTML|Math.random/);
 }
 const common=readFileSync(new URL('../public/genuary/17/studio.js',import.meta.url),'utf8');
 assert.match(common,/prefers-reduced-motion/);assert.match(common,/window.piece=\{seconds,draw\}/);
});

test('art direction: exact lowercase captions, readable type, no memory preview',()=>{
 const captions={17:"they've shared a desk since march. it's starting to show.",20:'he did it from memory. he got one wrong, and fixed it.',22:"it's 70 degrees, probably."};
 for(const [day,draw] of [[17,drawDesk],[20,drawTypewriter],[22,drawThermostat]]){
  const html=readFileSync(new URL(`../public/genuary/${day}/index.html`,import.meta.url),'utf8');
  assert.equal(html.match(/<footer><p>(.*?)<\/p>/)[1],captions[day]);
  for(const t of [0,4,10,13.5,14,16,19.9]){
   const {ctx,ops}=recording();draw(ctx,t);
   for(const [key,font] of ops.filter(op=>op[0]==='font'))assert.ok(Number(font.match(/(\d+)px/)[1])>=26,font);
  }
 }
 const {ctx,ops}=recording();drawTypewriter(ctx,0);
 assert.equal(ops.filter(op=>op[0]==='fillText').length,0,'blank sheet before the first keystroke');
 for(const t of [11.5,13.5,14.1,16]){
  const s=typewriter.state(t),paperX=180+s.carriage,paperY=73-s.feed;
  for(const g of typewriter.glyphs){
   const x=paperX+74+(g.x-5)*26,y=paperY+70+(g.y-6)*26;
   assert.ok(x>paperX&&x+30<paperX+720);
   assert.ok(y-30>paperY&&y+6<paperY+770);
   assert.ok(x>24&&x+30<1056&&y>24&&y+6<800,'whole portrait clears the machine and frame');
  }
 }
});
