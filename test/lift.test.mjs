import test from 'node:test';
import assert from 'node:assert/strict';
import {seconds,floors,journeys,stops,events,wrap,ease,state,passenger,pulse,sound} from '../public/scenes/lift/timeline.js';
import {size,draw,load,cast} from '../public/scenes/lift/scene.js';
test('lift contract, twenty-four distinct worlds, twenty-eight different whole Nouns and connected journeys',()=>{
 assert.equal(cast.length,28);assert.equal(new Set(cast.map(String)).size,28);for(const [sheet,i] of cast)assert.ok(['day','night'].includes(sheet)&&i>=0&&i<14);
 assert.equal(seconds,120);assert.deepEqual(size,{w:1280,h:720});assert.equal(typeof draw,'function');assert.equal(typeof load,'function');assert.equal(new Set(floors).size,24);assert.equal(floors[10],'pickleball');
 assert.equal(new Set(journeys.map(j=>j.day%10)).size,journeys.length);
 for(const j of journeys){assert.ok(j.day>10&&j.from<j.to);assert.equal(passenger(j,j.from*4.5),null);assert.equal(passenger(j,j.to*4.5+3),null);assert.equal(passenger(j,j.from*4.5+2.5).x,210+j.slot*110);assert.equal(passenger(j,j.from*4.5+.5).x,850);assert.equal(passenger(j,j.to*4.5+2.5).x,850);}
 assert.deepEqual(journeys.find(j=>j.prop==='ladder'),{day:12,from:2,to:18,prop:'ladder',slot:1});
});
test('camera arrivals, circular clock, continuous roof reveal and easing',()=>{
 assert.equal(wrap(-1),119);assert.equal(wrap(Infinity),0);assert.equal(ease(-1),0);assert.equal(ease(2),1);assert.equal(ease(.5),.5);
 for(const stop of stops.slice(0,25)){assert.equal(state(stop.time).level,stop.floor);assert.ok(events.some(e=>e.kind==='bell'&&e.floor===stop.floor&&e.time===stop.time));}
 for(let t=0;t<120;t+=.031){const a=state(t),b=state(t+.001);assert.ok(b.level>=a.level);assert.ok(Math.abs(b.zoom-a.zoom)<.001);assert.deepEqual(a,state(t));}
 assert.deepEqual(state(0),state(120));assert.ok(Math.abs(state(119.999).level-25)<.00001);assert.ok(state(113).zoom<.5);
});
test('one event list drives pulses and all floor voices',()=>{
 for(const e of events){assert.ok(e.time>=0&&e.time<120);if(e.kind==='note'){assert.equal(pulse(e.time,e.floor),1);assert.ok(Math.abs(pulse(e.time+120,e.floor)-1)<1e-10);}}
 assert.equal(pulse(50,0),0);
});
test('deterministic stereo synthesis, exact length, headroom and seam at production rate',()=>{
 assert.throws(()=>sound(0),RangeError);assert.throws(()=>sound(1.5),RangeError);
 const a=sound(44100);assert.equal(a.left.length,seconds*44100);assert.equal(a.right.length,a.left.length);
 for(const channel of [a.left,a.right]){let peak=0,delta=0,energy=0;for(let i=0;i<channel.length;i++){assert.ok(Number.isFinite(channel[i]));peak=Math.max(peak,Math.abs(channel[i]));energy+=channel[i]**2;if(i)delta=Math.max(delta,Math.abs(channel[i]-channel[i-1]));}assert.ok(peak<.8&&peak>.01);assert.ok(energy>1);assert.ok(delta<.04);assert.ok(Math.abs(channel[0]-channel.at(-1))<.001);}
 assert.deepEqual(sound(2000),sound(2000));
});
test('cached renderer is order independent, periodic, complete and does not allocate layers per frame',async()=>{
 let allocations=0;const kept={document:globalThis.document,Image:globalThis.Image,FontFace:globalThis.FontFace,Path2D:globalThis.Path2D};
 const gradient=()=>({addColorStop(){}});
 const makeContext=()=>{const commands=[];return new Proxy({commands,createLinearGradient:gradient,createRadialGradient:gradient,measureText:s=>({width:String(s).length*15})}, {get(o,k){if(k in o)return o[k];return (...args)=>commands.push([k,...args.map(a=>a?.cacheId??a?.d??a)]);},set(o,k,v){o[k]=v;commands.push([k,typeof v==='object'?'gradient':v]);return true;}});};
 globalThis.document={createElement:()=>({cacheId:++allocations,getContext:makeContext}),fonts:{add(){}}};globalThis.FontFace=class{async load(){return this;}};
 globalThis.Image=class{cacheId='sheet';async decode(){}};globalThis.Path2D=class{constructor(d){this.d=d;}};
 await load();await load();assert.equal(allocations,25);
 const c=makeContext(),frame=t=>{c.commands.length=0;draw(c,t);return structuredClone(c.commands);};
 const a=frame(12);frame(82);assert.deepEqual(frame(12),a);assert.deepEqual(frame(0),frame(120));assert.deepEqual(frame(-1),frame(119));
 for(let t=0;t<120;t+=.25){const commands=frame(t);assert.ok(commands.some(a=>a[0]==='drawImage'&&a[2]===0&&a[3]===0)&&commands.every(a=>a.every(v=>typeof v!=='number'||Number.isFinite(v))));assert.equal(commands.filter(a=>a[0]==='save').length,commands.filter(a=>a[0]==='restore').length);}
 assert.equal(allocations,25);Object.assign(globalThis,kept);
});
