// Original silent player. CC0. Export drawing suspends playback for capture.
export async function mount(seconds,render,stillTime){
  await document.fonts.load('500 15px Jost');
  const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d');
  const button=document.querySelector('button'),media=matchMedia('(prefers-reduced-motion: reduce)');
  let paused=media.matches,frame=0,time=paused?stillTime:0,last=null;
  const draw=t=>{ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.clearRect(0,0,1080,1080);render(ctx,t);};
  const label=()=>{button.setAttribute('aria-pressed',String(paused));button.textContent=paused?'motion':'still';};
  function tick(now){if(last!==null)time+=(now-last)/1000;last=now;draw(time);frame=requestAnimationFrame(tick);}
  function start(){cancelAnimationFrame(frame);last=null;if(!paused&&!document.hidden)frame=requestAnimationFrame(tick);label();}
  button.addEventListener('click',()=>{paused=!paused;start();});
  media.addEventListener('change',()=>{paused=media.matches;start();});
  document.addEventListener('visibilitychange',start);
  window.piece={seconds,draw(t){cancelAnimationFrame(frame);paused=true;time=t;last=null;label();draw(t);}};
  draw(time);start();
}
