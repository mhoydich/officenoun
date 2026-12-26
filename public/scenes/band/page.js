import {seconds,draw,sound,load,sign} from './scene.js';
const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d'),play=document.querySelector('#play'),still=document.querySelector('#still'),status=document.querySelector('#status');
const ready=load();window.scene={seconds,draw,sound,ready};
let audio,buffer,source,gain,worker,playing=false,offset=0,epoch=0,frame=0,quiet=matchMedia('(prefers-reduced-motion: reduce)').matches;
still.setAttribute('aria-pressed',String(quiet));
const time=()=>playing?(offset+audio.currentTime-epoch)%seconds:offset;
const line=document.querySelector('#line');
function paint(){const at=quiet?0:time();draw(ctx,at);if(line.textContent!==sign(at))line.textContent=sign(at);if(playing&&!quiet)frame=requestAnimationFrame(paint);}
function prepare(){return new Promise((resolve,reject)=>{worker=new Worker('./worker.js',{type:'module'});worker.onmessage=({data})=>{worker.terminate();worker=null;if(data.error)return reject(new Error(data.error));buffer=audio.createBuffer(2,data.left.length,audio.sampleRate);buffer.copyToChannel(data.left,0);buffer.copyToChannel(data.right,1);resolve();};worker.onerror=()=>{worker.terminate();worker=null;reject(new Error('sound preparation failed'));};worker.postMessage(audio.sampleRate);});}
play.addEventListener('click',async()=>{
 play.disabled=true;
 try{
  if(playing){offset=time();playing=false;gain.gain.setTargetAtTime(0,audio.currentTime,.008);source.stop(audio.currentTime+.05);cancelAnimationFrame(frame);play.textContent='play';}
  else{
   if(!audio)audio=new AudioContext();await audio.resume();
   if(!buffer){play.textContent='tuning the office…';await prepare();}
   source=audio.createBufferSource();source.buffer=buffer;source.loop=true;gain=audio.createGain();gain.gain.value=0;source.connect(gain).connect(audio.destination);
   epoch=audio.currentTime;source.start(epoch,offset);gain.gain.linearRampToValueAtTime(1,epoch+.02);playing=true;play.textContent='pause';paint();
  }
  status.textContent='an original piece · five movements · 96 seconds';
 }catch(error){status.textContent='sound could not start. tap to try again.';play.textContent='try again';}
 finally{play.disabled=false;}
});
still.addEventListener('click',()=>{quiet=!quiet;still.setAttribute('aria-pressed',String(quiet));cancelAnimationFrame(frame);paint();});
const full=document.querySelector('#full');if(!document.fullscreenEnabled)full.hidden=true;
full.addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.querySelector('main').requestFullscreen();}catch{status.textContent='full screen is unavailable here.';}});
document.addEventListener('fullscreenchange',()=>full.textContent=document.fullscreenElement?'leave full screen':'full screen');
try{await ready;paint();play.disabled=false;play.textContent='tap to listen';}catch{status.textContent='the office could not load. please reload.';}
