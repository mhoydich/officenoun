// CC0. Original block-headed Noun; every occupied cell is a source character.
export const seconds=14;
export const wrap=t=>((t%seconds)+seconds)%seconds;
export function state(t){const phase=wrap(t)/seconds;return {phase,row:Math.floor(phase*28),cursor:phase*28};}
export function runningSource(fn){return Function.prototype.toString.call(fn);}
export function cells(grid){const out=[];grid.forEach((row,y)=>row.forEach((color,x)=>{if(color)out.push({x,y,color});}));return out;}
export const palette={h:'#ffb81f',s:'#ff5f3f',g:'#ff9fb0',e:'#ffeecb',p:'#13204d',b:'#79d3bd',a:'#b79bff'};
export const grid=Array.from({length:28},()=>Array(24).fill(null));
function block(x,y,w,h,color){for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)grid[j][i]=palette[color];}
block(3,1,18,15,'h');block(19,1,2,15,'s');
block(2,7,20,2,'g');
for(const x of [4,13]){block(x,6,8,6,'g');block(x+1,7,5,4,'e');block(x+4,7,2,4,'p');}
block(9,16,7,2,'s');block(5,18,14,9,'b');block(3,19,2,6,'b');block(19,19,2,6,'b');
block(3,25,2,2,'h');block(19,25,2,2,'h');block(11,18,2,7,'a');
