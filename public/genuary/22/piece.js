// Thermostat / Astra / CC0 1.0
import {C,wrap,rect,circle,line,text,noun,mount,mix} from '../17/studio.js';
import {seconds,state,temperature,command} from './model.js';
export {seconds};
function tint(a,b,k){const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));return '#'+rgb(a).map((v,i)=>Math.round(mix(v,rgb(b)[i],k)).toString(16).padStart(2,'0')).join('');}
function hand(ctx,angle,side,color){ctx.save();ctx.translate(540,478);ctx.rotate(angle);
 // Each hand stays on its own side of the dial; rounded mitten-like office hands.
 const sign=side;line(ctx,[[sign*405,190],[sign*265,100],[sign*176,14]],color,67);
 circle(ctx,sign*172,6,43,color);line(ctx,[[sign*186,-16],[sign*155,-52],[sign*129,-40]],color,24);
 line(ctx,[[sign*184,6],[sign*153,29]],C.navy,3);line(ctx,[[sign*199,23],[sign*167,46]],C.navy,3);
 ctx.restore();}
export function draw(t){return window.piece.draw(t);}
export function paint(ctx,t){t=wrap(t,seconds);ctx.save();const s=state(t),warm=Math.max(0,Math.min(1,(s.room+1)/2)),wall=tint(C.blue,C.coral,warm);
 rect(ctx,0,0,1080,1080,C.deep);rect(ctx,40,40,1000,1000,wall);
 // Architectural room edges answer only the delayed temperature, never the hands.
 line(ctx,[[40,40],[160,170],[920,170],[1040,40]],C.navy,3);line(ctx,[[160,170],[160,752],[40,860]],C.navy,3);line(ctx,[[920,170],[920,752],[1040,860]],C.navy,3);line(ctx,[[160,752],[920,752]],C.navy,3);
 text(ctx,'22',76,116,56,C.cream,700);text(ctx,'it should be warmer by now',582,102,24,C.cream);
 // Concentric echoes make the lag visible as spatial color, too.
 for(let i=7;i>=0;i--)circle(ctx,540,478,183+i*18,tint(C.blue,C.coral,Math.max(0,Math.min(1,(temperature(t-i*.22)+1)/2))));
 circle(ctx,540,487,175,C.navy);circle(ctx,540,478,166,C.cream);
 for(let i=0;i<31;i++){const angle=-Math.PI*.8+i*Math.PI*1.6/30;const p=r=>[540+Math.sin(angle)*r,478-Math.cos(angle)*r];line(ctx,[p(135),p(i%5?142:150)],C.navy,i%5?2:4);}
 circle(ctx,540,478,111,C.navy);circle(ctx,540,478,96,C.deep);
 const dial=s.command*.95;line(ctx,[[540+Math.sin(dial)*65,478-Math.cos(dial)*65],[540+Math.sin(dial)*85,478-Math.cos(dial)*85]],C.sun,8);
 text(ctx,Math.round(70+s.command*8)+'°',494,492,45,C.cream,700);text(ctx,'probably',504,526,17,C.mint);
 hand(ctx,s.hands[0]*.34,-1,C.sun);hand(ctx,-s.hands[1]*.34,1,C.pink);
 // A quiet final pause leaves the last reply time to reach the room.
 rect(ctx,80,852,920,148,C.navy);text(ctx,'asked',108,891,16,C.sun);text(ctx,'felt',108,930,16,C.mint);
 for(const [fn,color,base] of [[command,C.sun,888],[temperature,C.mint,930]]){
  const points=Array.from({length:241},(_,i)=>[200+i*2.5,base-fn(t-6+i/40)*18]);line(ctx,points,color,3);
 }
 noun(ctx,22,846,857,128);
 text(ctx,t>14||t<.5?'let’s give it a moment.':'a reply from a few seconds ago',88,1030,23,C.cream);
 ctx.restore();
}
if(typeof document!=='undefined')mount(seconds,paint,7);
