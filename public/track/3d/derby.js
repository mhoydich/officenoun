import { snapshot, pacific } from './model.mjs';
import { makeSound } from './sound.js';
const R=window.RACE,T=window.TRACK,H=window.HORSES,$=id=>document.getElementById(id),numbers={},pending=new Set(),retry=new Map();
const calm=matchMedia('(prefers-reduced-motion: reduce)');
let still=calm.matches,view='side',skew=0,scene=null,audio=null,visible=true,held=null,manual=null,lastWords='',lastRace=0;
const now=()=>Date.now()+skew;
async function clock(){const a=Date.now();try{const response=await fetch(`./?clock=${a}`,{method:'HEAD',cache:'no-store'}),b=Date.now(),date=Date.parse(response.headers.get('date'));if(Number.isFinite(date)&&b-a<4000){const offset=date+(Number(response.headers.get('age'))||0)*1000+500-(a+b)/2;if(Math.abs(offset)>1500)skew=offset;}}catch{}}
async function want(n){
  if(numbers[n]||pending.has(n)||Date.now()<(retry.get(n)||0))return;pending.add(n);
  try{for(const door of ['https://api.drand.sh','https://api2.drand.sh','https://api3.drand.sh','https://drand.cloudflare.com']){
    const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),3000);
    try{const response=await fetch(`${door}/${R.CHAIN}/public/${R.round(n)}`,{signal:abort.signal,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'});if(response.ok){const data=await response.json();if(Number(data.round)===R.round(n)&&R.isNumber(data.randomness)){numbers[n]={hex:data.randomness,seen:now()};break;}}}catch{}finally{clearTimeout(timer);}
  }}finally{pending.delete(n);retry.set(n,Date.now()+5000);for(const key of Object.keys(numbers))if(+key<n-2)delete numbers[key];for(const key of retry.keys())if(key<n-2)retry.delete(key);}
}
function state(ms=manual??now()){return snapshot(T,ms,numbers);}
function words(s){
  $('race').textContent=`race ${s.n}${window.GUEST_RACES[s.n]?' · guests are here':''}`;
  $('time').textContent=pacific(s.ms);
  $('next').textContent=s.u<0?`gate in ${Math.ceil(-s.u)} seconds`:`next gate in ${Math.ceil(s.next)} seconds`;
  const text=s.known||s.u<0?s.call.text:'waiting for the public number. no result until it arrives.';
  if(text!==lastWords){$('call').textContent=text;lastWords=text;}
  const result=s.known&&s.result&&s.u>=s.then.photo-R.AT.off?s.result:null;
  const order=result?result.order:s.runs;
  $('runners').replaceChildren(...order.map((id,index)=>{const li=document.createElement('li'),name=document.createElement('b'),detail=document.createElement('small');li.style.setProperty('--horse',H[id].body);name.textContent=H[id].name;detail.textContent=`stall ${s.runs.indexOf(id)+1}${result?` · place ${index+1}`:H[id].guest?' · guest':''}`;li.append(name,detail);return li;}));
  $('next-title').textContent=`next · race ${s.n+1} · ${pacific(R.start(s.n+1)+R.AT.off*1000)}`;
  $('next-runners').textContent=R.field(s.n+1).runs.map(id=>H[id].name).join(' · ');
}
function draw(ms=manual??now()){
  const s=state(ms);if(scene){if(still){if(!held)held=s;scene.draw(held,view,true);}else scene.draw(s,view,false);}return s;
}
window.derby={state,draw,setTime(ms){manual=ms;held=null;words(state());return draw();},live(){manual=null;held=null;},setNumber(n,hex,seen=0){if(!R.isNumber(hex))throw new Error('Expected a 64-digit lowercase race number');numbers[n]={hex,seen};held=null;}};
window.draw=draw;
for(const button of document.querySelectorAll('[data-camera]'))button.addEventListener('click',()=>{view=button.dataset.camera;document.querySelectorAll('[data-camera]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));draw();});
function hold(on){still=on;held=null;$('still').setAttribute('aria-pressed',String(still));draw();}
$('still').addEventListener('click',()=>hold(!still));calm.addEventListener('change',()=>hold(calm.matches));hold(still);
$('sound').addEventListener('click',async()=>{try{if(audio){await audio.close();audio=null;}else{audio=makeSound();await audio.context.resume();}$('sound').textContent=audio?'mute':'sound on';$('sound').setAttribute('aria-pressed',String(!!audio));}catch{$('sound').textContent='sound unavailable';}});
document.addEventListener('visibilitychange',()=>{if(audio){if(document.hidden)audio.context.suspend();else audio.context.resume();}});
let loading=false;
async function load(){if(loading)return;loading=true;try{const {createScene}=await import('./scene.js');scene=createScene($('scene'));$('fallback').hidden=true;draw();}catch{$('scene').hidden=true;$('fallback').textContent='The paper course needs WebGL. The live runners and result are listed below.';}}
$('scene').addEventListener('webglcontextlost',event=>{event.preventDefault();scene=null;$('fallback').hidden=false;$('fallback').textContent='The picture has paused. The live race card is still running.';});
if('IntersectionObserver'in window)new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible){load();draw();}},{rootMargin:'150px'}).observe($('scene'));else load();
new ResizeObserver(()=>draw()).observe($('scene'));
function frame(){requestAnimationFrame(frame);if(visible&&!document.hidden&&!still)draw();}
function tick(){const s=state();if(manual===null&&s.ms>R.roundTime(s.round)+150)want(s.n);if(s.n!==lastRace){held=null;lastRace=s.n;}words(s);if(audio&&!document.hidden)audio.tick(s);}
clock().then(()=>{tick();draw();});tick();setInterval(tick,250);setInterval(clock,60000);frame();
