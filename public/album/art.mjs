import {TRACKS,position} from './score.mjs';
export function artState(index,time) {
  const track=TRACKS[index],t=position(track,time),beat=t*track.bpm/60;
  return {beat,pulse:(1-Math.cos(beat*Math.PI*2))*.5,turn:beat*Math.PI/8,bar:Math.floor(beat/(track.meter[0]*4/track.meter[1]))};
}
export function drawArt(ctx,index,time=0) {
  const t=TRACKS[index],s=artState(index,time),w=ctx.canvas.width;
  ctx.save();ctx.scale(w/512,w/512);ctx.fillStyle=t.color;ctx.fillRect(0,0,512,512);
  const rect=(x,y,w,h,c='#13204d')=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
  const circle=(x,y,r,c='#ffeecb')=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();};
  ctx.fillStyle=index===2?'#ffeecb':'#13204d';ctx.font='20px Jost, sans-serif';ctx.fillText('office records',32,44);ctx.fillText(`0${index+1} / 08`,386,44);
  const p=s.pulse;
  if(index===0) {rect(112,102,288,296);rect(130,120,120-p*18,258,'#ffeecb');rect(262+p*18,120,120-p*18,258,'#ffeecb');rect(246,84,20,8);circle(423,250,8);}
  if(index===1) {rect(94,220,324,148);rect(112,174,284,54,'#ffeecb');rect(140+p*12,112,210,110,'#ffeecb');rect(160+p*12,140,150,8);rect(160+p*12,164,110,8);rect(140,350,226,40,'#ffeecb');circle(385,247,8,'#ff5f3f');}
  if(index===2) {for(let j=0;j<7;j++){rect(72+j*56,125+(j*31+s.beat*18)%155,4,36,'#79d3bd');rect(65+j*62,350,32,6,'#ffeecb');}for(let j=0;j<3;j++){ctx.strokeStyle='#79d3bd';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(120+j*133,300+j%2*30,22+p*20,6+p*5,0,0,7);ctx.stroke();}}
  if(index===3) {rect(130,95,252,310);rect(150,115,158,232,'#0b1533');for(let j=0;j<6;j++)rect(168+j%2*66,136+Math.floor(j/2)*64,30,40,j===s.bar%6?'#ffb81f':'#79d3bd');circle(344,240,12,'#ff5f3f');rect(164,368,184,16,'#0b1533');}
  if(index===4) {ctx.save();ctx.translate(256,280);ctx.rotate(Math.sin(s.beat*Math.PI*2/3)*.12);rect(-150,36,300,38);ctx.rotate(-.18-p*.1);rect(-140,-42,280,64);circle(-112,-8,14,'#ffeecb');ctx.restore();for(let j=0;j<3;j++)circle(190+j*64,130,8,j===s.bar%3?'#13204d':'#ffeecb');}
  if(index===5) {rect(98,190,316,128,'#b79bff');for(let j=0;j<6;j++) {circle(138+j%3*118,j<3?158:350,22,'#13204d');rect(128+j%3*118,220+j%2*36,28,22,'#ffeecb');}circle(256,111,30,'#ffb81f');ctx.save();ctx.translate(256,111);ctx.rotate(s.turn);rect(-2,-22,4,22);ctx.restore();}
  if(index===6) {rect(103,106,306,292,'#ffeecb');rect(103,106,306,52);for(let j=0;j<15;j++)circle(146+j%5*55,200+Math.floor(j/5)*64,12,j===14?'#ff5f3f':'#b79bff');ctx.save();ctx.translate(365,329);ctx.rotate(-.3+p*.25);rect(-8,-46,16,92,'#ff5f3f');rect(-46,-8,92,16,'#ff5f3f');ctx.restore();}
  if(index===7) {rect(90,100,332,300);for(let j=0;j<9;j++)rect(116+j%3*100,126+Math.floor(j/3)*86,80,66,j===7?'#ffb81f':'#33488f');rect(220,318,72,8,'#ffeecb');circle(256,302,7+p*2,'#ffeecb');}
  ctx.fillStyle=index===2?'#ffeecb':'#13204d';ctx.font='bold 25px Jost, sans-serif';
  const lines=[['the lift'],['the photocopier'],['rain on the car park'],['the vending machine','at 3 am'],['a stapler waltz'],['the long meeting'],['friday'],['somebody left','the lights on']][index];
  lines.forEach((line,j)=>ctx.fillText(line,32,455+j*29));ctx.restore();
}
