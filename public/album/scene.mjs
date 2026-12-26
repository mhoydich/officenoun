import * as THREE from '../hum/vendor/three-used.module.min.js';
import {drawArt} from './art.mjs';
export function createScene(host,onSelect,onFailure) {
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));host.append(renderer.domElement);
  const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-6,6,4,-4,.1,100);camera.position.set(9,12,14);camera.lookAt(0,0,0);
  scene.add(new THREE.HemisphereLight(0xffffff,0x13204d,2.4));const light=new THREE.DirectionalLight(0xffffff,2);light.position.set(-5,12,8);scene.add(light);
  const box=new THREE.BoxGeometry(1,1,1),cylinder=new THREE.CylinderGeometry(1,1,1,64),materials=new Map();
  function material(color){if(!materials.has(color))materials.set(color,new THREE.MeshLambertMaterial({color}));return materials.get(color);}
  function mesh(geometry,color,size,pos,parent=scene){const m=new THREE.Mesh(geometry,material(color));m.scale.set(...size);m.position.set(...pos);parent.add(m);return m;}
  mesh(box,'#ffeecb',[6,.6,4.6],[-1,-.2,.5]);mesh(box,'#13204d',[5.7,.08,4.3],[-1,.14,.5]);
  const disc=mesh(cylinder,'#0b1533',[1.85,.12,1.85],[-1.6,.25,.6]);
  const label=mesh(cylinder,'#ffb81f',[.65,.02,.65],[-1.6,.33,.6]);mesh(cylinder,'#ffeecb',[.06,.12,.06],[-1.6,.4,.6]);
  for(let i=0;i<3;i++){const ring=new THREE.Mesh(new THREE.TorusGeometry(1.15+i*.22,.006,3,64),material('#33488f'));ring.rotation.x=Math.PI/2;ring.position.set(-1.6,.32,.6);scene.add(ring);}
  const marker=mesh(box,'#ffeecb',[.32,.025,.06],[.35,.025,0],disc);marker.scale.set(.18,.15,.04);
  const arm=new THREE.Group();arm.position.set(1.1,.4,-1.1);scene.add(arm);mesh(cylinder,'#ff5f3f',[.23,.2,.23],[0,0,0],arm);mesh(box,'#ffeecb',[.12,.12,2.4],[0,.12,1.1],arm);mesh(box,'#ff5f3f',[.3,.17,.5],[0,.1,2.25],arm);
  // A little wooden crate, with shared sleeve geometry and no fetched images.
  mesh(box,'#33488f',[2.8,.3,3.2],[3.85,-.15,-.4]);mesh(box,'#33488f',[.15,1.2,3.2],[2.5,.3,-.4]);mesh(box,'#33488f',[.15,1.2,3.2],[5.2,.3,-.4]);mesh(box,'#33488f',[2.8,.8,.15],[3.85,.1,1.15]);
  const sleeveGeometry=new THREE.PlaneGeometry(2.5,2.5),sleeves=[],textures=[],canvases=[];
  for(let i=0;i<8;i++) {
    const canvas=document.createElement('canvas');canvas.width=canvas.height=512;drawArt(canvas.getContext('2d'),i);canvases.push(canvas);
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;textures.push(texture);
    const sleeve=new THREE.Mesh(sleeveGeometry,new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide}));sleeve.userData.index=i;scene.add(sleeve);sleeves.push(sleeve);
  }
  const recordArt=new THREE.Mesh(new THREE.CircleGeometry(.64,48),new THREE.MeshBasicMaterial({map:textures[0]}));recordArt.rotation.x=-Math.PI/2;recordArt.position.set(-1.6,.35,.6);scene.add(recordArt);
  const ray=new THREE.Raycaster(),pointer=new THREE.Vector2();let down=null,selected=0,lastArt=-1,oldSelected=-1;
  host.addEventListener('pointerdown',e=>{down={x:e.clientX,y:e.clientY};});
  host.addEventListener('pointerup',e=>{if(!down)return;const dx=e.clientX-down.x,dy=e.clientY-down.y;down=null;if(Math.abs(dy)>40)return;if(Math.abs(dx)>35){onSelect((selected+(dx<0?1:7))%8);return;}const r=host.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(pointer,camera);const hit=ray.intersectObjects(sleeves)[0];if(hit)onSelect(hit.object.userData.index);});
  renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();onFailure();});
  function resize(){const w=host.clientWidth,h=host.clientHeight;renderer.setSize(w,h,false);const aspect=w/h;camera.left=-5.9;camera.right=6.3;camera.top=6.1/aspect;camera.bottom=-6.1/aspect;camera.updateProjectionMatrix();}
  const observer=new ResizeObserver(resize);observer.observe(host);resize();
  return {draw(index,t,playing,still=false){selected=index;const clock=still?0:t;
    sleeves.forEach((s,i)=>{const order=(i-index+8)%8;s.position.set(i===index?3.55:3.85,i===index?1.9:1.15,-.9+order*.19);s.rotation.set(i===index?-.12:-.22,0,i===index?-.08:0);});
    if(oldSelected!==index){textures.forEach((texture,i)=>{drawArt(canvases[i].getContext('2d'),i,0);texture.needsUpdate=true;});oldSelected=index;lastArt=-1;label.material=material(TRACK_COLOR[index]);recordArt.material.map=textures[index];recordArt.material.needsUpdate=true;}
    // Art updates at 24 fps; geometry and the audio clock remain at display rate.
    const frame=Math.floor(clock*24);if(frame!==lastArt){drawArt(canvases[index].getContext('2d'),index,clock);textures[index].needsUpdate=true;lastArt=frame;}
    recordArt.rotation.z=clock*Math.PI*2*33.333/60;disc.rotation.y=-clock*Math.PI*2*33.333/60;arm.rotation.y=playing&&!still?-.6-Math.min(t/100,1)*.16:.2;renderer.render(scene,camera);
  }};
}
const TRACK_COLOR=['#ffb81f','#79d3bd','#33488f','#b79bff','#ff5f3f','#ffeecb','#79d3bd','#b79bff'];
