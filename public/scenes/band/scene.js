import '../../office-traits.js';
import '../../office-noun.js';
import {players,activity,wrap} from './score.js';
export {seconds,sound} from './score.js';
export const size=Object.freeze({w:1280,h:720});
const C={navy:'#13204d',deep:'#0b1533',cream:'#ffeecb',sun:'#ffb81f',coral:'#ff5f3f',mint:'#79d3bd',blue:'#33488f',pink:'#ff9fb0',violet:'#b79bff'};
let background, nouns, ready;
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
function box(c,x,y,w,h,color,r=8){c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();}
function line(c,points,color,width=4){c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();}
function circle(c,x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();}
export async function load(){
  if(ready)return ready;
  ready=(async()=>{
    const font=new FontFace('Band Jost','url(/lights/jost-latin-500-normal.woff2)');await font.load();document.fonts.add(font);
    nouns=players.map((_,i)=>{const tile=canvas(128,128),c=tile.getContext('2d');globalThis.OfficeNoun.forDay(31+i).grid.forEach((row,y)=>row.forEach((color,x)=>{if(color){c.fillStyle=color;c.fillRect(x*4,y*4,4,4);}}));return tile;});
    background=canvas(1280,720);const c=background.getContext('2d');
    box(c,0,0,1280,720,C.cream,0);box(c,44,136,1192,478,C.deep,24);
    c.font='48px "Band Jost"';c.fillStyle=C.navy;c.fillText('the office plays.',72,104);
    c.font='34px "Band Jost"';c.fillText('@officenoun',1000,666);
    for(let i=0;i<8;i++){const x=72+(i%4)*286,y=160+Math.floor(i/4)*222;box(c,x,y,278,210,C.navy,16);box(c,x+14,y+176,250,8,C.blue,3);}
    // Five quiet score marks; the active one breathes instead of flashing.
    for(let i=0;i<5;i++)box(c,72+i*62,644,46,8,C.blue,4);
  })();return ready;
}
function instrument(c,name,a,t){
 const s=a.strength,p=a.progress;
 switch(name){
 case 'stapler':
  box(c,3,88,109,14,C.cream,4);box(c,10,76,95,10,C.blue,3);
  c.save();c.translate(12,76);c.rotate(-.25+.22*s);box(c,0,-16,99,19,C.coral,5);c.restore();
  box(c,91,85,15,4,C.sun,0);break;
 case 'typewriter':
  box(c,2,52,114,53,C.mint);box(c,17,21,79,36,C.cream,2);
  for(let i=0;i<4;i++)line(c,[[27,30+i*6],[75,30+i*6]],C.blue,2);
  box(c,-3+18*activity('typewriter',t,1).strength,48,119,8,C.blue,2);
  for(let j=0;j<3;j++)for(let i=0;i<8;i++)box(c,12+i*12,64+j*11+(i===Math.floor(t/.6)%8?s*3:0),7,5,C.deep,1);
  break;
 case 'kettle':
  c.strokeStyle=C.mint;c.lineWidth=9;c.beginPath();c.arc(86,70,24,-1.7,1.7);c.stroke();
  line(c,[[21,73],[3,49],[1,38]],C.cream,12);box(c,17,43,69,64,C.cream,23);box(c,30,36,42,8,C.mint,3);circle(c,51,32,5,C.sun);
  for(let i=0;i<3;i++){c.globalAlpha=s*.6;line(c,[[8+i*12,26-p*24],[4+i*12,15-p*24],[10+i*12,6-p*24]],C.cream,3);}c.globalAlpha=1;break;
 case 'phones':
  for(let v=0;v<4;v++){
   const q=activity('phones',t,v).strength,x=(v%2)*62,y=28+Math.floor(v/2)*49;
   box(c,x,y+12,52,32,[C.coral,C.sun,C.mint,C.pink][v],7);
   c.save();c.translate(x+26,y+9);c.rotate(Math.sin(t*52)*q*.09);box(c,-28,-5-q*4,56,12,C.cream,5);c.restore();
   circle(c,x+26,y+27,9,C.deep);circle(c,x+26,y+27,4,C.cream);
  }break;
 case 'drawer':
  box(c,9,14,97,96,C.blue,5);box(c,16,21,83,32,C.cream,3);box(c,16,60+12*s,83,38,C.mint,3);
  box(c,44,31,27,6,C.navy,2);box(c,44,72+12*s,27,6,C.navy,2);
  if(s>.01)box(c,23,57,68,12*s,C.deep,0);break;
 case 'copier':
  box(c,1,39,116,69,C.cream,6);box(c,8,24,101,21,C.blue,3);box(c,15,28,86,10,C.deep,1);
  c.globalAlpha=s;box(c,16+78*p,28,7,10,C.mint,2);c.globalAlpha=1;
  box(c,16,68,85,9,C.deep,2);box(c,23,72,68,12+18*s,C.cream,1);circle(c,100,53,4,C.mint);break;
 case 'band':
  box(c,7,47,12,64,C.coral,4);box(c,101,47,12,64,C.coral,4);
  line(c,[[13,51],[58,51+Math.sin(t*130)*12*s],[107,51]],C.sun,5);
  line(c,[[13,57],[58,57-Math.sin(t*130)*7*s],[107,57]],C.sun,3);break;
 case 'water':
  box(c,21,11,69,59,C.blue,17);box(c,27,15,57,49,C.mint,14);box(c,14,66,83,44,C.cream,5);
  for(let i=0;i<3;i++){c.globalAlpha=s;circle(c,42+i*12,55-p*35+i*3,3+i,C.cream);}c.globalAlpha=1;
  box(c,50,72,14,9,C.blue,2);box(c,47,88,20,18,C.sun,2);break;
 }
}
export function draw(ctx,t){
 t=wrap(t);if(!background)throw new Error('await load() before draw()');
 ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.drawImage(background,0,0);
 const movement=Math.floor(t/19.2), phase=t%19.2;
 // Ease the movement indicator to the common empty seam.
 const fade=Math.min(1,phase/.5,(19.2-phase)/.5);ctx.globalAlpha=fade;box(ctx,72+movement*62,644,46,8,C.coral,4);ctx.globalAlpha=1;
 players.forEach((name,i)=>{
  const x=72+(i%4)*286,y=160+Math.floor(i/4)*222,a=activity(name,t),s=a.strength;
  ctx.save();ctx.translate(x,y);
  // Whole 32×32 trait grids stay clear of both furniture and hands.
  ctx.imageSmoothingEnabled=false;ctx.drawImage(nouns[i],0,29-3*s,128,128);
  line(ctx,[[94,137],[123,139-10*s],[151,143-8*s]],C.cream,6);circle(ctx,151,143-8*s,5,C.cream);
  ctx.save();ctx.translate(148,51);instrument(ctx,name,a,t);ctx.restore();
  ctx.globalAlpha=s*.8;box(ctx,14,176,250,4,C.sun,2);ctx.globalAlpha=1;
  ctx.restore();
 });
 ctx.restore();
}
