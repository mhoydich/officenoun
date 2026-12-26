import '../../office-traits.js';import '../../office-noun.js';
import {C,rect,circle,text,noun,mount} from '../off-common.js';
import {seconds,validate,landscape,sun} from './model.js';
// Inline copy of sample.json avoids a runtime fetch, including on static hosts.
const lines=validate(JSON.parse(document.querySelector('#sample').textContent));
const grid=OfficeNoun.forDay(19).grid;
const colors=[C.violet,C.blue,C.pink,C.coral,C.sun,C.mint,C.blue,C.navy];
function draw(g,t){
 rect(g,0,0,1080,1080,C.cream);
 text(g,'13 / TOPOGRAPHY OF A SMALL WAVER',52,65,23);text(g,'nearly straight',52,120,48);
 const orb=sun(t);
 // At noon the sun opens like a folded sheet, then quietly becomes whole.
 circle(g,orb.x-72*orb.split,orb.y,72,C.coral);circle(g,orb.x+72*orb.split,orb.y,72,C.sun);
 const rows=landscape(lines,t);
 rows.forEach((row,j)=>{g.fillStyle=colors[j%colors.length];g.beginPath();g.moveTo(0,1080);row.forEach((h,i)=>g.lineTo(i*1080/47,h));g.lineTo(1080,1080);g.closePath();g.fill();});
 // A clear paper overlook leaves every pixel of the pencil-head observer visible.
 rect(g,789,760,235,262,C.cream);noun(g,grid,810,778,6);
 text(g,'a small overlook',808,1004,18);
 text(g,'24 attempts at a straight line',52,982,24,C.cream);
 text(g,'GENERATED SAMPLE / 48 HEIGHTS EACH',52,1023,18,C.cream);
}
export const piece=mount(seconds,draw);
