// Typewriter / Astra / CC0 1.0
import {C,wrap,rect,circle,line,text,mount,mix} from '../17/studio.js';
import {seconds,state,glyphs,mistake} from './model.js';
export {seconds};
export function draw(t){return window.piece.draw(t);}
export function paint(ctx,t){t=wrap(t,seconds);ctx.save();const s=state(t);
 rect(ctx,0,0,1080,1080,C.coral);rect(ctx,24,24,1032,1032,C.deep);
 // The carriage and sheet move together. All 32 rows fit above the machine.
 const px=180+s.carriage,py=73-s.feed,cell=26;
 rect(ctx,px+10,py+12,720,770,C.navy);rect(ctx,px,py,720,770,C.cream);
 const ox=px+74,oy=py+70;
 ctx.globalAlpha=s.fade;
 for(let i=0;i<s.count;i++){const g=glyphs[i],x=ox+(g.x-5)*cell,y=oy+(g.y-6)*cell;
  text(ctx,s.wrong&&i===mistake?'?':g.char,x,y,30,s.wrong&&i===mistake?C.coral:g.color,700);
 }
 // A visible white brush stroke builds a small square; the corrected key lands later.
 const bad=glyphs[mistake],bx=ox+(bad.x-5)*cell,by=oy+(bad.y-6)*cell;
 if(s.paint>0){rect(ctx,bx-1,by-24,26,26*s.paint,'#ffffff');
  if(s.corrected)text(ctx,bad.char,bx,by,30,bad.color,700);
 }
 // One margin notch helps the eye locate the single wrong character during the pause.
 if(t>11.4&&t<14.6){ctx.globalAlpha=s.fade*Math.min(1,(t-11.4)*4,(14.6-t)*4);line(ctx,[[px+22,by-10],[px+44,by-10]],C.coral,4);}
 ctx.globalAlpha=1;
 // Moving platen, return lever, and geared paper-feed knobs.
 const rail=py+780;
 rect(ctx,112,851,856,14,C.blue);rect(ctx,px-24,rail,768,16,C.navy);
 for(const x of [px-25,px+745]){circle(ctx,x,rail+8,22,C.sun);const a=s.feed*.12;line(ctx,[[x-14*Math.cos(a),rail+8-14*Math.sin(a)],[x+14*Math.cos(a),rail+8+14*Math.sin(a)]],C.navy,5);}
 line(ctx,[[px-24,rail],[px-55,rail-28],[px-55,rail-48]],C.cream,8);
 // Open basket: articulated type bars swing toward the paper's lower margin.
 rect(ctx,142,873,796,156,C.blue);rect(ctx,194,878,692,61,C.navy);
 for(let i=0;i<15;i++){
  const active=i===s.count%15&&s.stroke>0,k=active?s.stroke:0,x=310+i*33;
  line(ctx,[[540,938],[mix(x,540,k),mix(888,rail-1,k)]],active?C.sun:C.blue,active?7:4);
 }
 for(let row=0;row<2;row++)for(let col=0;col<15;col++){
  const active=row*15+col===s.count%30&&s.stroke>0;
  const x=224+col*44+row*8,y=961+row*36+(active?s.stroke*5:0);
  circle(ctx,x,y,15,C.deep);circle(ctx,x,y-3,12,active?C.sun:C.cream);
 }
 rect(ctx,403,1022,274,10,C.cream);
 ctx.restore();
}
if(typeof document!=='undefined')mount(seconds,paint,16);
