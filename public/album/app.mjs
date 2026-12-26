import {TRACKS,duration,position} from './score.mjs';
const $=id=>document.getElementById(id),buttons=[...document.querySelectorAll('[data-track]')];
let selected=0,context,gain,source,sourceGain,buffer,bufferIndex=-1,playing=false,offset=0,started=0,muted=false,request=0,worker,scene,filming=false,busy=false,lastUI=-1;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');let still=reduced.matches;
$('still').setAttribute('aria-pressed',String(still));
function time(){return playing?position(TRACKS[selected],offset+context.currentTime-started):offset;}
function stop(){if(source){const old=source,oldGain=sourceGain;oldGain.gain.cancelScheduledValues(context.currentTime);oldGain.gain.setTargetAtTime(0,context.currentTime,.006);old.stop(context.currentTime+.04);old.onended=()=>{old.disconnect();oldGain.disconnect();};source=null;}playing=false;}
function textTime(t){return `${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,'0')}`;}
function update(){buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===selected)));$('play').textContent=busy?'preparing…':playing?'pause':`play ${TRACKS[selected].title}`;$('play').disabled=busy;$('liner').textContent=TRACKS[selected].note;$('sleeve-number').textContent=`${selected+1} of 8`;document.body?.classList.toggle('playing',playing&&!still);document.body?.style.setProperty('--beat',`${120/TRACKS[selected].bpm}s`);}
function select(index){request++;busy=false;offset=0;stop();selected=index;lastUI=-1;buffer=null;bufferIndex=-1;if(worker){worker.terminate();worker=null;}filming=false;update();$('status').textContent='on the platter. press play when ready.';}
function begin(){source=context.createBufferSource();source.buffer=buffer;source.loop=true;sourceGain=context.createGain();sourceGain.gain.setValueAtTime(0,context.currentTime);sourceGain.gain.linearRampToValueAtTime(1,context.currentTime+.025);source.connect(sourceGain);sourceGain.connect(gain);started=context.currentTime;source.start(0,offset);playing=true;busy=false;update();$('status').textContent='playing. the end meets the beginning.';}
async function play(){filming=false;if(playing){offset=time();stop();update();$('status').textContent='paused. keeping your place.';return;}
  const token=++request;
  try {
    if(!context){context=new AudioContext();gain=context.createGain();gain.gain.value=muted?0:.8;gain.connect(context.destination);}
    await context.resume();if(token!==request)return;
    if(bufferIndex===selected){begin();return;}
    busy=true;update();$('status').textContent='making the record from notes. one moment.';
    worker=new Worker(new URL('./render-worker.mjs',import.meta.url),{type:'module'});
    worker.onmessage=({data})=>{if(data.request!==request)return;if(data.error){fail(data.error);return;}const audio=data.result;buffer=context.createBuffer(2,audio.channels[0].length,audio.sampleRate);audio.channels.forEach((c,i)=>buffer.copyToChannel(c,i));bufferIndex=selected;worker.terminate();worker=null;begin();};
    worker.onerror=()=>fail('the record could not be prepared. please try again.');worker.postMessage({id:TRACKS[selected].id,request:token});
  }catch(error){fail('sound could not start. please try again.');}
}
function fail(message){busy=false;stop();if(worker){worker.terminate();worker=null;}$('status').textContent=message;update();}
function choose(index){select(index);play();}
buttons.forEach((button,i)=>button.addEventListener('click',()=>choose(i)));
$('previous').onclick=()=>select((selected+7)%8);$('next').onclick=()=>select((selected+1)%8);$('play').onclick=play;
$('mute').onclick=()=>{muted=!muted;if(gain){gain.gain.cancelScheduledValues(context.currentTime);gain.gain.setTargetAtTime(muted?0:.8,context.currentTime,.015);}$('mute').setAttribute('aria-pressed',String(muted));$('mute').textContent=muted?'unmute':'mute';};
$('still').onclick=()=>{still=!still;filming=false;update();$('still').setAttribute('aria-pressed',String(still));};
reduced.addEventListener('change',e=>{still=e.matches;$('still').setAttribute('aria-pressed',String(still));});
$('tracks').addEventListener('keydown',e=>{if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;e.preventDefault();select(e.key==='Home'?0:e.key==='End'?7:(selected+(e.key==='ArrowDown'?1:7))%8);buttons[selected].focus();});
function fallback(){scene=null;$('model').hidden=true;$('fallback').hidden=false;}
await document.fonts.ready;
// the sleeves on the shelf are the same drawings as the ones in the crate
try{const {drawArt}=await import('./art.mjs');buttons.forEach((b,i)=>{const c=b.querySelector?.('canvas');if(c)drawArt(c.getContext('2d'),i);});}catch{/* the names are still there */}
try {const {createScene}=await import('./scene.mjs');scene=createScene($('model'),choose,fallback);$('fallback').hidden=true;}catch{fallback();}
function draw(t,index=selected){if(!Number.isFinite(t)||!Number.isInteger(index)||index<0||index>7)throw new RangeError('finite seconds and track 0–7 required');filming=true;scene?.draw(index,position(TRACKS[index],t),true,false);return {track:TRACKS[index].id,time:position(TRACKS[index],t)};}
window.album={draw,select,state:()=>({track:TRACKS[selected].id,time:time(),duration:duration(TRACKS[selected]),playing,muted,still,busy,webgl:!!scene}),tracks:TRACKS.map(t=>({id:t.id,title:t.title,duration:duration(t)}))};window.draw=draw;
function frame(){const t=time();if(!filming&& !document.hidden)scene?.draw(selected,t,playing,still);if(Math.floor(t)!==lastUI){$('time').textContent=`${textTime(t)} / ${textTime(duration(TRACKS[selected]))}`;$('progress').value=t/duration(TRACKS[selected]);lastUI=Math.floor(t);}requestAnimationFrame(frame);}
// Selecting a different zero-time track also refreshes its duration.
buttons.forEach(b=>b.addEventListener('click',()=>{lastUI=-1;}));
update();frame();
window.addEventListener('pagehide',()=>{request++;offset=time();stop();if(worker){worker.terminate();worker=null;}busy=false;const old=context;context=gain=null;buffer=null;bufferIndex=-1;old?.close();update();});
