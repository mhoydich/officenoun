import '../../office-traits.js';import '../../office-noun.js';
import {C,rect,circle,text,mount,ease} from '../off-common.js';
import {seconds,pixels,pose} from './model.js';
const cells=pixels(OfficeNoun.forDay(27).grid);
function stroke(g,points,color=C.navy,width=3){g.strokeStyle=color;g.lineWidth=width;g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();}
function draw(g,t){
 const open=ease((t-5)/1.5)*(1-ease((t-11)/1.3)),sea=590-140*ease((t-5)/1.5)*(1-ease((t-15.6)/.6)),shore=810-100*open;
 rect(g,0,0,1080,1080,C.cream);circle(g,855,230,112,C.sun);
 rect(g,0,sea,1080,shore-sea,C.mint);
 for(let i=0;i<9;i++){const y=sea+16+i*(shore-sea-25)/9;g.strokeStyle=i%2?C.cream:C.blue;g.lineWidth=2;g.beginPath();for(let x=0;x<=1080;x+=12){const yy=y+3*Math.sin(x/53+t*Math.PI/9+i);x?g.lineTo(x,yy):g.moveTo(x,yy);}g.stroke();}
 rect(g,0,shore,1080,1080-shore,C.pink);
 // The empty reservation remains legible while the whole Noun is away.
 g.strokeStyle=C.navy;g.globalAlpha=.09*(1-open*.8);g.lineWidth=1;
 for(let i=0;i<=32;i++){g.beginPath();g.moveTo(348+i*12,202);g.lineTo(348+i*12,586);g.moveTo(348,202+i*12);g.lineTo(732,202+i*12);g.stroke();}g.globalAlpha=1;
 if(open>0){g.save();g.translate(858,850);g.scale(open,open);
 circle(g,0,45,100,C.violet);rect(g,-3,-30,6,107,C.navy);
 for(let k=0;k<8;k++){g.fillStyle=k%2?C.coral:C.cream;g.beginPath();g.moveTo(0,-30);g.arc(0,-30,100,Math.PI+k*Math.PI/8,Math.PI+(k+1)*Math.PI/8);g.fill();}g.restore();}
 let home=0;
 cells.forEach((p,i)=>{const s=pose(p,i,t),{x,y}=s;if(s.away===0)home++;
  if(s.away>.99){
   if(s.group==='chair'){
    stroke(g,[[x-7,y-12],[x+2,y+18],[x+34,y+18]],C.cream,13);
    stroke(g,[[x-7,y-12],[x+2,y+18],[x+34,y+18]],C.coral,4);
    stroke(g,[[x,y+17],[x-8,y+33]]);stroke(g,[[x+27,y+17],[x+35,y+33]]);
    stroke(g,[[x+8,y+10],[x+14,y+17],[x+29,y+17]],p.color,5);
   }
   if(s.group==='lounge'){rect(g,x-2,y+11,16,7,s.slot%3?C.cream:C.violet);}

   if(s.group==='sleep'){rect(g,x-8,y+9,38,14,C.cream);stroke(g,[[x+11,y+8],[x+24,y+8],[x+28,y+13]]);}
   if(s.group==='swim'){stroke(g,[[x-4,y+15],[x+6,y+17],[x+17,y+15]],C.cream,2);}
   if(s.group==='paddle'){stroke(g,[[x+3,y+12],[x+1+2*Math.sin(t*Math.PI+i),y+17]],C.navy,2);stroke(g,[[x+9,y+12],[x+11,y+17]],C.navy,2);}
   if(s.group==='catch'||s.group==='wave'){
    const wave=7*Math.sin(t*Math.PI*4);
    stroke(g,[[x,y+8],[x-7,y+4],[x-9,y-6]]);stroke(g,[[x+12,y+8],[x+20,y],[x+22+wave,y-12]]);
    if(s.group==='wave'){g.strokeStyle=C.cream;g.lineWidth=3;g.beginPath();g.ellipse(x+6,y+19,28,6,0,0,Math.PI*2);g.stroke();}
   }
  }
  g.save();g.translate(x+6,y+6);g.rotate(s.angle);rect(g,-6,-6,12,12,p.color);g.restore();
  if(s.group==='wave'&&t>15&&t<15.8){stroke(g,[[x+24,y+18],[x+43,y+31]],C.coral,3);stroke(g,[[x+28,y+9],[x+53,y+26]],C.coral,3);}
 });
 if(t>6&&t<11){const u=(1-Math.cos((t-6)*Math.PI))/2;circle(g,753+224*u,970-100*Math.sin(Math.PI*u),7,C.sun);}
 text(g,`at work: ${home}`,52,86,26);
}
export const piece=mount(seconds,draw);
