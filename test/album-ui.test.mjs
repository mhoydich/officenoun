import test from 'node:test';
import assert from 'node:assert/strict';
test('player without WebGL: gesture gate, selection, worker cancellation, shared clock, pause, mute and filming validation',async()=>{
 const originals=new Map();function global(name,value){originals.set(name,Object.getOwnPropertyDescriptor(globalThis,name));Object.defineProperty(globalThis,name,{value,writable:true,configurable:true});}
 class Element {constructor(){this.handlers={};this.attrs={};this.hidden=false;}setAttribute(k,v){this.attrs[k]=v;}addEventListener(k,fn){(this.handlers[k]??=[]).push(fn);}focus(){this.focused=true;}click(){this.onclick?.();this.handlers.click?.forEach(fn=>fn());}}
 const elements=new Map(),buttons=Array.from({length:8},()=>new Element());const el=id=>{if(!elements.has(id))elements.set(id,new Element());return elements.get(id);};let frame,ctx,worker;
 const param=()=>({value:0,cancelScheduledValues(){},setTargetAtTime(v){this.value=v;},setValueAtTime(v){this.value=v;},linearRampToValueAtTime(v){this.value=v;}});
 class Context {constructor(){ctx=this;this.currentTime=0;this.destination={};}resume(){return Promise.resolve();}createGain(){return {gain:param(),connect(){},disconnect(){}};}createBuffer(){return {copyToChannel(){}};}createBufferSource(){return {connect(){},disconnect(){},start(){},stop(){}};}close(){}}
 class Worker {constructor(){worker=this;}postMessage(data){this.data=data;}terminate(){this.terminated=true;}ready(){this.onmessage({data:{request:this.data.request,result:{sampleRate:44100,channels:[new Float32Array(16),new Float32Array(16)]}}});}}
 global('document',{getElementById:el,querySelectorAll:()=>buttons,fonts:{ready:Promise.resolve()},hidden:false});global('window',{addEventListener(){}});global('matchMedia',()=>({matches:true,addEventListener(){}}));global('requestAnimationFrame',fn=>{frame=fn;});global('AudioContext',Context);global('Worker',Worker);
 try {
  await import('../public/album/app.mjs');const api=window.album;
  assert.equal(api.state().webgl,false);assert.equal(api.state().still,true);assert.equal(ctx,undefined,'no audio context before a gesture');assert.equal(el('fallback').hidden,false);
  buttons[2].click();await Promise.resolve();assert.equal(api.state().busy,true);worker.ready();assert.equal(api.state().playing,true);ctx.currentTime=12.5;assert.equal(api.state().time,12.5);frame();assert.equal(el('time').textContent,'0:12 / 1:20');
  el('mute').click();assert.equal(api.state().muted,true);assert.equal(api.state().playing,true);
  el('play').click();assert.equal(api.state().playing,false);ctx.currentTime=30;assert.equal(api.state().time,12.5);
  el('play').click();await Promise.resolve();assert.equal(api.state().playing,true);ctx.currentTime=31;assert.equal(api.state().time,13.5);
  api.select(3);frame();assert.equal(el('time').textContent,'0:00 / 1:25');assert.equal(api.state().playing,false);
  buttons[4].click();await Promise.resolve();const previous=worker;buttons[5].click();await Promise.resolve();assert.equal(previous.terminated,true);previous.ready();assert.equal(api.state().playing,false);worker.ready();assert.equal(api.state().track,'meeting');assert.equal(api.state().playing,true);
  assert.throws(()=>api.draw(NaN),RangeError);assert.throws(()=>api.draw(0,8),RangeError);assert.deepEqual(api.draw(5,0),{track:'lift',time:5});assert.equal(api.state().track,'meeting','filming does not change audio selection');
  el('tracks').handlers.keydown[0]({key:'End',preventDefault(){}});assert.equal(api.state().track,'lights');assert.equal(buttons[7].focused,true);
 }finally{for(const [name,descriptor]of originals)descriptor?Object.defineProperty(globalThis,name,descriptor):delete globalThis[name];}
});
