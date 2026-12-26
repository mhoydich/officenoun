import {seconds, pose, slices} from './model.js';
// CC0. Software projection keeps the geometry inspectable without a WebGL dependency.
const canvas=document.querySelector('canvas'), c=canvas.getContext('2d');
const noun=OfficeNoun.forDay(18).grid;
function render(t){
  c.fillStyle='#13204d';c.fillRect(0,0,1080,1080);
  c.strokeStyle='#33488f';c.lineWidth=1;
  for(let x=60;x<1080;x+=48){c.beginPath();c.moveTo(x,120);c.lineTo(x,920);c.stroke();}
  c.fillStyle='#ffeecb';c.font='500 22px Jost';c.fillText('21 / SLICES',60,66);
  c.fillStyle='#79d3bd';c.fillText('ONE MUG · TWENTY SLICES',60,1018);
  const faces=[];
  slices.forEach((slice,i)=>{
    const p=pose(t,i), center=(slice.lo+slice.hi)/2;
    function project(v){let [x,y,z]=v;y-=center*p.spread;
      const xx=x*Math.cos(p.turn)+z*Math.sin(p.turn),zz=z*Math.cos(p.turn)-x*Math.sin(p.turn);
      return [540+p.x+xx*p.scale,495+p.y+(-y*Math.cos(p.tilt)+zz*Math.sin(p.tilt))*p.scale,y*Math.sin(p.tilt)+zz*Math.cos(p.tilt)];}
    for(const face of slice.triangles){const v=face.v.map(project);
      const a=face.v[0],b=face.v[1],d=face.v[2],u=b.map((n,j)=>n-a[j]),w=d.map((n,j)=>n-a[j]);
      const nx=u[1]*w[2]-u[2]*w[1],ny=u[2]*w[0]-u[0]*w[2],nz=u[0]*w[1]-u[1]*w[0];
      const light=.7+.3*Math.abs((nx*.4+ny*.8+nz*.3)/(Math.hypot(nx,ny,nz)||1));
      faces.push({v,z:v.reduce((a,p)=>a+p[2],0)/3,color:face.kind==='cut'?'#ffb81f':face.kind==='inside'?'#79d3bd':face.kind==='rim'?'#ffeecb':i%4===0?'#ff9fb0':'#ff5f3f',light});
    }
    if(p.spread>.9){c.fillStyle='#b79bff';c.font='16px Jost';c.fillText(String(i+1).padStart(2,'0'),480+p.x,555+p.y);}
  });
  faces.sort((a,b)=>a.z-b.z);
  for(const f of faces){c.beginPath();f.v.forEach((v,i)=>i?c.lineTo(v[0],v[1]):c.moveTo(v[0],v[1]));c.closePath();const rgb=f.color.slice(1).match(/../g).map(v=>parseInt(v,16));
    const shade=rgb.map((v,i)=>Math.round(v*f.light+[11,21,51][i]*(1-f.light)));
    c.fillStyle=`rgb(${shade.join(',')})`;c.strokeStyle=c.fillStyle;c.lineWidth=.6;c.fill();c.stroke();}
  // The observer is always complete and outside the ceramic's footprint.
  noun.forEach((row,y)=>row.forEach((color,x)=>{if(color){c.fillStyle=color;c.fillRect(866+x*4,872+y*4,4,4);}}));
  c.fillStyle='#ffeecb';c.font='18px Jost';c.fillText(pose(t,0).spread>.95?'each edge remembers':'every part in its place',60,956);
}
// Export capture takes over the clock; each frame depends only on its argument.
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const button=document.querySelector('button');
let still=reduced.matches,manual=false,origin=performance.now(),held=0;
function draw(t){if(!Number.isFinite(t))throw new TypeError('Time must be finite');manual=true;render(t);}
window.piece={seconds,draw};
function sync(){button.setAttribute('aria-pressed',String(still));button.textContent=still?'play':'still';}
button.addEventListener('click',()=>{still=!still;manual=false;if(!still)origin=performance.now()-held*1000;sync();});
reduced.addEventListener('change',()=>{still=reduced.matches;held=0;origin=performance.now();manual=false;sync();render(0);});
function frame(now){if(!manual&&!still){held=(now-origin)/1000;render(held);}requestAnimationFrame(frame);}
sync();render(0);document.fonts.ready.then(()=>{if(!manual)render(held);});requestAnimationFrame(frame);

export {seconds,draw};
