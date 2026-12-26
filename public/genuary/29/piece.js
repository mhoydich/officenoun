import {seconds,state,runningSource,grid} from './model.js';
const canvas=document.querySelector('canvas'),c=canvas.getContext('2d');
// CC0. These executable row calls are the source shown beside the portrait.
function render(t){
  const s=state(t),source=runningSource(render);
  c.fillStyle='#13204d';c.fillRect(0,0,1080,1080);
  const instructions=source.split('\n').filter(line=>/^  row\(\d+\);$/.test(line));
  const glyphs=source.replace(/\s/g,'');
  function row(y){
    const active=y===s.row;
    c.font='500 26px Jost';c.textBaseline='middle';c.textAlign='left';
    c.fillStyle=active?'#ffb81f':'#79d3bd';
    c.fillText(instructions[y].trim(),880,72+y*34);
    if(active){c.fillStyle='#ffb81f';c.fillRect(860,57+y*34,7,30);}
    grid[y].forEach((color,x)=>{
      if(!color)return;
      const px=28+x*34,py=55+y*34;
      c.fillStyle=color;c.fillRect(px,py,34,34);
      c.fillStyle=color==='#13204d'?'#b79bff':'#13204d';
      c.font='500 30px Jost';c.textAlign='center';
      c.fillText(glyphs[(y*24+x)%glyphs.length],px+17,py+17);
      if(active){c.strokeStyle='#ffeecb';c.lineWidth=3;c.strokeRect(px+2,py+2,30,30);}
    });
  }
  row(0);
  row(1);
  row(2);
  row(3);
  row(4);
  row(5);
  row(6);
  row(7);
  row(8);
  row(9);
  row(10);
  row(11);
  row(12);
  row(13);
  row(14);
  row(15);
  row(16);
  row(17);
  row(18);
  row(19);
  row(20);
  row(21);
  row(22);
  row(23);
  row(24);
  row(25);
  row(26);
  row(27);
  c.textAlign='left';c.textBaseline='alphabetic';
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
