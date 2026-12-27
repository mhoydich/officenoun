import test from 'node:test';
import assert from 'node:assert/strict';
import {durations, progress, sceneAt} from '../public/sit/model.mjs';
import {middle, clean, divide} from '../public/settle/model.mjs';
test('clock handles every duration, background gaps and boundaries',()=>{assert.deepEqual(durations,[1,3,10]);for(const m of durations){assert.equal(progress(100,100,m),0);assert.equal(progress(100,100+m*30000,m),.5);assert.equal(progress(100,100+m*60000,m),1);assert.equal(progress(100,1e9,m),1);assert.equal(progress(100,0,m),0);}for(const args of [[0,0,2],[NaN,0,1],[0,Infinity,3]])assert.throws(()=>progress(...args),RangeError);});
test('scene is bounded, deterministic and gradual',()=>{assert.deepEqual(sceneAt(-1),sceneAt(0));assert.deepEqual(sceneAt(2),sceneAt(1));assert.throws(()=>sceneAt(NaN));let prev=sceneAt(0);for(let i=1;i<=1000;i++){const s=sceneAt(i/1000);assert.ok(s.light>=prev.light&&s.light-prev.light<.126);assert.ok(s.warmth>=0&&s.warmth<=.22);assert.ok(s.lean>=-4&&s.lean<=4);prev=s;}assert.deepEqual(sceneAt(.5),{light:107.5,warmth:.11,lean:0});});
test('equal middle is symmetric, bounded and equidistant for every accepted pair',()=>{for(let a=60;a<=80;a++)for(let b=60;b<=80;b++){const r=middle(a,b);assert.equal(r.value,middle(b,a).value);assert.ok(r.value>=Math.min(a,b)&&r.value<=Math.max(a,b));assert.equal(Math.abs(r.value-a),Math.abs(r.value-b));assert.ok(r.sum.includes(`${r.value}°f`));}for(const v of [59,81,70.5,NaN,Infinity,'70',null]){assert.throws(()=>middle(v,70));assert.throws(()=>middle(70,v));}});
test('division allocates exactly both bundles and leaves choice to person two',()=>{for(const choice of [0,1]){const r=divide(' half with chocolate ','half with crumbs',choice);assert.equal(r.second,choice===0?'half with chocolate':'half with crumbs');assert.notEqual(r.first,r.second);assert.deepEqual([r.first,r.second].sort(),['half with chocolate','half with crumbs'].sort());}for(const args of [['','b',0],['a','a',1],['a','b',2],['a','b',NaN],['a','b','0']])assert.throws(()=>divide(...args));});
test('text trimming and limits preserve text as text',()=>{assert.equal(clean('  a  '),'a');assert.equal(clean('x'.repeat(300)).length,240);assert.equal(clean('abcdef',3),'abc');assert.equal(clean('<img onerror=alert(1)>'),'<img onerror=alert(1)>');assert.throws(()=>clean(null));});
test('the window seat: colors ease from day to night, and the second sitter only comes halfway through',async()=>{
 const {tone,draw,cast}=await import('../public/sit/scene.mjs');assert.notDeepEqual(cast[0],cast[1]);assert.equal(tone('high',-1),tone('high',0));assert.equal(tone('high',2),tone('high',1));
 for(const n of ['high','mid','low','sea','wall'])for(let i=0;i<200;i++){const v=q=>tone(n,q).match(/\d+/g).map(Number),a=v(i/200),b=v((i+1)/200);assert.ok(a.every((c,j)=>c>=0&&c<=255&&Math.abs(c-b[j])<6));}
 let pictures=0;const ctx=new Proxy({}, {get:(o,k)=>/Gradient$/.test(k)?()=>({addColorStop(){}}):(...a)=>{if(k==='drawImage')pictures++;assert.ok(a.every(v=>typeof v!=='number'||Number.isFinite(v)));},set:()=>true}),at=(w,p)=>{pictures=0;draw(ctx,w,p,3,{day:{},night:{}});return pictures;};
 for(const w of [370,1280,1900]){assert.equal(at(w,0),1);assert.equal(at(w,.5),1);assert.equal(at(w,.8),2);assert.equal(at(w,1),2);}
});

test('sit idles without callbacks, survives blocked storage and ends hidden time without a late bell',async()=>{
 const {runInNewContext}=await import('node:vm'),{readFileSync}=await import('node:fs');
 let now=1000,id=0,bells=0;
 const param={setTargetAtTime(){},setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}};
 const node=()=>({gain:param,frequency:{},connect(){return this;},start(){},stop(){}});
 class AudioContext{constructor(){this.sampleRate=100;this.currentTime=0;this.state='running';}resume(){this.state='running';return Promise.resolve();}suspend(){this.state='suspended';return Promise.resolve();}createGain(){return node();}createBiquadFilter(){return node();}createBuffer(){return {getChannelData:()=>new Float32Array(300)};}createBufferSource(){return node();}createOscillator(){bells++;return node();}}
 const pending=new Map(),events={},elements=new Map();
 const el=name=>{if(!elements.has(name))elements.set(name,{value:'1',clientWidth:390,clientHeight:844,getContext:()=>null,setAttribute(){},addEventListener(){},focus(){}});return elements.get(name);};
 const document={hidden:false,getElementById:el,querySelector:()=>el('duration'),body:{classList:{add(){},remove(){}}},addEventListener:(name,fn)=>events[name]=fn};
 const source=readFileSync(new URL('../public/sit/app.mjs',import.meta.url),'utf8').replace(/^import .*;$/gm,'');
 runInNewContext(source,{progress,document,navigator:{},window:{AudioContext,addEventListener(){}},matchMedia:()=>({matches:false}),load:()=>Promise.resolve(null),Date:{now:()=>now},
 localStorage:{getItem(){throw Error();},setItem(){throw Error();}},setTimeout:(fn,delay)=>{pending.set(++id,{fn,delay});return id;},clearTimeout:id=>pending.delete(id)});
 assert.equal(pending.size,0);el('start').onclick();assert.equal(pending.size,1);
 document.hidden=true;events.visibilitychange();assert.equal(pending.size,0);
 now+=70000;document.hidden=false;events.visibilitychange();assert.equal(pending.size,0);assert.equal(el('leave').hidden,true);
 assert.equal(el('status').textContent,'your time passed while you were away. welcome back.');
 el('start').onclick();assert.equal(pending.size,1);el('leave').onclick();assert.equal(pending.size,0);
 await el('sound').onclick();el('start').onclick();await new Promise(setImmediate);assert.equal(bells,3);
 document.hidden=true;events.visibilitychange();now+=70000;document.hidden=false;events.visibilitychange();await new Promise(setImmediate);assert.equal(bells,3,'no bell after hidden completion');
});
