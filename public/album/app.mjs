import {TRACKS,duration,position,wav} from './score.mjs';
import {restoreRecord,saveRecord,mediaControls,linkedRecord} from './transport.mjs';
const $=id=>document.getElementById(id),buttons=[...document.querySelectorAll('[data-track]')];
let selected=0,bufferIndex=-1,playing=false,offset=0,muted=false,request=0,worker,scene,filming=false,busy=false,lastUI=-1;
const record=new Audio();record.loop=true;record.preload='auto';let blobURL,raf,fade;
try{const saved=restoreRecord(localStorage,TRACKS);if(saved){selected=saved.index;offset=position(TRACKS[selected],saved.offset);muted=saved.muted;}}catch{}
const linked=linkedRecord(location.hash,TRACKS);if(linked>=0){selected=linked;offset=0;}
record.muted=muted;
function remember(){try{saveRecord(localStorage,TRACKS[selected].id,time(),muted);}catch{}}
function ramp(target,done){clearInterval(fade);const from=record.volume,start=performance.now();fade=setInterval(()=>{const amount=Math.min(1,(performance.now()-start)/80);record.volume=from+(target-from)*amount;if(amount===1){clearInterval(fade);done?.();}},10);}
function media(){
 if(!navigator.mediaSession)return;
 try{mediaControls(navigator.mediaSession,new MediaMetadata({title:TRACKS[selected].title,artist:'office noun',album:'music for an office',artwork:[{src:new URL('/apps/icons/album-512.png',location.href).href,sizes:'512x512',type:'image/png'}]}),{
  play:()=>{if(!playing)play();},pause:()=>{if(playing)play();},previoustrack:()=>choose((selected+7)%8),nexttrack:()=>choose((selected+1)%8),
  seekto:({seekTime})=>{if(Number.isFinite(seekTime)){offset=position(TRACKS[selected],seekTime);record.currentTime=offset;remember();}}
 });navigator.mediaSession.playbackState=playing?'playing':'paused';}catch{}
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)');let still=reduced.matches;
$('still').setAttribute('aria-pressed',String(still));$('mute').setAttribute('aria-pressed',String(muted));$('mute').textContent=muted?'unmute':'mute';
function time(){return playing?position(TRACKS[selected],record.currentTime):offset;}
function stop(){playing=false;ramp(0,()=>record.pause());}
function textTime(t){return `${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,'0')}`;}
function update(){buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===selected)));$('play').textContent=busy?'preparing…':playing?'pause':`play ${TRACKS[selected].title}`;$('play').disabled=busy;$('liner').textContent=TRACKS[selected].note;$('sleeve-number').textContent=`${selected+1} of 8`;document.body?.classList.toggle('playing',playing&&!still&&!document.hidden);document.body?.style.setProperty('--beat',`${120/TRACKS[selected].bpm}s`);media();remember();schedule(true);}
function select(index){if(!Number.isInteger(index)||index<0||index>=TRACKS.length)throw new RangeError('track 0–7 required');request++;busy=false;stop();clearInterval(fade);record.pause();offset=0;selected=index;lastUI=-1;bufferIndex=-1;if(blobURL){URL.revokeObjectURL(blobURL);blobURL=null;}record.removeAttribute('src');record.load();if(worker){worker.terminate();worker=null;}filming=false;try{history.replaceState(null,'','#track='+TRACKS[selected].id);}catch{}update();$('status').textContent='on the platter. press play when ready.';}
async function begin(){const token=request;try{clearInterval(fade);record.volume=0;record.currentTime=offset;await record.play();if(token!==request)return;playing=true;busy=false;ramp(.8);update();$('status').textContent='playing. the end meets the beginning.';}catch{if(token===request)fail('sound could not start. please try again.');}}
async function play(){if(busy)return;filming=false;if(playing){offset=time();stop();update();$('status').textContent='paused. keeping your place.';return;}
  const token=++request;
  try {
    if(bufferIndex===selected){begin();return;}
    // Unlock this element during the tap while the worker prepares the record.
    const silence=wav({sampleRate:44100,channels:[new Float32Array(441),new Float32Array(441)]});
    if(blobURL)URL.revokeObjectURL(blobURL);blobURL=URL.createObjectURL(new Blob([silence],{type:'audio/wav'}));record.src=blobURL;record.volume=0;record.play().catch(()=>{});
    busy=true;update();$('status').textContent='making the record from notes. one moment.';
    worker=new Worker(new URL('./render-worker.mjs',import.meta.url),{type:'module'});
    worker.onmessage=({data})=>{if(data.request!==request)return;if(data.error){fail(data.error);return;}if(blobURL)URL.revokeObjectURL(blobURL);blobURL=URL.createObjectURL(new Blob([data.bytes],{type:'audio/wav'}));record.src=blobURL;bufferIndex=selected;worker.terminate();worker=null;begin();};
    worker.onerror=()=>fail('the record could not be prepared. please try again.');worker.postMessage({id:TRACKS[selected].id,request:token});
  }catch(error){fail('sound could not start. please try again.');}
}
function fail(message){busy=false;stop();if(worker){worker.terminate();worker=null;}$('status').textContent=message;update();}
function choose(index){select(index);play();}
buttons.forEach((button,i)=>button.addEventListener('click',()=>choose(i)));
$('previous').onclick=()=>select((selected+7)%8);$('next').onclick=()=>select((selected+1)%8);$('play').onclick=play;
$('mute').onclick=()=>{muted=!muted;record.muted=muted;remember();$('mute').setAttribute('aria-pressed',String(muted));$('mute').textContent=muted?'unmute':'mute';};
$('still').onclick=()=>{still=!still;filming=false;update();$('still').setAttribute('aria-pressed',String(still));};
reduced.addEventListener('change',e=>{still=e.matches;update();$('still').setAttribute('aria-pressed',String(still));});
$('tracks').addEventListener('keydown',e=>{if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;e.preventDefault();select(e.key==='Home'?0:e.key==='End'?7:(selected+(e.key==='ArrowDown'?1:7))%8);buttons[selected].focus();});
function fallback(){scene=null;$('model').hidden=true;$('fallback').hidden=false;}
await document.fonts.ready;
// the sleeves on the shelf are the same drawings as the ones in the crate
try{const {drawArt}=await import('./art.mjs');buttons.forEach((b,i)=>{const c=b.querySelector?.('canvas');if(c)drawArt(c.getContext('2d'),i);});}catch{/* the names are still there */}
try {const {createScene}=await import('./scene.mjs');scene=createScene($('model'),choose,fallback);$('fallback').hidden=true;}catch{fallback();}
function draw(t,index=selected){if(!Number.isFinite(t)||!Number.isInteger(index)||index<0||index>7)throw new RangeError('finite seconds and track 0–7 required');filming=true;scene?.draw(index,position(TRACKS[index],t),true,false);return {track:TRACKS[index].id,time:position(TRACKS[index],t)};}
window.album={draw,select,state:()=>({track:TRACKS[selected].id,time:time(),duration:duration(TRACKS[selected]),playing,muted,still,busy,webgl:!!scene}),tracks:TRACKS.map(t=>({id:t.id,title:t.title,duration:duration(t)}))};window.draw=draw;
function frame(){const t=time();if(!filming&& !document.hidden)scene?.draw(selected,t,playing,still);if(Math.floor(t)!==lastUI){$('time').textContent=`${textTime(t)} / ${textTime(duration(TRACKS[selected]))}`;$('progress').value=t/duration(TRACKS[selected]);lastUI=Math.floor(t);}schedule();}
function schedule(force=false){cancelAnimationFrame(raf);if(!document.hidden&&(force||playing&&!filming||lastUI===-1))raf=requestAnimationFrame(frame);}
window.addEventListener('hashchange',()=>{const index=linkedRecord(location.hash,TRACKS);if(index>=0&&index!==selected)select(index);});
document.addEventListener('visibilitychange',()=>{remember();update();});
record.addEventListener('pause',()=>{if(playing){offset=time();playing=false;update();}});
record.addEventListener('error',()=>{if(busy||playing)fail('sound could not start. please try again.');});
// Selecting a different zero-time track also refreshes its duration.
buttons.forEach(b=>b.addEventListener('click',()=>{lastUI=-1;}));
update();frame();
window.addEventListener('pagehide',()=>{remember();request++;offset=time();stop();if(worker){worker.terminate();worker=null;}busy=false;cancelAnimationFrame(raf);});
