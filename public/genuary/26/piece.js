import {seconds,state,smooth} from './model.js';
// CC0. A cutaway building, two travelers, fourteen deliveries over a return loop.
const canvas=document.querySelector('canvas'),c=canvas.getContext('2d');
const courier=OfficeNoun.forDay(16).grid,neighbor=OfficeNoun.forDay(12).grid;
const ink='#13204d',cream='#ffeecb',mint='#79d3bd',gold='#ffb81f',coral='#ff5f3f',pink='#ff9fb0',purple='#b79bff';
function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h);}
function ellipse(x,y,rx,ry,color){c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();}
function line(x,y,a,b,color,width=5){c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke();}
function noun(grid,x,y,scale){grid.forEach((row,j)=>row.forEach((color,i)=>{if(color)rect(x+(i-16)*scale,y+(j-32)*scale,scale,scale,color);}));}
function parcel(which,x,y){
  // Envelope, coffee, parcel, flower, book, lamp, cake. Each fits beyond the body.
  if(which===0){rect(x-25,y-18,50,36,cream);line(x-25,y-18,x,y+2,coral,3);line(x,y+2,x+25,y-18,coral,3);}
  if(which===1){rect(x-18,y-22,32,40,coral);c.strokeStyle=coral;c.lineWidth=7;c.strokeRect(x+14,y-13,15,22);rect(x-18,y-25,32,6,cream);}
  if(which===2){rect(x-27,y-25,54,43,gold);rect(x-4,y-25,8,43,cream);line(x-27,y-10,x+27,y-10,ink,3);}
  if(which===3){line(x,y+18,x,y-22,mint);for(let i=0;i<5;i++)ellipse(x+Math.cos(i*6.28/5)*13,y-25+Math.sin(i*6.28/5)*13,9,9,pink);ellipse(x,y-25,7,7,gold);}
  if(which===4){rect(x-25,y-25,50,43,purple);rect(x-18,y+7,43,8,cream);rect(x-25,y-25,7,43,coral);}
  if(which===5){line(x,y-22,x,y+18,gold,7);rect(x-24,y-38,48,24,mint);rect(x-19,y+15,38,7,gold);}
  if(which===6){rect(x-26,y-18,52,36,pink);rect(x-29,y-20,58,8,cream);line(x,y-20,x,y-36,gold);ellipse(x,y-40,4,7,coral);}
}
function render(t){
  const s=state(t);
  rect(0,0,1080,1080,ink);rect(28,110,1024,850,cream);
  rect(28,110,1024,24,coral);rect(28,134,1024,38,pink);
  rect(28,630,1024,330,'#33488f');rect(28,630,1024,12,coral);
  // Repeating bays make the long, inhabited corridor legible as architecture.
  for(const x of [255,690]){rect(x,295,130,335,ink);rect(x+10,306,110,313,mint);rect(x+22,320,86,110,cream);ellipse(x+107,488,5,5,gold);}
  for(const x of [210,655,870]){line(x,172,x,215,ink,4);rect(x-25,215,50,14,ink);ellipse(x,235,17,8,gold);c.globalAlpha=.1+.2*(1-s.daylight);ellipse(x,280,55,60,gold);c.globalAlpha=1;}
  // Window: morning sky becomes ink; the sun sinks and lamps warm the room.
  rect(422,255,190,260,ink);rect(432,265,170,240,ink);
  c.globalAlpha=s.daylight;rect(432,265,170,240,mint);c.globalAlpha=1;
  c.globalAlpha=s.daylight;ellipse(470+95*(1-s.daylight),290+170*(1-s.daylight),23,23,gold);c.globalAlpha=1;
  c.globalAlpha=1-s.daylight;ellipse(472,300,18,18,cream);c.globalAlpha=1;
  rect(432,465,170,40,'#33488f');rect(510,260,9,250,ink);rect(426,374,180,9,ink);rect(410,510,214,13,coral);
  c.globalAlpha=.08+.22*s.daylight;c.fillStyle=gold;c.beginPath();c.moveTo(430,525);c.lineTo(603,525);c.lineTo(815,960);c.lineTo(395,960);c.fill();c.globalAlpha=1;
  for(let x=50;x<1050;x+=100)line(x,648,x,950,cream,1);
  line(28,760,1052,760,cream,2);line(28,942,1052,942,cream,2);
  // A large plant occupies the wall bay, above both travel lanes.
  line(845,570,845,370,ink,6);
  for(let i=0;i<5;i++){const y=410+i*28;ellipse(826,y,23,10,mint);ellipse(865,y+12,23,10,mint);}
  rect(818,555,55,62,coral);rect(810,550,71,12,gold);
  // End doors are behind the actors; door leaves swing away from their lanes.
  for(const [x,right] of [[65,false],[945,true]]){
    const open=smooth((right?s.snailX-800:280-s.snailX)/100);
    rect(x-25,330,95,595,ink);rect(x-17,340,79*(1-.82*open),575,coral);
    rect(x-6,365,45*(1-.82*open),110,gold);
    noun(neighbor,right?985:95,540,5);
    line(right?980:102,520,right?958:122,548+open*15,mint,9);
  }
  ellipse(s.personX,738,70,10,ink);
  noun(courier,s.personX,730,7);
  const handX=s.personX+92;
  line(s.personX+48,677,handX,677,cream,10);c.save();c.translate(handX+23,662);
  const carrying=Math.min(1,Math.sin(Math.PI*(s.progress*7%1))*4);
  c.scale(carrying,carrying);parcel(s.trip,0,0);c.restore();
  // Snail and courier have independent, non-overlapping silhouettes.
  c.save();c.translate(s.snailX,899);c.scale(s.facing,1);
  ellipse(0,25,82,9,ink);ellipse(0,0,78,20,mint);ellipse(-15,-36,49,49,pink);
  c.strokeStyle=coral;c.lineWidth=7;c.beginPath();for(let i=0;i<100;i++){const a=i*.14,r=i*.38;const x=-15+Math.cos(a)*r,y=-36+Math.sin(a)*r;i?c.lineTo(x,y):c.moveTo(x,y);}c.stroke();
  for(const x of [52,70]){line(x,-6,x+6,-40,mint,7);ellipse(x+6,-42,7,7,cream);ellipse(x+8,-42,3,4,ink);}c.restore();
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
