export const seconds=14;
export const wrap=t=>((t%seconds)+seconds)%seconds;
export function state(t){const phase=wrap(t)/seconds;return {phase,bloom:Math.sin(phase*Math.PI)**4};}
// Function.prototype.toString preserves the actual executable source, including comments.
export function runningSource(fn){return Function.prototype.toString.call(fn);}
export function cells(grid){const out=[];grid.forEach((row,y)=>row.forEach((color,x)=>{if(color)out.push({x,y,color});}));return out;}
