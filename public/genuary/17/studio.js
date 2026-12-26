// Original drawing utilities by Astra. CC0 1.0.
import '../../office-traits.js';
import '../../office-noun.js';
export const C = {navy:'#13204d',deep:'#0b1533',cream:'#ffeecb',sun:'#ffb81f',coral:'#ff5f3f',mint:'#79d3bd',blue:'#33488f',pink:'#ff9fb0',violet:'#b79bff'};
export const wrap = (t,seconds) => {if (!Number.isFinite(t)) throw new TypeError('Time must be finite'); const phase=t%seconds; const normalized=phase<0?phase+seconds:phase; return normalized===0||normalized===seconds?0:normalized;};
export const ease = x => {x=Math.max(0,Math.min(1,x));return x*x*x*(x*(x*6-15)+10);};
export const mix = (a,b,k) => a+(b-a)*k;
export const bump = (t,a,b,c,d) => ease((t-a)/(b-a))*(1-ease((t-c)/(d-c)));
export function rect(ctx,x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h);}
export function circle(ctx,x,y,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();}
export function line(ctx,points,c,width=2){ctx.strokeStyle=c;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();}
export function text(ctx,s,x,y,size=26,c=C.navy,weight=500){ctx.fillStyle=c;ctx.font=`${weight} ${size}px Jost`;ctx.fillText(s,x,y);}
export function noun(ctx,day,x,y,size){const g=globalThis.OfficeNoun.forDay(day).grid;g.forEach((row,j)=>row.forEach((c,i)=>{if(c)rect(ctx,x+i*size/32,y+j*size/32,size/32,size/32,c);}));}
export async function mount(seconds,paint,stillTime){
  const canvas=document.querySelector('#art'),ctx=canvas.getContext('2d');
  await Promise.all([document.fonts.load('500 24px Jost'),document.fonts.load('700 24px Jost')]);
  const media=matchMedia('(prefers-reduced-motion: reduce)'),button=document.querySelector('#still');
  let stopped=media.matches,filming=false,frame=0,last=stopped?stillTime:0,epoch=performance.now()-last*1000;
  const render=t=>{ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;paint(ctx,wrap(t,seconds));};
  function draw(t){cancelAnimationFrame(frame);filming=true;stopped=true;last=wrap(t,seconds);button.setAttribute('aria-pressed','true');button.textContent='play';render(last);}
  window.piece={seconds,draw};
  function tick(now){if(stopped||filming||document.hidden)return;last=wrap((now-epoch)/1000,seconds);render(last);frame=requestAnimationFrame(tick);}
  function sync(){cancelAnimationFrame(frame);button.setAttribute('aria-pressed',String(stopped));button.textContent=stopped?'play':'still';render(last);if(!stopped&&!filming){epoch=performance.now()-last*1000;frame=requestAnimationFrame(tick);}}
  button.addEventListener('click',()=>{stopped=!stopped;filming=false;sync();});
  media.addEventListener('change',()=>{stopped=media.matches;filming=false;sync();});
  document.addEventListener('visibilitychange',sync);
  sync();
}
