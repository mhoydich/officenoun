// CC0. Two mirrored journeys close the loop without a cut or teleport.
export const seconds=20;
export const wrap=t=>((t%seconds)+seconds)%seconds;
export const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
export function route(trips){
  const leg=Math.floor(trips),p=trips-leg;
  return {x:180+720*(leg%2?1-smooth(p):smooth(p))};
}
export function state(t){
  const phase=wrap(t)/seconds,half=Math.floor(phase*2),local=phase*2-half;
  const progress=Math.min(1,local/.9),courier=half*7+progress*7,snail=half+smooth(progress);
  return {phase,progress,courier,snail,trip:Math.min(6,Math.floor(progress*7)),
    personX:route(courier).x,snailX:180+720*(half?1-smooth(progress):smooth(progress)),
    direction:(half+Math.min(6,Math.floor(progress*7)))%2?-1:1,
    snailDirection:half?-1:1,facing:(half?-1:1)*Math.cos(Math.PI*smooth((local-.9)/.1)),
    daylight:(1+Math.cos(2*Math.PI*phase))/2};
}
