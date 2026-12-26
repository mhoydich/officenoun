// Typewriter / Astra / CC0 1.0
import {C,wrap,rect,circle,line,text,mount} from '../17/studio.js';
import {seconds,state,glyphs,mistake} from './model.js';
export {seconds};
export function draw(t){return window.piece.draw(t);}
export function paint(ctx,t){t=wrap(t,seconds);ctx.save();const s=state(t);
 rect(ctx,0,0,1080,1080,C.coral);rect(ctx,36,36,1008,1008,C.navy);
 text(ctx,'20',73,116,56,C.sun,700);text(ctx,'department of remembering',592,99,24,C.cream);
 // The full sheet never passes behind the platen. A faint whole memory stays visible.
 rect(ctx,215,145,650,648,C.deep);rect(ctx,201,131,650,648,C.cream);
 text(ctx,'one colleague, from memory',239,177,20,C.navy);
 const ox=270,oy=194,cell=16;
 for(let i=0;i<glyphs.length;i++){const g=glyphs[i],typed=i<s.count;
  ctx.globalAlpha=typed?.17+.83*s.fade:.17;
  text(ctx,s.wrong&&i===mistake?'?':g.char,ox+g.x*cell,oy+g.y*cell,18,g.color,700);
 }
 ctx.globalAlpha=1;
 // Two margin markers locate the carriage without covering any part of the Noun.
 const cy=oy+s.cursor.y*cell,cx=ox+s.cursor.x*cell;
 ctx.globalAlpha=s.fade;line(ctx,[[228,cy-6],[244,cy-6]],C.coral,4);line(ctx,[[cx+4,720],[cx+4,733]],C.coral,3);ctx.globalAlpha=1;
 text(ctx,s.corrected&&t<18?'one small repair.':s.count===glyphs.length&&t<18?'something felt a little off.':'the keys know the way.',239,760,18,C.blue);
 // A deliberately handmade machine, ink ribbon, struck key and carriage rail.
 rect(ctx,151,799,778,18,C.deep);circle(ctx,136,808,27,C.sun);circle(ctx,944,808,27,C.sun);
 rect(ctx,169,823,742,169,C.blue);rect(ctx,199,843,682,128,C.deep);
 for(let row=0;row<3;row++)for(let col=0;col<13;col++){
  const active=(row*13+col)===(s.count%39)&&s.count<glyphs.length&&t>.6;
  const x=229+col*49+(row%2)*12,y=864+row*36+(active?s.stroke*5:0);
  circle(ctx,x,y,13,active?C.sun:C.cream);text(ctx,['F','+','o','x',':','=','*'][(col+row)%7],x-5,y+5,13,C.navy);
 }
 rect(ctx,392,979,296,11,C.cream);
 ctx.globalAlpha=s.stamp;ctx.save();ctx.translate(850,651);ctx.rotate(-.14);circle(ctx,0,0,57,C.mint);text(ctx,'hello',-35,9,28,C.navy,700);ctx.restore();ctx.globalAlpha=1;
 text(ctx,'a little imperfect is still you',72,1025,20,C.cream);
 ctx.restore();
}
if(typeof document!=='undefined')mount(seconds,paint,16);
