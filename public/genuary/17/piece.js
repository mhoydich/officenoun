// Desk / Astra / CC0 1.0
import {C,wrap,rect,circle,line,text,noun,mount,mix} from './studio.js';
import {seconds,state,tree,segment} from './model.js';
export {seconds};
export function draw(t){return window.piece.draw(t);}
export function paint(ctx,t){t=wrap(t,seconds);ctx.save();
 const s=state(t);rect(ctx,0,0,1080,1080,C.deep);
 // Two large silhouettes share one quiet desk. No editorial labels.
 rect(ctx,548,115,476,761,C.blue);rect(ctx,534,101,476,761,C.cream);
 for(let row=0;row<7;row++)for(let col=0;col<5;col++){
  const x=571+col*88,y=168+row*100;
  line(ctx,[[550,y+30],[992,y+30]],C.blue,1);
  if(row===0)line(ctx,[[x-20,117],[x-20,846]],C.blue,1);
  const h=s.bloom*(30+8*Math.sin(row+col));
  // The figures remain legible: their ascenders become stems.
  line(ctx,[[x+12,y-19],[x+12,y-19-h]],C.blue,3);
  if(h>0){ctx.save();ctx.translate(x+12,y-19-h);ctx.fillStyle=C.mint;
   for(const side of [-1,1]){ctx.beginPath();ctx.ellipse(side*9*s.bloom,-2,12*s.bloom,5*s.bloom,side*.55,0,Math.PI*2);ctx.fill();}ctx.restore();}
  text(ctx,String((row+1)*(col+1)).padStart(2,'0'),x,y,28,C.navy,700);
 }
 // The grammar becomes Manhattan paths, not merely snapped diagonal branches.
 ctx.save();ctx.translate(-151,-246);ctx.scale(1.52,1.48);
 for(const b of tree){const p=segment(b,{...s,growth:.78+.22*s.growth});if(p.amount<=0)continue;
  const end=p.to.map((v,i)=>mix(p.from[i],v,p.amount));
  const elbow=[mix((p.from[0]+end[0])/2,end[0],s.learn),mix((p.from[1]+end[1])/2,p.from[1],s.learn)];
  line(ctx,[p.from,elbow,end],b.depth>1?C.mint:C.sun,Math.max(1.6,5-b.depth));
  if(b.depth>=3&&b.index%5===0){ctx.save();ctx.translate(...end);ctx.rotate(-.6*(1-s.learn));
   rect(ctx,-5,-3,10*p.amount,6*p.amount,b.index%2?C.mint:C.violet);ctx.restore();}
 }ctx.restore();
 rect(ctx,228,807,153,108,C.coral);rect(ctx,216,799,177,20,C.sun);
 for(let i=0;i<5;i++)line(ctx,[[247+i*24,835],[253+i*21,895]],C.pink,4);
 rect(ctx,34,920,1012,20,C.cream);rect(ctx,68,940,24,140,C.blue);rect(ctx,988,940,24,140,C.blue);
 noun(ctx,17,470,946,128);
 ctx.restore();
}
if(typeof document!=='undefined')mount(seconds,paint,12);
