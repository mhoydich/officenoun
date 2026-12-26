// Desk / Astra / CC0 1.0
import {C,wrap,rect,circle,line,text,noun,mount,mix} from './studio.js';
import {seconds,state,tree,segment} from './model.js';
export {seconds};
export function draw(t){return window.piece.draw(t);}
export function paint(ctx,t){t=wrap(t,seconds);ctx.save();
 const s=state(t);rect(ctx,0,0,1080,1080,C.cream);
 rect(ctx,50,48,980,860,C.navy);rect(ctx,68,66,944,824,C.deep);
 text(ctx,'17',92,135,56,C.sun,700);text(ctx,'a shared surface',720,124,24,C.cream);
 // A desk seen straight on; two equal systems, one continuous tabletop.
 circle(ctx,299,418,225,C.navy);rect(ctx,526,232,442,474,C.navy);
 text(ctx,'I. grow',120,203,21,C.mint);text(ctx,'II. calculate',566,203,21,C.violet);
 // Spreadsheet coordinates bend into a botanical field as the plant squares itself.
 for(let row=0;row<10;row++)for(let col=0;col<8;col++){
  const x=555+col*48,y=262+row*40,phase=row*.7+col*.8;
  const dx=s.learn*Math.sin(phase)*18,dy=s.learn*Math.cos(phase)*16;
  ctx.save();ctx.translate(x+dx,y+dy);ctx.rotate(s.learn*Math.sin(phase)*.5);
  ctx.strokeStyle=C.blue;ctx.lineWidth=1;ctx.strokeRect(-17,-14,37,30);
  if(s.learn>.01){ctx.fillStyle=(row+col)%3?C.mint:C.sun;ctx.beginPath();ctx.ellipse(0,0,3+12*s.learn,2+5*s.learn,-.6,0,Math.PI*2);ctx.fill();}
  ctx.globalAlpha=1-s.learn;text(ctx,String((row+1)*(col+1)).padStart(2,'0'),-10,6,14,C.cream);ctx.restore();
 }
 // All F segments retain their turtle parent; each gradually acquires grid coordinates.
 for(const b of tree){const p=segment(b,s);if(p.amount<=0)continue;const end=p.to.map((v,i)=>mix(p.from[i],v,p.amount));line(ctx,[p.from,end],b.depth>1?C.mint:C.sun,Math.max(1.4,5-b.depth));
  if(b.depth>=3&&b.index%3===0){ctx.save();ctx.translate(...end);ctx.rotate(-.6*(1-s.learn));ctx.fillStyle=b.index%2?C.mint:C.violet;ctx.beginPath();ctx.ellipse(0,0,7*p.amount,3*p.amount,0,0,7);ctx.fill();ctx.restore();}
 }
 // The midpoint surprise: formulas cross the gutter and bloom into shared cells.
 for(let i=0;i<9;i++){const x=400+i*29,y=380+Math.sin(i*.7)*68;ctx.globalAlpha=s.bloom;circle(ctx,x,y,12,C.coral);text(ctx,i%2?'F':'=',x-6,y+6,17,C.cream,700);}ctx.globalAlpha=1;
 rect(ctx,239,710,122,91,C.coral);rect(ctx,227,703,146,17,C.sun);
 for(let i=0;i<5;i++)line(ctx,[[256+i*20,731],[262+i*17,783]],C.pink,3);
 rect(ctx,86,806,908,22,C.cream);rect(ctx,112,828,26,62,C.blue);rect(ctx,940,828,26,62,C.blue);
 text(ctx,s.bloom>.8?'= room for another leaf':'F [ + F ] F [ − F ] F',490,766,25,C.cream);
 // Whole Day 17 Noun on its own uncrowded floor, never under furniture.
 noun(ctx,17,65,916,128);text(ctx,'same desk, new habits',238,980,33,C.navy,700);
 for(let i=0;i<18;i++)rect(ctx,744+i*13,977,6,6,i+.5<s.growth*18?C.coral:C.blue);
 ctx.restore();
}
if(typeof document!=='undefined')mount(seconds,paint,11);
