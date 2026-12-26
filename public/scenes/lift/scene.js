import '../../office-traits.js';
import '../../office-noun.js';
import {seconds,floors,journeys,state,passenger,pulse,sound,ease} from './timeline.js';
export {seconds,sound};
export const size=Object.freeze({w:1280,h:720});
const C={navy:'#13204d',deep:'#0b1533',cream:'#ffeecb',sun:'#ffb81f',coral:'#ff5f3f',mint:'#79d3bd',blue:'#33488f',pink:'#ff9fb0',violet:'#b79bff'};
let rooms=[],nouns=new Map(),loading;
const rect=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
const dot=(c,x,y,r,color)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();};
function line(c,x,y,X,Y,color,width=4){c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();}
function label(c,text,x,y,color=C.cream){c.fillStyle=color;c.font='500 34px Jost, sans-serif';c.fillText(text,x,y);}
function plant(c,x,y,h=100){rect(c,x-15,y,30,25,C.coral);line(c,x,y,x,y-h,C.mint,5);for(let j=0;j<3;j++){const yy=y-20-j*25;c.fillStyle=C.mint;c.beginPath();c.ellipse(x+(j%2?12:-12),yy,19,8,j%2?-.5:.5,0,7);c.fill();}}
function ladder(c,x,y){line(c,x,y,x+15,y-145,C.sun,7);line(c,x+37,y,x+52,y-145,C.sun,7);for(let j=0;j<6;j++)line(c,x+j*2.5,y-j*24,x+37+j*2.5,y-j*24,C.sun,5);}
function prop(c,name,x,y){if(name==='ladder')ladder(c,x,y);if(name==='parcel'){rect(c,x,y-38,43,38,C.coral);rect(c,x+18,y-38,6,38,C.cream);}if(name==='can'){rect(c,x,y-35,35,35,C.mint);line(c,x+30,y-20,x+50,y-40,C.mint,8);}if(name==='paddle'){dot(c,x+16,y-35,19,C.sun);rect(c,x+12,y-20,8,25,C.cream);}}
function noun(c,day,x,y,scale=100){const n=nouns.get(day);if(n)c.drawImage(n,x,y-scale,scale,scale);}
function room(c,i){
  const bg=[C.blue,'#244e51','#584459','#30465c'][i%4];rect(c,0,0,620,310,bg);rect(c,0,272,620,38,C.navy);
  rect(c,26,22,5,218,C.cream);rect(c,65,42,490,5,C.cream);
  const boxes=(color,rows=2)=>{for(let j=0;j<rows*5;j++){rect(c,55+j%5*105,105+Math.floor(j/5)*70,80,52,color);rect(c,80+j%5*105,124+Math.floor(j/5)*70,25,4,C.cream);}};
  switch(i){
    case 0: boxes(C.coral);break;
    case 1: for(let j=0;j<5;j++)plant(c,85+j*105,245,95+j%2*40);break;
    case 2: for(let j=0;j<5;j++)line(c,100+j*95,247,120+j*95,105,C.violet,10);break;
    case 3: rect(c,45,248,540,12,C.mint);break;
    case 4: for(let j=0;j<4;j++)plant(c,100+j*120,244,45);break;
    case 5: rect(c,65,206,480,12,C.coral);for(let j=0;j<3;j++){line(c,120+j*170,190,120+j*170,135,C.cream);rect(c,95+j*170,125,50,8,C.cream);}break;
    case 6: for(let j=0;j<7;j++){const x=65+j*76,y=130+j%3*38;line(c,x,y,x+18,y+10,C.cream);line(c,x+18,y+10,x+36,y-3,C.cream);}break;
    case 7: rect(c,65,226,490,16,C.coral);for(let j=0;j<4;j++){line(c,110+j*120,100,110+j*120,170,C.cream);dot(c,110+j*120,177,22,C.violet);}break;
    case 8: boxes(C.mint,1);break;
    case 9: for(let j=0;j<4;j++){dot(c,120+j*125,185,45,C.violet);dot(c,120+j*125,185,22,bg);}break;
    case 10: rect(c,45,205,535,55,C.mint);line(c,310,165,310,260,C.cream);for(let j=0;j<7;j++)line(c,290+j*6,167,290+j*6,228,C.cream,2);break;
    case 11: rect(c,65,194,490,16,C.cream);for(let j=0;j<3;j++){rect(c,100+j*155,159,42,33,C.coral);line(c,100+j*155,220,140+j*155,220,C.cream);}break;
    case 12: for(let j=0;j<4;j++){rect(c,65+j*135,131,100,100,C.blue);for(let k=0;k<3;k++)dot(c,87+j*135+k*22,175-k%2*12,20,C.cream);}break;
    case 13: for(let j=0;j<5;j++){rect(c,70+j*110,197,55,48,C.blue);plant(c,97+j*110,215,70);}break;
    case 14: for(let j=0;j<6;j++){rect(c,65+j*85,144,45,95,[C.pink,C.mint,C.sun][j%3]);for(let k=0;k<5;k++)line(c,65+j*85,155+k*16,110+j*85,155+k*16,bg,2);}break;
    case 15: rect(c,0,180,620,92,C.blue);break;
    case 16: for(let j=0;j<18;j++)rect(c,60+j*28,115,18,100,[C.coral,C.sun,C.mint][j%3]);rect(c,45,220,540,10,C.cream);break;
    case 17: boxes(C.blue);rect(c,265,170,80,67,C.cream);rect(c,272,178,66,25,C.deep);break;
    case 18: rect(c,65,126,490,12,C.cream);plant(c,480,110,35);break;
    case 19: line(c,55,113,570,113,C.cream);for(let j=0;j<5;j++)rect(c,80+j*100,114,65,90,[C.pink,C.cream,C.mint][j%3]);break;
    case 20: rect(c,90,90,440,160,C.cream);rect(c,50,85,40,180,C.coral);rect(c,530,85,40,180,C.coral);break;
    case 21: for(let j=0;j<5;j++)dot(c,90+j*105,235,25+j%2*12,C.pink);break;
    case 22: line(c,300,245,340,160,C.cream,8);line(c,300,245,260,160,C.cream,8);line(c,270,150,400,100,C.violet,32);break;
    case 23: for(let j=0;j<4;j++)plant(c,90+j*140,245,70);break;
  }
}
export async function load(){
  if(loading)return loading;
  loading=(async()=>{
    if(typeof FontFace!=='undefined'){const font=new FontFace('Jost','url(/lights/jost-latin-500-normal.woff2)');await font.load();document.fonts.add(font);}
    const canvas=(w,h)=>{const c=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(w,h):document.createElement('canvas');c.width=w;c.height=h;return c;};
    for(const day of [11,12,13,14,15,16,17,18]){const c=canvas(128,128),ctx=c.getContext('2d');globalThis.OfficeNoun.forDay(day).grid.forEach((row,y)=>row.forEach((color,x)=>{if(color)rect(ctx,x*4,y*4,4,4,color);}));nouns.set(day,c);}
    rooms=floors.map((_,i)=>{const c=canvas(620,310);room(c.getContext('2d'),i);return c;});
  })();return loading;
}
function activity(c,i,t){
  const p=pulse(t,i);
  line(c,540,47,540,70+p*5,C.cream,3);dot(c,540,77+p*5,9,C.sun);
  if(i===3)for(let j=0;j<32;j++){const x=55+(j*79)%520,y=85+(j*37+t*54)%160;line(c,x,y,x-3,y+12,C.mint,2);}
  if(i===5){noun(c,16,180,265);dot(c,350,205-p*14,24,C.sun);line(c,350,230,350,255,C.cream);}
  if(i===7){c.save();c.translate(520,235);c.rotate(-Math.PI/2);noun(c,15,0,0,100);c.restore();}
  if(i===9)for(let j=0;j<4;j++)line(c,120+j*125,185,120+j*125+25*Math.cos(t*.6+j),185+25*Math.sin(t*.6+j),C.cream,5);
  if(i===10){noun(c,17,65,265);noun(c,18,450,265);dot(c,150+(Math.sin(t*1.7)+1)*150,160-Math.abs(Math.cos(t*1.7))*40,8,C.sun);}
  if(i===13&&t>61){for(let j=0;j<5;j++)dot(c,410+j*8,210+(t*30+j*9)%35,2,C.mint);}
  if(i===17){rect(c,282,184-p*14,40,22,C.sun);}
  if(i===11)for(let j=0;j<3;j++)line(c,120+j*155,145,125+j*155+Math.sin(t)*5,125,C.cream,3);
  if(i===15)for(let j=0;j<5;j++){c.strokeStyle=C.mint;c.lineWidth=4;c.beginPath();for(let x=0;x<=620;x+=10){const y=190+j*17+Math.sin(x/40+t*.6+j)*6;x?c.lineTo(x,y):c.moveTo(x,y);}c.stroke();}
  if(i===20){dot(c,300+Math.sin(t)*30,170,30,C.navy);line(c,300,190,360,225,C.navy,16);}
  if(i===21)for(let j=0;j<3;j++)dot(c,110+j*170,155+Math.sin(t+j)*8,6,C.sun);
  for(const j of journeys){if(i===j.from&&t<j.from*4.5+.5){noun(c,j.day,290,268-j.slot*88,80);c.save();c.translate(368,268-j.slot*88);c.scale(.55,.55);prop(c,j.prop,0,0);c.restore();}if(i===j.to&&t>j.to*4.5+2.8){
    if(j.prop==='ladder'){const a=ease((t-j.to*4.5-2.8)/.4);c.save();c.translate(368,180+90*a);c.scale(.55+.45*a,.55+.45*a);ladder(c,0,0);c.restore();noun(c,j.day,290,180-45*a,80);}
    else {noun(c,j.day,290,268-j.slot*88,80);c.save();c.translate(368,268-j.slot*88);c.scale(.55,.55);prop(c,j.prop,0,0);c.restore();}
  }}
}
export function draw(ctx,time){
  if(!rooms.length)throw new Error('await load() before draw()');
  const s=state(time),{t,level,zoom}=s;
  ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
  const sky=ctx.createLinearGradient(0,0,0,720);sky.addColorStop(0,C.deep);sky.addColorStop(1,'#69506d');ctx.fillStyle=sky;ctx.fillRect(0,0,1280,720);
  ctx.translate(640+s.drift,360);ctx.scale(zoom,zoom);ctx.translate(-640,-360+level*360);
  // The tower repeats above its own broad rooftop. Widening reveals the architectural impossibility.
  rect(ctx,140,-20000,1020,30000,C.deep);rect(ctx,163,-20000,5,30000,C.blue);rect(ctx,532,-20000,5,30000,C.blue);
  for(let k=Math.floor(level)-3;k<=Math.ceil(level)+3;k++){
    const i=((k%25)+25)%25,y=190-k*360;
    if(i===24){
      rect(ctx,-640,y+280,2600,40,C.pink);rect(ctx,-640,y+320,2600,180,C.navy);
      for(let j=0;j<11;j++){line(ctx,-500+j*230,y+280,-500+j*230,y+190,C.cream,4);line(ctx,-500+j*230,y+190,-270+j*230,y+190,C.cream,4);}
      for(let j=0;j<5;j++)plant(ctx,620+j*110,y+275,65);
      continue;
    }
    ctx.drawImage(rooms[i],560,y);rect(ctx,140,y+310,1040,18,C.cream);
    // Residents appear only when their entire silhouettes fit inside the camera's safe area.
    if(Math.abs(k-level)<.28){ctx.save();ctx.translate(560,y);ctx.globalAlpha=1-ease((Math.abs(k-level)-.15)/.13);activity(ctx,i,k>=25?t-120:t);ctx.restore();}
    rect(ctx,550,y,10,310,C.sun);
  }
  const carY=190-level*360;
  rect(ctx,180,carY-15,350,330,C.sun);rect(ctx,194,carY,322,292,C.navy);
  rect(ctx,210,carY+12,290,7,C.cream);rect(ctx,194,carY+292,350,18,C.coral);
  // Three staggered seats keep each complete Noun readable during boarding.
  rect(ctx,318,carY+181,100,7,C.blue);rect(ctx,428,carY+93,82,7,C.blue);
  ctx.fillStyle=C.cream;ctx.font=`500 ${34/zoom}px Jost, sans-serif`;ctx.fillText(Math.round(level)%25===24?'↑':String(Math.round(level)%25+1).padStart(2,'0'),325,carY+63);
  const bellAge=t-(level>=24?108:Math.floor(level)*4.5);
  dot(ctx,245,carY+50,9,C.cream);if(bellAge>=0&&bellAge<1.1){ctx.strokeStyle=C.sun;ctx.lineWidth=3;ctx.beginPath();ctx.arc(245,carY+50,12+bellAge*8,0,7);ctx.stroke();}
  for(const j of journeys){const p=passenger(j,t);if(p){const y=carY+268-j.slot*88;noun(ctx,j.day,p.x,y,80);ctx.save();ctx.translate(p.x+78,y);ctx.scale(.55,.55);prop(ctx,j.prop,0,0);ctx.restore();}}
  ctx.restore();
  rect(ctx,0,0,1280,100,C.deep);label(ctx,'the lift',70,76);const f=Math.round(level)%25;label(ctx,f===24?'roof':`${String(f+1).padStart(2,'0')} · ${floors[f]}`,610,76);label(ctx,'@officenoun',998,664);
}
