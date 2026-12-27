import * as THREE from './vendor/three-used.module.min.js';
import { duration, sampleRate, voices, floors, score, render, pulse, loopTime } from './score.mjs';
import {readMix,mixHash,readSaved,saveMix,ticker} from './state.mjs';
const $ = id => document.getElementById(id);
const canvas = $('scene');
let saved={};try{saved=readSaved(localStorage);}catch{}
const enabled = readMix(location.hash)||saved.enabled||[true,true,true];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let still = reduced.matches||!!saved.still, muted = !!saved.muted, context, master, epoch = 0, running = false, filming = false;
const gains = [];let changing=false;
function remember(){try{saveMix(localStorage,enabled,muted,still);}catch{}try{history.replaceState(null,'',mixHash(enabled));}catch{}}
const ticks=ticker(frame);
function schedule(){ticks.stop();if(running&&!filming&&!document.hidden)ticks.next(still?250:50);}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)frame();else ticks.stop();});
window.addEventListener('pagehide',()=>{ticks.stop();context?.suspend().catch(()=>{});});
window.addEventListener('pageshow',()=>{if(context?.state==='suspended'){running=false;$('start').innerHTML='Let it hum <span>▶</span>';}frame();});
const C = {navy:0x13204d,deep:0x0b1533,cream:0xffeecb,sun:0xffb81f,coral:0xff5f3f,mint:0x79d3bd,blue:0x33488f,violet:0xb79bff};
const scene = new THREE.Scene(); scene.background = new THREE.Color(C.navy);
const camera = new THREE.PerspectiveCamera(36, 1, .1, 100);
scene.add(new THREE.AmbientLight(C.cream, 2));
const light = new THREE.DirectionalLight(0xffffff, 2.3); light.position.set(-4, 12, 8); scene.add(light);
let renderer;
try { renderer = new THREE.WebGLRenderer({canvas, antialias:true, preserveDrawingBuffer:true}); renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.outputColorSpace = THREE.SRGBColorSpace; }
catch { $('fallback').hidden = false; }
const floorGroups = [], hitTargets = [], nouns = [], lamps = [];
function box(parent, x,y,z, w,h,d, color) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshLambertMaterial({color}));
  mesh.position.set(x,y,z); parent.add(mesh); return mesh;
}
function cylinder(parent,x,y,z,r,h,color) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,12),new THREE.MeshLambertMaterial({color}));mesh.position.set(x,y,z);parent.add(mesh);return mesh;
}
function label(text, x,y,z, color='#ffeecb', size=1) {
  const c=document.createElement('canvas'); c.width=256;c.height=64;
  const ctx=c.getContext('2d');ctx.font='700 30px sans-serif';ctx.textAlign='center';ctx.fillStyle=color;ctx.fillText(text,128,44);
  const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map,depthTest:true}));s.position.set(x,y,z);s.scale.set(size,size/4,1);scene.add(s);return s;
}
box(scene,0,-.22,0,9,.35,5.5,C.deep);
box(scene,0,-.03,0,7.3,.16,3.8,C.blue);
for(let f=0;f<3;f++) {
  const g=new THREE.Group();g.position.y=f*2.15;scene.add(g);floorGroups.push(g);
  const slab=box(g,0,0,0,6.8,.16,3.2,C.cream);slab.userData.floor=f;hitTargets.push(slab);
  // Open paper model: rear wall, slim uprights, no front glazing.
  const back=box(g,0,1, -1.48,6.65,1.95,.12,[C.blue,C.coral,C.mint][f]);back.userData.floor=f;hitTargets.push(back);
  for(const x of [-3.25,3.25]) box(g,x,1,0,.12,2.05,3.1,C.cream);
  for(const x of [-2.1,0,2.1]) {
    box(g,x,1.3,-1.38,1.35,1.05,.06,C.deep);
    box(g,x,1.3,-1.32,.05,1.05,.05,C.cream);
    box(g,x,1.3,-1.32,1.35,.05,.05,C.cream);
  }
  label(['01','02','03'][f],3.65,f*2.15+.65,1.65,['#ffb81f','#ff5f3f','#79d3bd'][f],.55);
  const lamp=box(g,0,1.88,.1,.85,.08,.48,C.sun);lamps.push(lamp);
  box(g,0,2.02,.1,.04,.25,.04,C.deep);
  // Whole 32x32 Office Noun, with transparent margin. A sprite always faces the lens.
  const noun=OfficeNoun.forDay([11,18,20][f]);
  const textureCanvas=document.createElement('canvas');textureCanvas.width=36;textureCanvas.height=36;
  const ctx=textureCanvas.getContext('2d');
  noun.grid.forEach((row,y)=>row.forEach((color,x)=>{if(color){ctx.fillStyle=color;ctx.fillRect(x+2,y+2,1,1);}}));
  const map=new THREE.CanvasTexture(textureCanvas);map.magFilter=THREE.NearestFilter;map.minFilter=THREE.NearestFilter;map.colorSpace=THREE.SRGBColorSpace;
  const person=new THREE.Sprite(new THREE.SpriteMaterial({map,alphaTest:.5}));person.scale.set(1.35,1.35,1);person.position.set(f===1?1.8:.4,.77,.75);g.add(person);nouns.push(person);
}
box(scene,0,6.43,0,7,.18,3.4,C.cream);
box(scene,0,6.58,0,6.6,.14,3,C.blue);
label('OFFICE',0,6.9,0,'#ffeecb',1.7);
// Lift: a small concert hall for one bass note.
const lift=new THREE.Group();floorGroups[0].add(lift);
box(lift,-2.05,.8,-.1,1.25,1.55,1.15,C.blue);
const doorL=box(lift,-2.35,.8,.51,.57,1.4,.06,C.violet);
const doorR=box(lift,-1.75,.8,.51,.57,1.4,.06,C.violet);
box(lift,-1.22,1,.55,.12,.16,.06,C.sun);
box(floorGroups[0],1.9,.35,-.2,1.3,.6,.7,C.coral);
box(floorGroups[0],1.9,.69,-.2,1.4,.08,.8,C.sun);
// Copier and a politely rotating fan.
const copier=new THREE.Group();copier.position.set(-1.65,.1,.2);floorGroups[1].add(copier);
box(copier,0,.36,0,1.2,.72,.8,C.cream);box(copier,0,.75,0,1.25,.12,.85,C.deep);
box(copier,.32,.84,.1,.25,.04,.2,C.mint);box(copier,0,.36,.42,.85,.06,.04,C.blue);
const paper=box(copier,0,.8,.55,.7,.03,.7,C.cream);
const fan=new THREE.Group();fan.position.set(.45,1.08,-.1);floorGroups[1].add(fan);
box(floorGroups[1],.45,.42,-.1,.08,.8,.08,C.deep);box(floorGroups[1],.45,.08,-.1,.6,.09,.4,C.deep);
for(let i=0;i<3;i++){const blade=box(fan,0,0,0,.12,.83,.06,C.violet);blade.rotation.z=i*Math.PI/3;}
cylinder(floorGroups[1],.45,1.08,-.1,.11,.13,C.sun).rotation.x=Math.PI/2;
// Kitchen, the lead instrument.
box(floorGroups[2],-1.8,.55,.05,1.8,.12,.9,C.cream);
for(const x of [-2.5,-1.1])box(floorGroups[2],x,.28,.05,.08,.55,.7,C.blue);
const kettle=new THREE.Group();kettle.position.set(-1.8,.65,.05);floorGroups[2].add(kettle);
cylinder(kettle,0,.26,0,.27,.44,C.sun);cylinder(kettle,0,.5,0,.2,.06,C.deep);
const spout=box(kettle,.3,.33,0,.25,.12,.13,C.sun);spout.rotation.z=.5;
box(kettle,-.3,.26,0,.08,.34,.08,C.deep);box(kettle,-.22,.41,0,.2,.06,.08,C.deep);
const steam=[];for(let i=0;i<3;i++)steam.push(box(floorGroups[2],-1.8,.9+i*.18,.05,.07,.1,.04,C.cream));
// Rain is printed as short strokes; each shower has a corresponding score event.
const rain=[];for(let i=0;i<24;i++)rain.push(box(scene,3.8+(i%3)*.24, .5+(i%8)*.8,-.8+(i%4)*.43,.025,.17,.025,C.mint));
const moon=new THREE.Mesh(new THREE.CircleGeometry(.48,48),new THREE.MeshBasicMaterial({color:C.cream}));moon.position.set(-4,7,-3);scene.add(moon);
let yaw=.38, elevation=.25;
function setCamera(home=false){
  const angle=home?.38:yaw, elev=home?.25:elevation;
  const aspect=canvas.clientWidth/canvas.clientHeight;
  const distance=aspect<1?23:19;
  camera.aspect=aspect;camera.position.set(Math.sin(angle)*distance,3+distance*elev,Math.cos(angle)*distance);
  camera.lookAt(0,3.2,0);camera.updateProjectionMatrix();
}
function paint(t, canonical=false){
  t=loopTime(t);setCamera(canonical);
  const active=canonical?[true,true,true]:enabled;
  const p=v=>active[floors[v]]?pulse(v,t):0;
  doorL.position.x=-2.35-p('lift')*.2;doorR.position.x=-1.75+p('lift')*.2;
  lamps.forEach((lamp,f)=>{lamp.scale.setScalar(1+(active[f]?.15*p('lamps'):0));lamp.material.color.setHex(active[f]?C.sun:C.blue);});
  paper.position.z=.55+.3*p('copier');copier.scale.y=1+.035*p('copier');
  fan.rotation.z=p('fan')*Math.PI*.55;
  kettle.rotation.z=-.12*p('kettle');
  steam.forEach((s,i)=>{s.position.y=1.17+i*.18+p('kettle')*.15;s.scale.setScalar(.3+p('kettle'));});
  rain.forEach((r,i)=>{r.position.y=.5+(i%8)*.8-p('rain')*.35;r.scale.y=.4+p('rain');});
  nouns.forEach((noun,f)=>{noun.position.y=.77+.035*p(['lift','copier','kettle'][f]);});
  floorGroups.forEach((g,f)=>g.children.forEach(o=>{if(o.material&&o!==nouns[f]){o.material.transparent=true;o.material.opacity=active[f]?1:.32;}}));
  moon.quaternion.copy(camera.quaternion);
  renderer?.render(scene,camera);
}
function resize(){renderer?.setSize(canvas.clientWidth,canvas.clientHeight,false);paint(0);}
new ResizeObserver(resize).observe(canvas);
function currentTime(){return context?loopTime(Math.max(0,context.currentTime-epoch)):0;}
function frame(){if(filming||document.hidden){ticks.stop();return;}const t=currentTime();paint(still?0:t);$('time').textContent=`${String(Math.floor(t/60)).padStart(2,'0')}:${String(Math.floor(t%60)).padStart(2,'0')}`;schedule();}
window.hum={duration, draw(t){if(!Number.isFinite(t))throw new TypeError('draw(t) requires finite seconds');filming=true;ticks.stop();paint(t,true);},score};
function resumeFrames(){filming=false;frame();}
function updateStill(){ $('still').setAttribute('aria-pressed',String(still));remember();resumeFrames(); }
updateStill();reduced.addEventListener('change',e=>{still=e.matches;updateStill();});
$('still').onclick=()=>{still=!still;updateStill();resumeFrames();};
$('home').onclick=()=>{yaw=.38;elevation=.25;resumeFrames();paint(still?0:currentTime());};
$('start').onclick=async()=>{
  if(changing)return;changing=true;
  try{
    if(!context){
      context=new AudioContext();await context.resume();
      master=context.createGain();master.gain.value=0;master.connect(context.destination);
      const buffers=voices.map(voice=>{const data=render(voice);const buffer=context.createBuffer(1,data.length,sampleRate);buffer.copyToChannel(data,0);return buffer;});
      epoch=context.currentTime+.08;
      voices.forEach((voice,i)=>{const gain=context.createGain();gain.gain.value=enabled[floors[voice]]?1:0;gain.connect(master);gains.push({voice,gain});const source=context.createBufferSource();source.buffer=buffers[i];source.loop=true;source.connect(gain);source.start(epoch);});
      master.gain.setTargetAtTime(muted?0:.8,epoch,.02);running=true;
    }else if(running){master.gain.setTargetAtTime(0,context.currentTime,.02);await new Promise(resolve=>setTimeout(resolve,100));await context.suspend();running=false;}
    else{await context.resume();master.gain.setTargetAtTime(muted?0:.8,context.currentTime,.02);running=true;}
    $('start').innerHTML=running?'Pause the hum <span>Ⅱ</span>':'Let it hum <span>▶</span>';
    $('status').textContent=running?'The kettle has the melody. Naturally.':'The building is taking a breath.';
    resumeFrames();
  }catch{ context?.close().catch(()=>{});context=null;master=null;gains.length=0;running=false;ticks.stop();$('status').textContent='Sound could not start. Try again in a browser with Web Audio.'; }finally{changing=false;}
};
$('mute').onclick=()=>{muted=!muted;if(master)master.gain.setTargetAtTime(muted?0:.8,context.currentTime,.015);$('mute').setAttribute('aria-pressed',String(muted));$('mute').textContent=muted?'Unmute':'Mute';remember();};
$('mute').setAttribute('aria-pressed',String(muted));$('mute').textContent=muted?'Unmute':'Mute';
function toggleFloor(f){enabled[f]=!enabled[f];const b=document.querySelector(`[data-floor="${f}"]`);b.setAttribute('aria-pressed',String(enabled[f]));b.querySelector('.state').textContent=enabled[f]?'ON':'OFF';gains.forEach(({voice,gain})=>{if(floors[voice]===f)gain.gain.setTargetAtTime(enabled[f]?1:0,context.currentTime,.015);});remember();resumeFrames();paint(still?0:currentTime());}
document.querySelectorAll('[data-floor]').forEach(b=>{const on=enabled[Number(b.dataset.floor)];b.setAttribute('aria-pressed',String(on));b.querySelector('.state').textContent=on?'ON':'OFF';b.onclick=()=>toggleFloor(Number(b.dataset.floor));});
window.addEventListener('hashchange',()=>{const mix=readMix(location.hash);if(mix)mix.forEach((on,f)=>{if(on!==enabled[f])toggleFloor(f);});});
let down;
canvas.addEventListener('pointerdown',e=>{down={x:e.clientX,y:e.clientY,yaw,elevation};canvas.setPointerCapture(e.pointerId);});
canvas.addEventListener('pointermove',e=>{if(!down)return;yaw=down.yaw+(e.clientX-down.x)*.006;elevation=Math.max(.08,Math.min(.65,down.elevation+(e.clientY-down.y)*.003));resumeFrames();paint(still?0:currentTime());});
canvas.addEventListener('pointerup',e=>{if(!down)return;if(Math.hypot(e.clientX-down.x,e.clientY-down.y)<6){const rect=canvas.getBoundingClientRect();const ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1),camera);const hit=ray.intersectObjects(hitTargets)[0];if(hit)toggleFloor(hit.object.userData.floor);}down=null;});
canvas.addEventListener('pointercancel',()=>down=null);
canvas.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(e.key))return;e.preventDefault();if(e.key==='Home'){yaw=.38;elevation=.25;}else if(e.key==='ArrowLeft')yaw-=.12;else if(e.key==='ArrowRight')yaw+=.12;else elevation=Math.max(.08,Math.min(.65,elevation+(e.key==='ArrowUp'?.05:-.05)));resumeFrames();paint(still?0:currentTime());});
resize();frame();
