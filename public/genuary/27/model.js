import {wrap,ease,C} from '../off-common.js';
export const seconds=18;
// Preserve every occupied cell; give the complete mouse head a holiday livery.
export function pixels(grid){return grid.flatMap((row,y)=>row.flatMap((color,x)=>color?[{x,y,color:y<20?({'#1f1d29':C.coral,'#807f7e':C.pink,'#62616d':C.violet}[color]||color):color,id:y*32+x}]:[]));}
// A fixed low-discrepancy packing keeps the crowd informal without random state.
const fraction=(n,b)=>{let v=0,f=1;while(n){f/=b;v+=f*(n%b);n=Math.floor(n/b);}return v;};
const loungers=[];
for(let n=0;n<52*16;n++){
 const x=42+n%52*19+fraction(n+1,2)*4,y=719+Math.floor(n/52)*20+fraction(n+1,3)*4;
 if((x<390&&y>758&&y<990)||(x>730&&x<990&&y<950)||(x>700&&y>950))continue;
 loungers.push({x,y,order:fraction(n+1,5)});
}
loungers.sort((a,b)=>a.order-b.order);
const swimmers=[];
for(let n=1;swimmers.length<159&&n<100000;n++){
 const x=52+fraction(n,2)*730,y=478+fraction(n,3)*159;
 if(swimmers.some(p=>Math.abs(x-p.x)<19&&Math.abs(y-p.y)<23))continue;
 swimmers.push({x,y});
}
export function pose(pixel,index,t){
 t=wrap(t,seconds);
 const group=index<12?'chair':index<60?'paddle':index<66?'sleep':index<68?'catch':index===427?'wave':index<268?'lounge':'swim';
 const slot=group==='chair'?index:group==='paddle'?index-12:group==='sleep'?index-60:group==='catch'?index-66:group==='lounge'?index-68:group==='swim'?index-268:0;
 const delay=(pixel.id%17)*.035;
 const away=ease((t-2-delay)/2.8)*(1-ease((t-(group==='wave'?15:12+delay))/(group==='wave' ? .85 : 2.4)));
 const home={x:348+pixel.x*12,y:202+pixel.y*12};
 const beat=2*Math.PI*t/2;
 const destinations={chair:{x:92+slot%4*73,y:788+Math.floor(slot/4)*70},lounge:loungers[slot],swim:{x:swimmers[slot]?.x,y:swimmers[slot]?.y+2*Math.sin(beat)},paddle:{x:58+slot*20,y:688+3*Math.sin(beat+slot*.6)},sleep:{x:790+slot%3*56,y:869+Math.floor(slot/3)*43},catch:{x:735+slot*240,y:984-5*Math.max(0,Math.sin(beat+slot*Math.PI))},wave:{x:954,y:532+4*Math.sin(beat)}};
 const dest=destinations[group],rest=ease((t-5)/1.4)*(1-ease((t-11)/1.2));
 return {x:home.x+(dest.x-home.x)*away,y:home.y+(dest.y-home.y)*away-75*Math.sin(Math.PI*away),angle:group==='sleep'?rest*.15:0,away,group,slot,home};
}
