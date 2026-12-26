import {seconds,draw as paint,sound,load,sign} from './scene.js';
const floor=document.querySelector('#floor'),line=document.querySelector('#line');
let shown='';
function draw(c,t){paint(c,t);if(c!==ctx)return;const [a,b]=sign(t);if(a!==shown){shown=a;floor.textContent=a;line.textContent=b;}}
const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d'),status=document.querySelector('#status');
const audioButton=document.querySelector('#sound'),pauseButton=document.querySelector('#pause'),stillButton=document.querySelector('#still');
const preference=matchMedia('(prefers-reduced-motion: reduce)');
let loaded=false;
let still=preference.matches,paused=false,held=0,anchor=performance.now()/1000,ac,source,gain,audioAnchor=0,muted=true;
const now=()=>paused?held:ac?held+ac.currentTime-audioAnchor:held+performance.now()/1000-anchor;
const ready=load();window.scene={seconds,draw,sound,ready};
function setStill(value){still=value;stillButton.setAttribute('aria-pressed',String(still));if(still&&loaded)draw(ctx,now());}
setStill(preference.matches);preference.addEventListener('change',e=>setStill(e.matches));
function frame(){if(!still&&!paused)draw(ctx,now());requestAnimationFrame(frame);}
ready.then(()=>{loaded=true;draw(ctx,0);audioButton.disabled=false;pauseButton.disabled=false;status.textContent='';requestAnimationFrame(frame);}).catch(()=>{status.textContent='the lift could not load. please reload.';});
stillButton.addEventListener('click',()=>setStill(!still));
pauseButton.addEventListener('click',async()=>{if(!paused){held=now();paused=true;if(ac)await ac.suspend();}else{anchor=performance.now()/1000;if(ac){await ac.resume();audioAnchor=ac.currentTime;}paused=false;}pauseButton.textContent=paused?'play':'pause';});
audioButton.addEventListener('click',async()=>{
  audioButton.disabled=true;
  try{
    if(!ac){
      held=now();ac=new AudioContext();await ac.suspend();status.textContent='making the music';
      const worker=new Worker(new URL('./sound-worker.js',import.meta.url),{type:'module'});
      const pcm=await new Promise((resolve,reject)=>{worker.onmessage=e=>resolve(e.data);worker.onerror=reject;worker.postMessage(ac.sampleRate);}).finally(()=>worker.terminate());
      const buffer=ac.createBuffer(2,pcm.left.length,ac.sampleRate);buffer.copyToChannel(pcm.left,0);buffer.copyToChannel(pcm.right,1);
      source=ac.createBufferSource();source.buffer=buffer;source.loop=true;gain=ac.createGain();gain.gain.value=0;source.connect(gain).connect(ac.destination);
      audioAnchor=ac.currentTime;source.start(0,held%seconds);if(!paused)await ac.resume();status.textContent='';
    }
    muted=!muted;gain.gain.setTargetAtTime(muted?0:1,ac.currentTime,.04);audioButton.textContent=muted?'start sound':'mute';
  }catch{if(ac)await ac.close();ac=null;anchor=performance.now()/1000;status.textContent='sound could not start. try again.';}
  finally{audioButton.disabled=false;}
});
