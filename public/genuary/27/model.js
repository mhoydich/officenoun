import {wrap,ease} from '../off-common.js';
export const seconds=18;
export function pixels(grid){return grid.flatMap((row,y)=>row.flatMap((color,x)=>color?[{x,y,color,id:y*32+x}]:[]));}
export function pose(pixel,index,t){
 t=wrap(t,seconds);
 const delay=(pixel.id%17)*.035;
 const away=ease((t-2-delay)/2.8)*(1-ease((t-12-delay)/3.1));
 const group=index%3, slot=Math.floor(index/3), col=slot%20,row=Math.floor(slot/20);
 const home={x:348+pixel.x*12,y:202+pixel.y*12};
 const dest=[{x:75+col*22,y:690+row*26},{x:580+col*21,y:700+row*26},{x:105+col*43,y:950+row*13}][group];
 const rest=ease((t-5)/1.4)*(1-ease((t-11)/1.2));
 return {x:home.x+(dest.x-home.x)*away,y:home.y+(dest.y-home.y)*away-75*Math.sin(Math.PI*away),angle:group===1?rest*Math.PI/2:0,away,group,home};
}
