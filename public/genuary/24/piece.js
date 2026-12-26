// Original miniature worlds and choreography by Astra. CC0.
import {C,TAU,tileState,line,disk,tileCues} from '../paths-core.js';
import {noun} from './noun.js';
import {mount} from '../paths-player.js';
export const seconds=20;
const size=142,origin=89,pitch=152;
function rect(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h);}
function polygon(c,pts,color){c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=color;c.fill();}
function stars(c,seed){for(let j=0;j<19;j++){const x=9+(j*43+seed*17)%124,y=8+(j*29+seed*11)%101;disk(c,x,y,j%4===0?1.4:.65,C.cream);}}
function leaf(c,x,y,side,length){c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+side*length,y-18,x+side*length,y+9,x,y+6);c.fillStyle=C.mint;c.fill();}
function office(c,variant,time){
 rect(c,0,0,142,142,C.sun);polygon(c,[[0,0],[142,0],[112,35],[30,35]],C.cream);
 for(let k=0;k<5;k++)line(c,[[k*36,0],[30+k*20,35]],C.blue,1);
 for(let k=1;k<4;k++)line(c,[[k*8,k*9],[142-k*8,k*9]],C.blue,1);
 rect(c,30,36,82,72,C.coral);rect(c,42,44,40,35,C.deep);disk(c,70,54,7,C.cream);
 line(c,[[62,44],[62,79]],C.sun,2);rect(c,25,100,95,5,C.navy);
 rect(c,34,105,4,37,C.navy);rect(c,110,105,4,37,C.navy);
 rect(c,75,84,22,16,C.navy);rect(c,78,87,16,10,C.mint);
 rect(c,47,93,9,7,C.cream);line(c,[[52,91],[50+Math.sin(time)*2,85]],C.cream,1);
 rect(c,10+variant*3,61,15,23,C.blue);rect(c,14+variant*3,65,7,15,C.pink);
}
// Thirty additional worlds: each unused address has a distinct subject.
const extras=Array.from({length:36},(_,i)=>i).filter(i=>!tileCues.includes(i));
function otherWorld(c,i,s){
 const k=extras.indexOf(i),p=s.p;
 const R=(x,y,w,h,col)=>rect(c,x,y,w,h,col),L=(pts,col=C.cream,w=2)=>line(c,pts,col,w),D=(x,y,r,col=C.sun)=>disk(c,x,y,r,col);
 const P=(pts,col)=>polygon(c,pts,col);
 const wave=(y,col)=>L(Array.from({length:30},(_,j)=>[j*5,y+Math.sin(j*.5+p*TAU)*3]),col,1);
 if(k===0){stars(c,i);L([[23,91],[52,37],[80,74],[118,25]],C.mint,1);for(const [x,y] of [[23,91],[52,37],[80,74],[118,25]])D(x,y,3,C.cream);}
 if(k===1){stars(c,i);P([[23,105],[115,16],[69,98]],C.blue);L([[35,102],[108,28]],C.mint,3);D(35,102,9,C.cream);}
 if(k===2){stars(c,i);D(71,66,34);D(75,63,32,C.deep);L([[25,122],[117,122]],C.coral,1);}
 if(k===3){ // Moth and a bare bulb.
  L([[72,0],[72,32]],C.cream);D(72,43,11);L([[65,32],[79,32]],C.coral,3);
  c.save();c.translate(72+Math.sin(p*TAU)*6,91);c.rotate(.2);for(const side of [-1,1]){c.beginPath();c.ellipse(side*17,0,21,13,side*.5,0,TAU);c.fillStyle=C.violet;c.fill();D(side*21,0,5,C.pink);}L([[0,-11],[0,17]],C.cream,3);c.restore();
 }
 if(k===4){R(15,13,112,116,C.coral);R(23,21,96,100,C.blue);for(let j=0;j<22;j++)L([[28+j*29%84,25+j*17%83],[25+j*29%84,34+j*17%83]],C.mint,1);L([[71,21],[71,121]],C.sun,4);L([[23,71],[119,71]],C.sun,4);}
 if(k===5){P([[0,119],[142,99],[142,142],[0,142]],C.cream);for(let j=0;j<25;j++)D(8+j*37%126,5+(j*23+s.time*3)%105,1.5,C.cream);L([[72,115],[72,38]],C.coral,3);for(let j=0;j<4;j++)L([[48+j*4,88-j*12],[72,58-j*7],[96-j*4,88-j*12]],C.mint,3);}
 if(k===6){D(104,32,17,C.pink);P([[0,129],[48,30],[94,133]],C.violet);P([[32,65],[48,30],[65,65],[48,56]],C.cream);P([[60,142],[104,65],[142,142]],C.coral);}
 if(k===7){for(let j=0;j<8;j++)wave(77+j*8,C.mint);P([[32,90],[111,90],[94,107],[48,107]],C.coral);L([[72,88],[72,21]],C.cream);P([[68,25],[68,83],[26,83]],C.cream);P([[77,41],[77,83],[108,83]],C.sun);}
 if(k===8){for(let j=0;j<12;j++)wave(j*13,C.blue);c.beginPath();c.ellipse(72,79,42,24,-.4,0,TAU);c.fillStyle=C.sun;c.fill();L([[70,82],[76,45]],C.coral,3);for(let j=0;j<5;j++){const a=j*1.3;L([[76,45],[76+Math.cos(a)*24,45+Math.sin(a)*14]],C.mint,5);}}
 if(k===9){stars(c,i);R(54,49,29,73,C.cream);R(54,69,29,13,C.coral);R(54,99,29,13,C.coral);R(49,36,39,14,C.sun);P([[46,36],[68,20],[91,36]],C.coral);P([[88,42],[142,14],[142,60]],C.sun);wave(132,C.mint);}
 if(k===10){R(15,25,112,97,C.mint);R(20,30,102,87,C.blue);R(20,104,102,13,C.sun);for(let j=0;j<4;j++)L([[31+j*24,105],[27+j*24,85],[32+j*24,68]],C.mint,2);for(let j=0;j<3;j++){const x=40+j*26;P([[x,52+j*12],[x+14,44+j*12],[x+14,60+j*12]],C.coral);D(x+7,52+j*12,1,C.deep);}}
 if(k===11){for(let j=0;j<7;j++)L(Array.from({length:30},(_,n)=>[48+j*7+Math.sin(n*.3+p*TAU+j)*4,65+n*2]),C.pink,1);c.beginPath();c.arc(69,61,29,Math.PI,TAU);c.fillStyle=C.violet;c.fill();L([[40,61],[98,61]],C.cream);}
 if(k===12){D(72,60,24,C.coral);for(let j=0;j<8;j++)L(Array.from({length:30},(_,n)=>[72+(j-3.5)*4+n*(j-3.5)*.35,74+n+Math.sin(n*.2+j+p*TAU)*6]),C.coral,4);D(64,58,3,C.cream);D(80,58,3,C.cream);}
 if(k===13){R(0,110,142,32,C.sun);for(let j=0;j<13;j++){const a=Math.PI+j/12*Math.PI;L([[71,111],[71+Math.cos(a)*49,111+Math.sin(a)*60]],j%2?C.pink:C.cream,3);}L([[57,112],[85,112]],C.coral,4);}
 if(k===14){R(0,123,142,19,C.blue);for(let j=0;j<5;j++){const x=28+j*22;L([[x,125],[x,64-j%2*20]],C.coral,4);L([[x,98],[x-12,85],[x-12,70]],C.coral,3);L([[x,88],[x+10,74],[x+10,57]],C.pink,3);}}
 if(k===15){R(18,100,106,21,C.coral);R(23,96,96,8,C.sun);for(let j=0;j<4;j++){const x=33+j*25;L([[x,96],[x,66-j*8]],C.mint,2);leaf(c,x,76-j*8,-1,13);leaf(c,x,68-j*8,1,14);}}
 if(k===16){L([[71,121],[71,60]],C.mint,3);leaf(c,71,96,-1,27);leaf(c,71,84,1,24);for(let j=0;j<7;j++)D(71+Math.cos(j*TAU/7)*19,47+Math.sin(j*TAU/7)*19,11,C.pink);D(71,47,11);}
 if(k===17){P([[30,107],[30,43],[71,14],[112,43],[112,107],[71,126]],C.blue);L([[30,107],[30,43],[71,14],[112,43],[112,107],[71,126],[30,107]],C.mint,2);P([[35,100],[69,83],[108,100],[71,120]],C.coral);L([[71,104],[71,58]],C.mint,3);leaf(c,71,77,-1,22);leaf(c,71,64,1,21);}
 if(k===18){R(0,0,142,142,C.violet);for(let j=0;j<8;j++){R(15+j*12,117-j*12,36,12,C.navy);L([[15+j*12,117-j*12],[51+j*12,117-j*12]],C.cream,2);}R(99,12,25,33,C.deep);R(102,15,19,27,C.sun);L([[18,99],[111,6]],C.coral,2);}
 if(k===19){R(0,0,142,142,C.pink);R(0,0,19,142,C.coral);R(123,0,19,142,C.sun);L([[10,39],[71,50],[132,36]],C.navy,1);for(let j=0;j<4;j++){const x=25+j*25,y=42+Math.sin(j)*4;P([[x,y],[x+18,y],[x+20+Math.sin(p*TAU+j)*3,y+38+j*3],[x+2,y+39+j*3]],[C.cream,C.mint,C.blue,C.violet][j]);R(x+3,y-3,2,7,C.sun);}}
 if(k===20){D(71,65,45,C.cream);D(71,65,40,C.navy);for(let j=0;j<12;j++){const a=j*TAU/12;D(71+Math.sin(a)*33,65+Math.cos(a)*33,1.5,C.sun);}L([[71,42],[71,65],[90,73]],C.cream,3);L([[71,114],[71,128]],C.coral,3);}
 if(k===21){R(0,116,142,26,C.coral);R(46,64,47,47,C.sun);L([[47,78],[29,65],[37,98],[47,98]],C.sun,6);c.beginPath();c.arc(97,84,13,-Math.PI/2,Math.PI/2);c.strokeStyle=C.sun;c.lineWidth=5;c.stroke();L([[44,60],[95,60]],C.cream,3);D(69,54,4);for(let j=0;j<3;j++)L([[58+j*13,46],[55+j*13+Math.sin(p*TAU+j)*3,28]],C.mint,1);}
 if(k===22){R(12,117,118,5,C.coral);for(let j=0;j<7;j++){const h=40+j*11%40;R(20+j*15,117-h,12,h,[C.mint,C.sun,C.pink][j%3]);L([[23+j*15,125-h],[29+j*15,125-h]],C.navy,1);}R(21,20,100,6,C.cream);}
 if(k===23){P([[71,47],[20,123],[122,123]],C.blue);L([[97,120],[97,29],[72,29]],C.coral,3);P([[58,28],[85,28],[93,48],[49,48]],C.sun);L([[75,122],[118,122]],C.cream,3);}
 if(k===24){R(13,41,116,62,C.cream);for(let r=0;r<4;r++)for(let j=0;j<10;j++)R(18+j*11,46+r*12,8,8,j===r?C.coral:C.navy);R(43,94,55,5,C.coral);L([[71,41],[71,25],[104,25],[104,0]],C.mint,2);}
 if(k===25){R(39,27,59,48,C.coral);R(35,82,68,10,C.pink);L([[44,91],[37,127]],C.cream,3);L([[94,91],[102,127]],C.cream,3);L([[46,75],[46,82]],C.sun,3);L([[91,75],[91,82]],C.sun,3);}
 if(k===26){P([[19,60],[127,32],[87,106],[66,78]],C.cream);L([[19,60],[80,67],[127,32],[66,78],[87,106]],C.mint,1);L([[17,116],[33,108],[43,110]],C.pink,1);}
 if(k===27){L([[71,0],[71,29],[28,41],[114,41]],C.cream,1);for(let j=0;j<4;j++){const x=30+j*27,y=65+j%2*24;L([[x,41],[x,y]],C.mint,1);D(x,y+8,9,[C.coral,C.sun,C.pink,C.violet][j]);}}
 if(k===28){stars(c,i);c.save();c.translate(71,71);c.rotate(-.4);R(-16,-17,32,34,C.cream);R(-57,-23,32,46,C.blue);R(25,-23,32,46,C.blue);for(let j=0;j<3;j++){L([[-54+j*11,-23],[-54+j*11,23]],C.mint,1);L([[28+j*11,-23],[28+j*11,23]],C.mint,1);}L([[-25,0],[25,0]],C.sun,2);L([[0,-17],[0,-37]],C.coral,2);c.restore();}
 if(k===29){R(0,115,142,27,C.blue);P([[35,96],[35,53],[48,32],[62,52],[81,52],[95,32],[108,55],[108,96]],C.violet);D(56,69,4,C.sun);D(87,69,4,C.sun);P([[65,82],[77,82],[71,88]],C.coral);L([[48,87],[20,81]],C.cream,1);L([[94,87],[122,81]],C.cream,1);L([[48,92],[19,94]],C.cream,1);L([[94,92],[123,94]],C.cream,1);}
}
export function scene(c,i,s){
 const rank=tileCues.indexOf(i),kind=rank,variant=(i*7%13)/3,time=s.time;
 rect(c,0,0,size,size,[C.deep,C.navy,C.blue][i%3]);
 if(rank<0){otherWorld(c,i,s);return;}
 if(kind===0){ // A different observatory in each patch of sky.
  stars(c,i);disk(c,90-variant*8,43,22,C.cream);disk(c,99-variant*8,37,20,C.deep);
  polygon(c,[[0,132],[25,95],[56,122],[98,86],[142,126],[142,142],[0,142]],C.blue);
  line(c,[[29,126],[35,109],[43,126]],C.mint,2);line(c,[[30,108],[45,101]],C.sun,5);
 }else if(kind===1){
  for(let j=0;j<7;j++)line(c,Array.from({length:22},(_,k)=>[k*7,15+j*20+Math.sin(k*.45+time*.7+j)*3]),C.blue,1);
  const x=71+Math.sin(time*.9+i)*24,y=66+variant*2;
  polygon(c,[[x-25,y],[x-46,y-17],[x-46,y+17]],C.coral);
  c.beginPath();c.ellipse(x,y,31,15,-.12,0,TAU);c.fillStyle=C.sun;c.fill();
  polygon(c,[[x-5,y-9],[x+4,y-26],[x+13,y-9]],C.coral);disk(c,x+19,y-3,3,C.deep);
  for(let j=0;j<3;j++)line(c,[[x-j*7,y-10],[x-4-j*7,y+10]],C.coral,1);
  for(let j=0;j<5;j++){c.beginPath();c.arc(113+(j%2)*9,118-j*23,2+j%3,0,TAU);c.strokeStyle=C.mint;c.lineWidth=1;c.stroke();}
 }else if(kind===2){
  rect(c,0,0,142,142,C.blue);
  for(let j=0;j<19;j++)line(c,Array.from({length:25},(_,k)=>[k*6,j*9+Math.sin(k*.55+j+time*.3)*3]),j%3?C.mint:C.cream,.7);
  c.save();c.translate(65+variant*4,72);c.rotate(-.45+variant*.2);
  polygon(c,[[-3,-14],[5,8],[0,16],[-5,8]],C.cream);line(c,[[0,15],[-5,32],[-10,41]],C.cream,1);c.restore();
  polygon(c,[[0,0],[28,0],[16,32],[0,48]],C.sun);
 }else if(kind===3){
  rect(c,0,0,142,142,C.pink);line(c,[[40,0],[56,38],[87,38],[102,0]],C.navy,2);
  polygon(c,[[48,32],[94,32],[87,57],[55,57]],C.coral);line(c,[[47,32],[95,32]],C.cream,3);
  for(let j=0;j<7;j++){const x=57+j*5;line(c,Array.from({length:20},(_,k)=>[x+Math.sin(k*.4+j)*4,55+k*3]),C.navy,.8);}
  for(let j=0;j<4;j++){const x=47+j*16;line(c,[[71,33],[x,18],[x-4,8]],C.navy,1);leaf(c,x,18,j%2?1:-1,19);}
  for(let j=0;j<4;j++){const x=38+j*22;line(c,[[71,36],[x,56],[x+Math.sin(time+j)*4,85+j*7]],C.navy,1.4);leaf(c,x,58,j%2?1:-1,17);leaf(c,x,76,j%2?-1:1,14);}
 }else if(kind===4){office(c,variant,time);
 }else if(kind===5){
  // The only visitor. The entire source silhouette stays inside the aperture.
  rect(c,0,0,142,142,C.mint);rect(c,9,9,124,124,C.navy);
  if(rank===5 && s.noun>0){c.save();c.globalAlpha=s.noun;c.translate(71,67);c.rotate(Math.sin(Math.max(0,time-7.05)*Math.PI/.7)*.035);c.translate(-48,-48);c.scale(.3,.3);noun(c);c.restore();}
  else {line(c,[[34,107],[108,107]],C.sun,2);rect(c,57,80,28,27,[C.coral,C.sun,C.pink][i%3]);leaf(c,71,80,-1,17+variant);leaf(c,71,70,1,18+variant);}
 }
}

