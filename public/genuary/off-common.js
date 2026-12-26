// Original Genuary studies by Astra. CC0 1.0 Universal.
export const C = {navy:'#13204d',deep:'#0b1533',cream:'#ffeecb',sun:'#ffb81f',coral:'#ff5f3f',mint:'#79d3bd',blue:'#33488f',pink:'#ff9fb0',violet:'#b79bff'};
export const wrap = (t, seconds) => ((Number.isFinite(t) ? t % seconds : 0) + seconds) % seconds;
export const ease = x => { x=Math.max(0,Math.min(1,x)); return x*x*x*(x*(x*6-15)+10); };
export function rect(g,x,y,w,h,color){g.fillStyle=color;g.fillRect(x,y,w,h);}
export function circle(g,x,y,r,color){g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();}
export function text(g,s,x,y,size=20,color=C.navy){g.fillStyle=color;g.font=`500 ${size}px Jost, sans-serif`;g.fillText(s,x,y);}
export function noun(g,grid,x,y,size){grid.forEach((r,j)=>r.forEach((c,i)=>{if(c)rect(g,x+i*size,y+j*size,size,size,c);}));}
export function mount(seconds, render, audioFactory){
 const canvas=document.querySelector('canvas'), g=canvas.getContext('2d');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'), button=document.querySelector('#still');
 let still=reduced.matches, manual=false, time=0, previous=performance.now(), transport=null, busy=false;
 const draw=t=>{g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;render(g,wrap(t,seconds),false);};
 window.piece={seconds,draw(t){manual=true;draw(t);}};
 const label=()=>{button.textContent=still?'move':'still';button.setAttribute('aria-pressed',String(still));};
 button.onclick=()=>{manual=false;still=!still;previous=performance.now();if(still)transport?.pause();label();};
 reduced.addEventListener('change',()=>{still=reduced.matches;if(still)transport?.pause();label();});
 const play=document.querySelector('#sound');
 if(play)play.onclick=async()=>{if(busy)return;busy=true;try{
   transport ??= await audioFactory();
   if(transport.playing){time=transport.time();transport.pause();play.textContent='play tune';}
   else{await transport.play(time);manual=false;play.textContent='pause tune';}
 }catch{play.textContent='sound unavailable · retry';}finally{busy=false;}};
 function frame(now){
   const delta=Math.min(.1,(now-previous)/1000);previous=now;
   if(!manual && !document.hidden){
     if(transport?.playing)time=transport.time();else if(!still && !audioFactory)time+=delta;
     render(g,wrap(time,seconds),still,Boolean(transport?.playing));
   }
   if(play && transport && !transport.playing)play.textContent='play tune';
   requestAnimationFrame(frame);
 }
 document.fonts.ready.then(()=>{if(!manual)render(g,wrap(time,seconds),still,Boolean(transport?.playing));});
 label();render(g,0,still,false);requestAnimationFrame(frame);
 return window.piece;
}
