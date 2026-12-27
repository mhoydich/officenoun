import {stretches, routine, frame, clock, calendar, elapsedAt} from './logic.mjs';
import {draw as paint, load, wide, tall} from './scene.mjs';
const $ = id => document.getElementById(id);
let minutes=1, elapsed=0, running=false, started=0, lastIndex=-1, sound=false, audio;
const raw=new URLSearchParams(location.search).get('stretch');
let single=raw!==null && /^(?:[0-9])$/.test(raw) ? Number(raw) : null;
const motion=matchMedia('(prefers-reduced-motion: reduce)');
let still=motion.matches;
const canvas=$('figure'), ctx=canvas.getContext('2d'), narrow=matchMedia('(max-width: 760px)');
let sheets, size=wide, timer, wake, waking=false;
try {
  const saved=JSON.parse(localStorage.getItem('stretch')||'null');
  if(saved && [1,3,5].includes(saved.minutes)) {
    minutes=saved.minutes;still=motion.matches||!!saved.still;
    if(raw===null && (saved.single===null || Number.isInteger(saved.single)&&saved.single>=0&&saved.single<10)) {
      single=saved.single;elapsed=Math.min(frame(minutes,0,single).total,elapsedAt(saved.elapsed,saved.started,saved.running,Date.now()));
    }
  }
} catch {}
function remember(){try{localStorage.setItem('stretch',JSON.stringify({minutes,single,still,elapsed:currentElapsed(),started:Date.now(),running}));}catch{}}
async function keepAwake(){
  if(!running || document.hidden || wake || waking || !navigator.wakeLock)return;
  waking=true;try{const lock=await navigator.wakeLock.request('screen');if(!running||document.hidden){await lock.release();return;}wake=lock;lock.addEventListener('release',()=>{if(wake===lock)wake=null;});}catch{}finally{waking=false;}
}
function schedule(){
  clearTimeout(timer);
  if(running&&!document.hidden){keepAwake();timer=setTimeout(render,still?250:50);}
  else if(wake){wake.release().catch(()=>{});wake=null;}
}
$('interactive').hidden=false;
function tickSound() {
  if (!sound || !audio || audio.state!=='running') return;
  // A short, filtered noise tap, not a musical cue.
  const buffer=audio.createBuffer(1,Math.floor(audio.sampleRate*.13),audio.sampleRate);
  const data=buffer.getChannelData(0);
  for(let i=0;i<data.length;i++) data[i]=(Math.random()*2-1)*Math.sin(Math.PI*i/data.length)*Math.exp(-7*i/data.length);
  const source=audio.createBufferSource(), filter=audio.createBiquadFilter(), gain=audio.createGain();
  source.buffer=buffer; filter.type='lowpass'; filter.frequency.value=700;gain.gain.value=.16;
  source.connect(filter).connect(gain).connect(audio.destination);source.start();
  source.onended=()=>{source.disconnect();filter.disconnect();gain.disconnect();};
}
async function enableSound() {
  try {audio ||= new (window.AudioContext || window.webkitAudioContext)();await audio.resume();sound=audio.state==='running';}
  catch {sound=false;}
  $('sound').textContent=sound?'sound on':'sound unavailable';$('sound').setAttribute('aria-pressed',String(sound));tickSound();
}
function currentElapsed(){return elapsedAt(elapsed,started,running,Date.now());}
function announce(text){$('status').textContent=text;}
function render(){
  const f=frame(minutes,currentElapsed(),single), s=stretches[f.index];
  if(f.index!==lastIndex){
    lastIndex=f.index;
    $('movement-note').textContent=s.note;$('steps').href=`guide.html#stretch-${f.index}`;
    canvas.setAttribute('aria-label',`somebody in a yellow sweater shows the class how: ${s.name}. ${s.cue} whole Nouns sit around and follow along.`);
    if(running){announce(`${s.name}. ${s.cue}`);tickSound();try{navigator.vibrate?.(35);}catch{}}
  }
  $('name').textContent=f.done?'a little pause, finished.':s.name;
  $('cue').textContent=f.done?'stay here a moment, or carry on.':s.cue;
  $('card-label').textContent=`${f.slot+1} of ${f.count}`;
  $('time').textContent=clock(f.stepRemaining);$('total').textContent=`${clock(f.remaining)} in all`;
  $('progress').max=f.total;$('progress').value=f.total-f.remaining;
  if(f.done && running){elapsed=f.total;running=false;tickSound();announce('all done. stay here a moment, or carry on.');}
  $('start').textContent=f.done?'start again':running?'pause':elapsed>0?'resume':'start stretching';
  $('session-label').textContent=f.done?'a little pause, finished':running?'take your time':elapsed>0?'paused':'ready when you are';
  $('skip').disabled=f.done;
  const at=currentElapsed(), live=running && !still;
  if(sheets&&ctx)paint(ctx,size,sheets,{index:f.index,phase:live||(elapsed>0&&!still&&!f.done)?at*.8:Math.PI/2,time:still?0:at,left:1-Math.min(1,at/f.total),playing:!still&&at>0&&!f.done});
  schedule();
}
function pause(message){if(running){elapsed=currentElapsed();running=false;announce(message);render();}}
function reset(){running=false;elapsed=0;lastIndex=-1;render();announce('ready when you are.');}
function updatePlan(){
  $('plan').textContent=single!==null?'one movement · 30 seconds':`${routine(minutes).length} movements · ${minutes===1?20:30} seconds each`;
}
$('start').addEventListener('click',()=>{
  if(running){pause('paused. resume whenever you like.');return;}
  if(frame(minutes,elapsed,single).done)elapsed=0;
  started=Date.now();running=true;announce(`${stretches[frame(minutes,elapsed,single).index].name}. ${stretches[frame(minutes,elapsed,single).index].cue}`);tickSound();render();
});
$('reset').addEventListener('click',reset);
$('skip').addEventListener('click',()=>{const f=frame(minutes,currentElapsed(),single);elapsed=(f.slot+1)*f.total/f.count;started=Date.now();if(elapsed>=f.total){running=false;announce('all done. stay here a moment, or carry on.');}render();});
document.querySelectorAll('[data-minutes]').forEach(button=>button.addEventListener('click',()=>{minutes=Number(button.dataset.minutes);single=null;document.querySelectorAll('[data-minutes]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));$('calendar-length').value=String(minutes);updatePlan();reset();}));
$('sound').addEventListener('click',()=>{if(sound){sound=false;$('sound').textContent='sound off';$('sound').setAttribute('aria-pressed','false');}else enableSound();});
function updateStill(){$('still').setAttribute('aria-pressed',String(still));$('still').textContent=still?'still view on':'still view';render();}
$('still').addEventListener('click',()=>{still=!still;updateStill();});
motion.addEventListener('change',()=>{still=motion.matches;updateStill();});
document.addEventListener('visibilitychange',()=>{remember();render();});
window.addEventListener('pagehide',()=>{remember();clearTimeout(timer);if(wake){wake.release().catch(()=>{});wake=null;}});
document.addEventListener('click',event=>{
  if(running&&!event.target.closest('button,a,input,select,label,form'))pause('paused. resume whenever you like.');
  remember();
});
$('calendar-form').addEventListener('submit',event=>{
  event.preventDefault();
  try{
    const ics=calendar(new Date($('when').value),Number($('calendar-length').value));
    const url=URL.createObjectURL(new Blob([ics],{type:'text/calendar;charset=utf-8'}));
    const a=document.createElement('a');a.href=url;a.download='a-desk-stretch.ics';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
    $('calendar-status').textContent='file downloaded. open it in your calendar to add the stretch.';
  }catch{$('calendar-status').textContent='choose a future date and time.';$('when').focus();}
});
document.querySelectorAll('[data-minutes]').forEach(b=>b.setAttribute('aria-pressed',String(single===null&&Number(b.dataset.minutes)===minutes)));
$('calendar-length').value=String(minutes);
function fit(){size=narrow.matches?tall:wide;canvas.width=size.w;canvas.height=size.h;render();}
narrow.addEventListener('change',fit);
updatePlan();updateStill();fit();load().then(got=>{sheets=got;render();}).catch(()=>announce('the class is late. the written steps still work.'));
