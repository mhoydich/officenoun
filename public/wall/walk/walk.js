import {layout,move,walkable,tourAt} from './layout.mjs';
import {link} from '../chain.mjs';
const $=id=>document.getElementById(id);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let still=reduced.matches, tour=false, tourTime=0, filming=false, yaw=0, pitch=0;
let position={x:0,z:6}, target=null, plan, renderer, camera, scene;
const keys=new Set(), groups=[], frames=[], floors=[];
const palette={navy:0x13204d,deep:0x0b1533,cream:0xffeecb,sun:0xffb81f,coral:0xff5f3f,mint:0x79d3bd,blue:0x33488f,violet:0xb79bff};
let audioContext,master,muted=true,stepClock=0,coughClock=0;
// Nonmusical room tone and short filtered-noise foley. Nothing starts before a tap.
function noise(duration,volume,frequency,when=0) {
  if(!audioContext||muted)return;
  const start=audioContext.currentTime+when,buffer=audioContext.createBuffer(1,audioContext.sampleRate*duration,audioContext.sampleRate);
  const data=buffer.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
  const source=audioContext.createBufferSource(),filter=audioContext.createBiquadFilter(),gain=audioContext.createGain();
  source.buffer=buffer;filter.type='lowpass';filter.frequency.value=frequency;
  gain.gain.setValueAtTime(volume,start);gain.gain.exponentialRampToValueAtTime(.0001,start+duration);
  source.connect(filter).connect(gain).connect(master);source.start(start);source.stop(start+duration);
  source.onended=()=>{source.disconnect();filter.disconnect();gain.disconnect();};
}
async function sound() {
  try {
    if(!audioContext){audioContext=new AudioContext();master=audioContext.createGain();master.gain.value=0;master.connect(audioContext.destination);
      const hum=audioContext.createOscillator(),gain=audioContext.createGain();hum.frequency.value=60;gain.gain.value=.018;hum.connect(gain).connect(master);hum.start();}
    await audioContext.resume();muted=!muted;master.gain.setTargetAtTime(muted?0:.4,audioContext.currentTime,.05);
    $('sound').textContent=muted?'sound off':'mute sound';$('sound').setAttribute('aria-pressed',String(!muted));
  } catch {$('status').textContent='sound could not start. the room is still open.';}
}
function stop(){tour=false;target=null;$('tour').textContent=still?'next picture':'take me round';}
function setStill(value){still=value;stop();keys.clear();$('still').setAttribute('aria-pressed',String(still));$('tour').textContent=still?'next picture':'take me round';}
function fallback(message){$('stage').hidden=true;$('status').textContent=message;for(const id of ['tour','still','sound'])$(id).disabled=true;}
try {
  const response=await fetch('../pieces.json',{cache:'no-cache'});if(!response.ok)throw Error('list');
  const {pieces}=await response.json();plan=layout(pieces);
  for(const work of plan.works){const li=document.createElement('li'),a=document.createElement('a'),by=document.createElement('span');a.href=link(work.piece.c,work.piece.t);a.target='_blank';a.rel='noopener noreferrer';a.textContent=work.piece.name||'untitled';by.textContent=`${work.piece.by||'maker not listed'} · room ${work.room+1}`;li.append(a,by);$('list').append(li);}
  $('status').textContent=`${pieces.length} pictures. ${plan.rooms.length} rooms. no hurry.`;
  const THREE=await import('/hum/vendor/three-used.module.min.js');
  const canvas=$('scene');renderer=new THREE.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;
  scene=new THREE.Scene();scene.background=new THREE.Color(palette.cream);scene.fog=new THREE.Fog(palette.cream,18,45);
  camera=new THREE.PerspectiveCamera(65,1,.08,55);camera.rotation.order='YXZ';
  scene.add(new THREE.HemisphereLight(0xffffff,palette.blue,2.1));const light=new THREE.DirectionalLight(0xffffff,1.4);light.position.set(3,9,4);scene.add(light);
  const cube=new THREE.BoxGeometry(1,1,1),plane=new THREE.PlaneGeometry(1,1),materials=new Map();
  function box(parent,x,y,z,w,h,d,color){if(!materials.has(color))materials.set(color,new THREE.MeshLambertMaterial({color}));const mesh=new THREE.Mesh(cube,materials.get(color));mesh.position.set(x,y,z);mesh.scale.set(w,h,d);parent.add(mesh);return mesh;}
  for(const room of plan.rooms){const group=new THREE.Group();scene.add(group);groups.push({group,z:room.z});
    const floor=box(group,0,-.1,room.z,12,.2,14,palette.cream);floors.push(floor);
    for(const side of [-1,1]){box(group,side*6,2,room.z,.2,4,14,palette.cream);for(const end of [-1,1])box(group,side*4,2,room.z+end*7,4,4,.2,[palette.mint,palette.coral,palette.violet][room.i%3]);}
    if(room.i===0)box(group,0,2,7,4,4,.2,palette.navy);
    if(room.i===plan.rooms.length-1)box(group,0,2,room.z-7,4,4,.2,palette.navy);
    box(group,0,.008,room.z,.06,.01,12,palette.sun);
    // Furniture stays away from the central walking aisle.
    box(group,3,.55,room.z,1.8,.15,.7,palette.blue);
    for(const x of [2.3,3.7])box(group,x,.25,room.z,.12,.5,.55,palette.navy);
    if(room.i<3)for(let n=0;n<(room.i===0?2:1);n++){const art=document.createElement('canvas');art.width=art.height=36;const ctx=art.getContext('2d');
      OfficeNoun.forDay([[19,16],[18],[20]][room.i][n]).grid.forEach((row,y)=>row.forEach((color,x)=>{if(color){ctx.fillStyle=color;ctx.fillRect(x+2,y+2,1,1);}}));
      const map=new THREE.CanvasTexture(art);map.colorSpace=THREE.SRGBColorSpace;map.magFilter=THREE.NearestFilter;map.minFilter=THREE.NearestFilter;
      // Preserve every pixel, including the transparent margin, in each paper figure.
      const person=new THREE.Sprite(new THREE.SpriteMaterial({map,alphaTest:.5}));person.scale.set(1.6,1.6,1);person.position.set(n?-3:3,room.i===1?1.25:.85,room.z+(n?2:room.i===0?-1.6:0));if(room.i===2){person.material.rotation=Math.PI/2;person.position.y=.85;}group.add(person);
    }
  }
  for(const c of plan.corridors){const group=new THREE.Group();scene.add(group);groups.push({group,z:c.z});floors.push(box(group,0,-.1,c.z,4,.2,4,palette.mint));for(const s of [-1,1])box(group,s*2,2,c.z,.2,4,4,palette.blue);}
  const paper=new THREE.MeshBasicMaterial({color:0xffffff});
  for(const work of plan.works){const group=new THREE.Group();group.position.set(work.x,2.1,work.z);group.rotation.y=-work.side*Math.PI/2;groups[work.room].group.add(group);
    box(group,0,0,-.06,work.width+.16,work.height+.16,.08,palette.navy);
    // White paper behind every picture, so the see-through ones don't turn black.
    const backing=new THREE.Mesh(plane,paper);backing.scale.set(work.width,work.height,1);group.add(backing);
    const material=new THREE.MeshBasicMaterial({color:palette.cream,transparent:true});const picture=new THREE.Mesh(plane,material);picture.scale.set(work.width,work.height,1);picture.position.z=.02;group.add(picture);picture.userData.work=work;
    frames.push({work,group,picture,material,loading:false,map:null,label:null});
  }
  const loader=new THREE.TextureLoader();
  function nearby(){for(const entry of groups)entry.group.visible=Math.abs(entry.z-position.z)<36;
    for(const f of frames){const near=Math.abs(f.work.z-position.z)<22;
      if(near&&!f.map&&!f.loading&&!f.failed){f.loading=true;loader.load('../art/'+encodeURIComponent(f.work.piece.pic),map=>{map.colorSpace=THREE.SRGBColorSpace;f.map=map;f.material.map=map;f.material.color.set(0xffffff);f.material.needsUpdate=true;f.loading=false;paint();},undefined,()=>{f.loading=false;f.failed=true;});}
      if(!near&&f.map){f.map.dispose();f.map=null;f.material.map=null;f.material.needsUpdate=true;}
      if(near&&!f.label){const c=document.createElement('canvas');c.width=768;c.height=192;const ctx=c.getContext('2d');ctx.fillStyle='#ffeecb';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#13204d';ctx.font='500 25px Jost, sans-serif';
        const name=f.work.piece.name||'untitled';let line='',y=34;for(const char of name){if(ctx.measureText(line+char).width>720){ctx.fillText(line,20,y);y+=30;line='';}line+=char;}ctx.fillText(line,20,y);ctx.font='500 20px Jost, sans-serif';ctx.fillText(f.work.piece.by||'maker not listed',20,174,720);
        const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;f.label=new THREE.Mesh(plane,new THREE.MeshBasicMaterial({map}));f.label.scale.set(2.7,.675,1);f.label.position.set(0,-1.73,.02);f.label.userData.work=f.work;f.group.add(f.label);
      }else if(!near&&f.label){f.label.material.map.dispose();f.label.material.dispose();f.group.remove(f.label);f.label=null;}
    }
  }
  function paint(){camera.position.set(position.x,1.65,position.z);camera.rotation.set(pitch,yaw,0);renderer.render(scene,camera);}
  function resize(){renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);camera.aspect=canvas.clientWidth/canvas.clientHeight;camera.updateProjectionMatrix();paint();}
  new ResizeObserver(resize).observe(canvas);
  const ray=new THREE.Raycaster();let pointer;
  canvas.addEventListener('pointerdown',e=>{stop();filming=false;canvas.focus();pointer={id:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,drag:false};canvas.setPointerCapture(e.pointerId);});
  canvas.addEventListener('pointermove',e=>{if(!pointer||e.pointerId!==pointer.id)return;pointer.drag ||=Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y)>6;if(pointer.drag){yaw-=(e.clientX-pointer.lastX)*.005;pitch=Math.max(-.7,Math.min(.7,pitch-(e.clientY-pointer.lastY)*.003));paint();}pointer.lastX=e.clientX;pointer.lastY=e.clientY;});
  canvas.addEventListener('pointerup',e=>{if(!pointer)return;const drag=pointer.drag;pointer=null;if(drag)return;const rect=canvas.getBoundingClientRect();ray.setFromCamera(new THREE.Vector2((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1),camera);
    // Raycast the visible walls too, so a tap cannot open a picture through a wall.
    const hit=ray.intersectObjects(scene.children,true).find(h=>h.object.visible&&h.object.parent?.visible&&h.object.parent?.parent?.visible!==false&&h.distance<22);
    if(hit?.object.userData.work){const p=hit.object.userData.work.piece;window.open(link(p.c,p.t),'_blank','noopener,noreferrer');}
    else if(hit&&floors.includes(hit.object)&&walkable(plan,hit.point.x,hit.point.z)){target={x:hit.point.x,z:hit.point.z};if(still){position=move(plan,position,target);target=null;nearby();paint();}}
  });canvas.addEventListener('pointercancel',()=>pointer=null);
  canvas.addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(['arrowup','arrowdown','arrowleft','arrowright','w','a','s','d','escape'].includes(k)){e.preventDefault();stop();filming=false;keys.add(k);if(still){if(['a','arrowleft'].includes(k))yaw+=.25;if(['d','arrowright'].includes(k))yaw-=.25;const direction=['w','arrowup'].includes(k)?1:['s','arrowdown'].includes(k)?-1:0;position=move(plan,position,{x:position.x-Math.sin(yaw)*direction*.7,z:position.z-Math.cos(yaw)*direction*.7});nearby();paint();}}});
  window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>{keys.clear();stop();});
  for(const button of document.querySelectorAll('[data-key]')){button.addEventListener('pointerdown',e=>{e.preventDefault();button.setPointerCapture(e.pointerId);canvas.dispatchEvent(new KeyboardEvent('keydown',{key:button.dataset.key}));});for(const event of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(event,()=>keys.delete(button.dataset.key.toLowerCase()));button.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();canvas.dispatchEvent(new KeyboardEvent('keydown',{key:button.dataset.key}));}});button.addEventListener('keyup',()=>keys.clear());}
  let stillIndex=0;
  $('tour').onclick=()=>{filming=false;if(still){Object.assign(position,tourAt(plan,stillIndex*9));yaw=position.yaw;pitch=0;stillIndex=(stillIndex+1)%Math.max(1,plan.works.length);nearby();paint();return;}tour=!tour;target=null;keys.clear();tourTime=0;pitch=0;$('tour').textContent=tour?'pause here':'take me round';};
  $('still').onclick=()=>setStill(!still);$('sound').onclick=sound;reduced.addEventListener('change',e=>setStill(e.matches));
  document.addEventListener('visibilitychange',()=>{keys.clear();if(document.hidden){stop();audioContext?.suspend();}else if(!muted)audioContext?.resume();});
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback('the 3d room has closed. every picture is in the list below.');});
  for(const id of ['tour','sound','still'])$(id).disabled=false;setStill(still);
  await document.fonts.ready;nearby();resize();
  window.draw=t=>{filming=true;stop();const pose=tourAt(plan,t);position={x:pose.x,z:pose.z};yaw=pose.yaw;pitch=0;nearby();paint();return window.walkState();};
  window.walkState=()=>({position:{...position},yaw,pitch,still,tour,rooms:plan.rooms.length,pictures:plan.works.length,loaded:frames.filter(f=>f.map).length,muted});
  let previous=performance.now(),check=0;
  function tick(now){requestAnimationFrame(tick);const dt=Math.min(.05,(now-previous)/1000);previous=now;if(document.hidden||filming)return;const before={...position};
    if(tour&&!still){tourTime+=dt;const pose=tourAt(plan,tourTime);position={x:pose.x,z:pose.z};yaw=pose.yaw;if(tourTime>=plan.works.length*9)stop();}
    else if(!still){const turn=Number(keys.has('arrowleft')||keys.has('a'))-Number(keys.has('arrowright')||keys.has('d'));yaw+=turn*dt*1.2;
      const forward=Number(keys.has('arrowup')||keys.has('w'))-Number(keys.has('arrowdown')||keys.has('s'));
      if(forward)position=move(plan,position,{x:position.x-Math.sin(yaw)*forward*dt*2,z:position.z-Math.cos(yaw)*forward*dt*2});
      if(target){const distance=Math.hypot(target.x-position.x,target.z-position.z);if(distance<.08)target=null;else{const step=Math.min(1,dt*2/distance);position=move(plan,position,{x:position.x+(target.x-position.x)*step,z:position.z+(target.z-position.z)*step});if(Math.hypot(position.x-before.x,position.z-before.z)<.001)target=null;}}
    }
    stepClock+=dt;coughClock+=dt;if(Math.hypot(position.x-before.x,position.z-before.z)>.001&&stepClock>.55){noise(.1,.12,250);stepClock=0;}
    if(coughClock>31){if(Math.abs(position.z)<10){noise(.13,.07,850);noise(.17,.05,650,.2);}coughClock=0;}
    check+=dt;if(check>.35){nearby();const room=Math.max(1,Math.min(plan.rooms.length,Math.round(-position.z/18)+1));$('room').textContent=`room ${String(room).padStart(2,'0')} / ${plan.rooms.length}`;check=0;}
    if(!still||keys.size)paint();
  }requestAnimationFrame(tick);
} catch(error){fallback(plan?'the 3d room is unavailable. every picture is in the list below.':'the picture list could not load. please reload, or visit the office wall.');}
