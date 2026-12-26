import {stretches, routine, frame, clock, calendar, pose} from './logic.mjs';
const $ = id => document.getElementById(id);
let minutes=1, elapsed=0, running=false, started=0, lastIndex=-1, sound=false, audio;
const raw=new URLSearchParams(location.search).get('stretch');
let single=raw!==null && /^(?:[0-9])$/.test(raw) ? Number(raw) : null;
const motion=matchMedia('(prefers-reduced-motion: reduce)');
let still=motion.matches;
const canvas=$('figure'), ctx=canvas.getContext('2d');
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
function currentElapsed(){return elapsed+(running?(performance.now()-started)/1000:0);}
function announce(text){$('status').textContent=text;}
function render(){
  const f=frame(minutes,currentElapsed(),single), s=stretches[f.index];
  if(f.index!==lastIndex){
    lastIndex=f.index;
    const noun=OfficeNoun.forDay(21+f.index);
    $('noun').src=OfficeNoun.src(noun,'..');$('noun').alt=`whole office noun: ${noun.description}`;
    $('noun-label').textContent=`desk companion / day ${21+f.index}`;

    $('movement-note').textContent=s.note;$('steps').href=`guide.html#stretch-${f.index}`;
    canvas.setAttribute('aria-label',`jointed figure: ${s.name}. ${s.cue}`);
    if(running){announce(`${s.name}. ${s.cue}`);tickSound();}
  }
  $('name').textContent=f.done?'a little pause, finished.':s.name;
  $('cue').textContent=f.done?'stay here a moment, or carry on.':s.cue;
  $('card-label').textContent=`movement ${String(f.slot+1).padStart(2,'0')} / ${String(f.count).padStart(2,'0')}`;
  $('time').textContent=clock(f.stepRemaining);$('total').textContent=`${clock(f.remaining)} in all`;
  $('progress').max=f.total;$('progress').value=f.total-f.remaining;
  if(f.done && running){elapsed=f.total;running=false;tickSound();announce('all done. stay here a moment, or carry on.');}
  $('start').textContent=f.done?'start again':running?'pause':elapsed>0?'resume':'start stretching';
  $('session-label').textContent=f.done?'a little pause, finished':running?'take your time':elapsed>0?'paused':'ready when you are';
  $('skip').disabled=f.done;
  draw(f.index,still || !running ? Math.PI/2 : currentElapsed()*.8);
}
function draw(index,phase){
  if(!ctx)return;
  const p=pose(index,phase);ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,160,180);
  const line=(points,color,width)=>{ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();};
  if(index!==8){line([[47,100],[47,115],[111,115],[111,157]],'#33488f',5);line([[47,115],[47,157]],'#33488f',5);}
  line([p.neck,p.hip],'#13204d',13);
  for(const side of ['l','r']){line([p.neck,p[side+'e'],p[side+'h']],'#13204d',7);line([p.hip,p[side+'k'],p[side+'f']],'#13204d',8);}
  for(const key of ['le','re','lk','rk']){ctx.fillStyle='#ffb81f';ctx.fillRect(p[key][0]-3,p[key][1]-3,6,6);}
  ctx.fillStyle='#13204d';ctx.beginPath();ctx.arc(...p.head,12,0,Math.PI*2);ctx.fill();
  if(index===9){line([[p.head[0]+18,p.head[1]],[143,30]],'#33488f',2);ctx.fillStyle='#ffeecb';ctx.fillRect(141,19,14,23);}
}
function pause(message){if(running){elapsed=currentElapsed();running=false;announce(message);render();}}
function reset(){running=false;elapsed=0;lastIndex=-1;render();announce('ready when you are.');}
function updatePlan(){
  $('plan').textContent=single!==null?'one movement · 30 seconds':`${routine(minutes).length} movements · ${minutes===1?20:30} seconds each`;
}
$('start').addEventListener('click',()=>{
  if(running){pause('paused. resume whenever you like.');return;}
  if(frame(minutes,elapsed,single).done)elapsed=0;
  started=performance.now();running=true;announce(`${stretches[frame(minutes,elapsed,single).index].name}. ${stretches[frame(minutes,elapsed,single).index].cue}`);tickSound();render();
});
$('reset').addEventListener('click',reset);
$('skip').addEventListener('click',()=>{const f=frame(minutes,currentElapsed(),single);elapsed=(f.slot+1)*f.total/f.count;started=performance.now();if(elapsed>=f.total){running=false;announce('all done. stay here a moment, or carry on.');}render();});
document.querySelectorAll('[data-minutes]').forEach(button=>button.addEventListener('click',()=>{minutes=Number(button.dataset.minutes);single=null;document.querySelectorAll('[data-minutes]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));$('calendar-length').value=String(minutes);updatePlan();reset();}));
$('sound').addEventListener('click',()=>{if(sound){sound=false;$('sound').textContent='sound off';$('sound').setAttribute('aria-pressed','false');}else enableSound();});
function updateStill(){$('still').setAttribute('aria-pressed',String(still));$('still').textContent=still?'still view on':'still view';render();}
$('still').addEventListener('click',()=>{still=!still;updateStill();});
motion.addEventListener('change',()=>{still=motion.matches;updateStill();});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause('paused while you were away. resume whenever you like.');});
$('calendar-form').addEventListener('submit',event=>{
  event.preventDefault();
  try{
    const ics=calendar(new Date($('when').value),Number($('calendar-length').value));
    const url=URL.createObjectURL(new Blob([ics],{type:'text/calendar;charset=utf-8'}));
    const a=document.createElement('a');a.href=url;a.download='a-desk-stretch.ics';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
    $('calendar-status').textContent='file downloaded. open it in your calendar to add the stretch.';
  }catch{$('calendar-status').textContent='choose a future date and time.';$('when').focus();}
});
if(single!==null)document.querySelectorAll('[data-minutes]').forEach(b=>b.setAttribute('aria-pressed','false'));
updatePlan();updateStill();
// Draw at 20 fps only while moving. Timers use elapsed time, never tick counts.
setInterval(()=>{if(running && !document.hidden)render();},50);