function panorama(c,s){
 rect(c,0,0,1080,1080,C.deep);
 for(let j=0;j<90;j++)disk(c,95+j*137%890,95+j*71%400,j%5?1:2,C.cream);
 disk(c,740,308,119,C.cream);disk(c,783,274,105,C.deep);
 rect(c,0,525,1080,555,C.blue);
 for(let j=0;j<45;j++){
  const y=533+j*11;
  line(c,Array.from({length:150},(_,k)=>[k*8,y+Math.sin(k*.17+j*.8+s.p*TAU)*4]),j%4===0?C.mint:C.navy,1.5);
  const w=22+j*2.4;line(c,[[740-w+Math.sin(j*4)*20,y],[740+w,y]],C.sun,2);
 }
 polygon(c,[[148,785],[213,697],[286,665],[345,692],[415,781]],C.deep);
 polygon(c,[[252,694],[259,507],[286,507],[298,694]],C.cream);
 for(let j=0;j<4;j++)rect(c,258-j,546+j*36,32+j*3,15,C.coral);
 rect(c,252,496,43,19,C.sun);polygon(c,[[246,496],[273,475],[302,496]],C.coral);
 polygon(c,[[295,503],[566,442],[566,523]],C.sun);
 line(c,[[228,720],[343,720]],C.mint,2);
 // One small boat gives the room-sized sea a measure of distance.
 polygon(c,[[856,825],[904,825],[894,837],[866,837]],C.cream);line(c,[[880,825],[880,782]],C.cream,2);polygon(c,[[884,786],[884,820],[906,820]],C.coral);
}
export function draw(ctx,t){
 const s=tileState(t);rect(ctx,0,0,1080,1080,C.deep);
 for(let i=0;i<36;i++)rect(ctx,origin+i%6*pitch-3,origin+Math.floor(i/6)*pitch-3,size+6,size+6,C.blue);
 // Paint the shared view once, through all 36 registered apertures.
 if(s.panorama>0){ctx.save();ctx.beginPath();for(let i=0;i<36;i++)ctx.rect(origin+i%6*pitch,origin+Math.floor(i/6)*pitch,size,size);ctx.clip();panorama(ctx,s);ctx.restore();}
 for(let i=0;i<36;i++){
  const x=origin+i%6*pitch,y=origin+Math.floor(i/6)*pitch,o=s.opens[i];
  ctx.save();ctx.beginPath();ctx.rect(x,y,size,size);ctx.clip();
  if(s.panorama<1){ctx.save();ctx.globalAlpha=1-s.panorama;ctx.translate(x,y);scene(ctx,i,s);ctx.restore();}
  // Tile foreshortens about its top hinge; a dark rim makes the depth legible.
  const h=size*(1-o);
  if(h>0){rect(ctx,x,y,size,h,C.cream);ctx.save();ctx.beginPath();ctx.rect(x,y,size,h);ctx.clip();
   for(let r=0;r<7;r++)for(let c=0;c<7;c++)rect(ctx,x+20+c*17,y+(20+r*17)*(1-o),2,Math.max(.5,2*(1-o)),C.blue);
   ctx.restore();line(ctx,[[x,y+h],[x+size,y+h]],o>0?C.sun:C.cream,2);
  }
  ctx.restore();
  line(ctx,[[x,y+size+3],[x+size+3,y+size+3],[x+size+3,y]],C.navy,3);
 }
}
if(typeof document!=='undefined')mount(seconds,draw,11.5);
