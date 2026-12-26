import {seconds,state,runningSource,cells} from './model.js';
const canvas=document.querySelector('canvas'),c=canvas.getContext('2d');
const noun=cells(OfficeNoun.forDay(29).grid);
// Original self-portrait in executable text. CC0.
function render(t) {
  const {phase,bloom}=state(t);
  const source=runningSource(render);
  c.fillStyle='#0b1533';
  c.fillRect(0,0,1080,1080);
  c.fillStyle='#ffeecb';
  c.font='22px Jost';
  c.fillText('29 / SOURCE',60,66);
  c.fillStyle='#79d3bd';
  c.fillText('THE DRAWING IS ITS OWN INSTRUCTIONS',60,1018);
  // Every visible character belongs to this very function, in source order.
  // Whitespace remains whitespace. The source repeats through the whole body.
  const mask=new Map(noun.map(cell=>[cell.y*32+cell.x,cell]));
  const pitch=24+2*bloom;
  c.textBaseline='top';
  for(let layer=0;layer<2;layer++) {
    let cursor=0;
    c.globalAlpha=layer?bloom:1-bloom;
    c.font=layer?'11px Jost':'6px Jost';
    const columns=layer?3:6, rows=layer?2:3;
    for(let row=0;row<32*rows;row++) {
      for(let col=0;col<32*columns;col++) {
        const cell=mask.get(Math.floor(row/rows)*32+Math.floor(col/columns));
        if(!cell)continue;
        const rgb=cell.color.replace('#','').match(/../g).map(v=>parseInt(v,16));
        const value=Math.max(...rgb);
        const ink=value<70?'#79d3bd':value<160?'#b79bff':cell.color;
        c.fillStyle=Math.abs(cell.y/32-phase)<.065?'#ffeecb':ink;
        const glyph=source[cursor++%source.length];
        const x=540+(col/columns-16)*pitch;
        const y=514+(row/rows-16)*pitch;
        c.fillText(glyph,x,y,pitch/columns-.4);
      }
    }
  }
  c.globalAlpha=1;
  c.textBaseline='alphabetic';
  c.strokeStyle='#33488f';
  c.lineWidth=2;
  // Brackets describe the complete figure without cutting into it.
  for(const x of [128,952]) {
    const direction=x<540?1:-1;
    c.beginPath();c.moveTo(x+direction*22,140);c.lineTo(x,140);
    c.lineTo(x,918);c.lineTo(x+direction*22,918);c.stroke();
  }
  c.fillStyle='#b79bff';c.font='18px Jost';
  c.fillText(`${source.length} characters / one whole noun`,60,960);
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
