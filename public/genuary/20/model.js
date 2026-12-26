// CC0. Every occupied cell of the complete Noun becomes one colored character.
import {wrap,ease,mix} from '../17/studio.js';
export const seconds=20,nounDay=20;
const grid=globalThis.OfficeNoun.forDay(nounDay).grid;
const colors=[...new Set(grid.flat().filter(Boolean))];
export const glyphs=grid.flatMap((row,y)=>row.flatMap((color,x)=>color?[{x,y,color,char:['#','+','o','x',':','=','*'][colors.indexOf(color)%7]}]:[]));
// A bright erroneous question mark in the screen, away from the silhouette edge.
export const mistake=glyphs.findIndex(g=>g.x===16&&g.y===12);
export const rows=[...new Set(glyphs.map(g=>g.y))];
export const rowDuration=10.8/rows.length,returnDuration=.115;
export function state(time){
 const t=wrap(time,seconds),progress=Math.max(0,t-.6)/rowDuration;
 const rowIndex=Math.min(rows.length-1,Math.floor(progress)),row=rows[rowIndex];
 const current=glyphs.filter(g=>g.y===row),prior=glyphs.findIndex(g=>g.y===row);
 const phase=Math.min(1,(progress-rowIndex)*rowDuration/(rowDuration-returnDuration));
 const complete=t>=11.4,count=complete?glyphs.length:prior+Math.min(current.length,Math.floor(phase*current.length));
 const returning=!complete&&phase>=1;
 const last=current.at(-1),next=glyphs.find(g=>g.y===row+1)||last;
 let cursor=returning?{x:mix(last.x,next.x,ease(((progress-rowIndex)*rowDuration-(rowDuration-returnDuration))/returnDuration)),y:row}:glyphs[Math.min(count,glyphs.length-1)];
 const bad=glyphs[mistake],end=glyphs.at(-1);
 if(complete){const k=ease((t-11.8)/1.2);cursor={x:mix(end.x,bad.x,k),y:mix(end.y,bad.y,k)};}
 const reset=ease((t-18)/2),feed=(rowIndex+ease(((progress-rowIndex)*rowDuration-(rowDuration-returnDuration))/returnDuration))*1.7;
 return {t,count,cursor,returning,carriage:mix((16-cursor.x)*5,55,reset),feed:Math.min(44.2,feed)*(1-reset),
  wrong:count>mistake&&t<14.3,paint:ease((t-13.2)/.7),corrected:t>=14.3,
  fade:1-reset,stroke:!complete&&!returning&&t>.6?Math.sin((phase*current.length%1)*Math.PI):t>=14.2&&t<14.4?Math.sin((t-14.2)/.2*Math.PI):0};
}
