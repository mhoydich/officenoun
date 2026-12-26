import '../../office-traits.js';import '../../office-noun.js';
import {C,rect,circle,text,mount,ease} from '../off-common.js';
import {seconds,pixels,pose} from './model.js';
const cells=pixels(OfficeNoun.forDay(27).grid);
function draw(g,t){
 rect(g,0,0,1080,1080,C.cream);
 circle(g,855,230,112,C.sun);
 rect(g,0,575,1080,220,C.mint);
 for(let i=0;i<9;i++){let y=596+i*21;g.strokeStyle=i%2?C.cream:C.blue;g.lineWidth=2;g.beginPath();for(let x=0;x<=1080;x+=12){const yy=y+3*Math.sin(x/53+t*Math.PI/9+i);x?g.lineTo(x,yy):g.moveTo(x,yy);}g.stroke();}
 rect(g,0,795,1080,285,C.sun);
 // Quiet empty grid is the reservation each pixel keeps.
 g.strokeStyle=C.navy;g.globalAlpha=.09;g.lineWidth=1;
 for(let i=0;i<=32;i++){g.beginPath();g.moveTo(348+i*12,202);g.lineTo(348+i*12,586);g.moveTo(348,202+i*12);g.lineTo(732,202+i*12);g.stroke();}g.globalAlpha=1;
 text(g,'27 / LEAVE BOOK',52,65,23);text(g,'one day, all yours',52,114,42);
 // The middle opens a striped parasol; it closes before anyone comes home.
 const open=ease((t-5)/1.5)*(1-ease((t-11)/1.3));
 if(open>0){rect(g,796,490,5,180*open,C.navy);g.save();g.translate(800,500);g.scale(open,open);for(let k=0;k<8;k++){g.fillStyle=k%2?C.coral:C.pink;g.beginPath();g.moveTo(0,0);g.arc(0,0,115,Math.PI+k*Math.PI/8,Math.PI+(k+1)*Math.PI/8);g.fill();}g.restore();}
 let home=0;
 cells.forEach((p,i)=>{const s=pose(p,i,t);if(s.away===0)home++;
  if(s.away>.98){if(s.group===0){rect(g,s.x-3,s.y+13,19,3,C.coral);rect(g,s.x-3,s.y+5,3,13,C.coral);}if(s.group===1){rect(g,s.x-5,s.y+13,23,4,C.pink);}}
  g.save();g.translate(s.x+6,s.y+6);g.rotate(s.angle);rect(g,-6,-6,12,12,p.color);g.restore();
  if(s.group===1 && i%39===1 && s.away>.99)text(g,'z',s.x+12,s.y-7+3*Math.sin(t*Math.PI/9),13,C.blue);
 });
 text(g,'sit a while',72,665,19);text(g,'nothing scheduled',579,665,19);text(g,'watch the water',72,925,19);
 text(g,`${String(home).padStart(3,'0')} / ${cells.length} home`,52,1038,20);
 text(g,(t>=16||t<2)?'all present. well rested.':'your place will be here.',690,1038,20);
}
export const piece=mount(seconds,draw);
