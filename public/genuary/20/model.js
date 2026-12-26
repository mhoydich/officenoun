// Original memory transcription, CC0. The source is the entire Office Noun grid.
import {wrap,ease} from '../17/studio.js';
export const seconds=20;
export const nounDay=20;
const grid=globalThis.OfficeNoun.forDay(nounDay).grid;
const colors=[...new Set(grid.flat().filter(Boolean))];
export const glyphs=grid.flatMap((row,y)=>row.flatMap((color,x)=>color?[{x,y,color,char:['#','+','o','x',':','=','*'][colors.indexOf(color)%7]}]:[]));
export const mistake=Math.floor(glyphs.length*.61);
export function state(time){const t=wrap(time,seconds),count=Math.min(glyphs.length,Math.floor(Math.max(0,t-.6)/10.8*glyphs.length));
 const end=glyphs[glyphs.length-1],bad=glyphs[mistake];
 let cursor=glyphs[Math.min(count,glyphs.length-1)];
 if(t>=11.4&&t<13){const k=ease((t-11.4)/1.6);cursor={x:end.x+(bad.x-end.x)*k,y:end.y+(bad.y-end.y)*k};}
 if(t>=13&&t<14.3)cursor=bad;
 if(t>=14.3){const k=ease((t-14.3)/1.2);cursor={x:bad.x+(31-bad.x)*k,y:bad.y+(31-bad.y)*k};}
 const fade=1-ease((t-18)/2);
 return {t,count,cursor:{x:cursor.x,y:cursor.y},wrong:count>mistake&&t<13.8,corrected:t>=13.8,fade,stamp:ease((t-15.2)/.8)*fade,stroke:Math.sin((Math.max(0,t-.6)/10.8*glyphs.length)%1*Math.PI)};
}
