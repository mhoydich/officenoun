import {seconds,state,route} from './model.js';
const canvas=document.querySelector('canvas'),c=canvas.getContext('2d');
const courier=OfficeNoun.forDay(16).grid;
function ellipse(x,y,rx,ry,color){c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();}
function render(t){
  const s=state(t);
  c.fillStyle='#ffeecb';c.fillRect(0,0,1080,1080);
  c.fillStyle='#13204d';c.font='22px Jost';c.fillText('26 / CORRIDOR',60,66);
  c.fillText('SEVEN TRIPS / ONE TRIP',60,1018);
  // The corridor opens into a sunlit courtyard in the middle of the loop.
  ellipse(540,565,470,345,'#ff5f3f');ellipse(540,550,470,345,'#13204d');
  ellipse(540,550,255,125,'#79d3bd');
  ellipse(540,550,230*s.fold,108*s.fold,'#ffb81f');
  c.strokeStyle='#33488f';c.lineWidth=2;
  for(let i=0;i<64;i++){
    const a=route(i/64,-83),b=route(i/64,88);
    c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();
  }
  c.setLineDash([4,16]);c.strokeStyle='#ffeecb';c.lineWidth=2;c.beginPath();c.ellipse(540,550,360,230,0,0,Math.PI*2);c.stroke();c.setLineDash([]);
  // A shared arrival marker, with separate clearance for both whole travelers.
  c.fillStyle='#ffb81f';c.fillRect(86,544,190,12);
  const snail=route(s.snail,67),person=route(s.courier,-25);
  // Snail stays on the outside edge. Its shell never overlaps the whole Noun.
  c.save();c.translate(snail.x,snail.y);c.rotate(Math.atan2(297*Math.cos(snail.angle),-427*Math.sin(snail.angle)));
  c.fillStyle='#79d3bd';c.beginPath();c.roundRect(-28,-9,61,18,9);c.fill();
  ellipse(-4,-16,24,23,'#ff9fb0');c.strokeStyle='#13204d';c.lineWidth=3;c.beginPath();
  for(let i=0;i<80;i++){const a=i*.12,r=i*.19;const x=-4+Math.cos(a)*r,y=-16+Math.sin(a)*r;i?c.lineTo(x,y):c.moveTo(x,y);}c.stroke();
  c.strokeStyle='#79d3bd';for(const y of [-7,6]){c.beginPath();c.moveTo(23,y);c.lineTo(36,y-12);c.stroke();ellipse(36,y-12,3,3,'#ffeecb');}c.restore();
  courier.forEach((row,y)=>row.forEach((color,x)=>{if(color){c.fillStyle=color;c.fillRect(person.x-48+x*3,person.y-60+y*3,3,3);}}));
  c.fillStyle='#13204d';c.textAlign='center';c.font='500 58px Jost';c.fillText(s.phase<.07||s.phase>.94?'together':'take your time',540,552);
  c.font='19px Jost';c.fillText('seven trips · one quiet lap',540,592);c.textAlign='left';
  c.fillStyle='#13204d';c.font='20px Jost';c.fillText('the long way is still a way home',60,950);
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
