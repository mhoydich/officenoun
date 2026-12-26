import {wrap,ease} from '../off-common.js';
export const seconds=20;
export function validate(data){if(!['generated sample','recorded lines'].includes(data.kind) || !Array.isArray(data.lines)||data.lines.length<1||data.lines.length>48||data.lines.some(r=>r.length!==48||r.some(v=>!Number.isFinite(v)||Math.abs(v)>1)))throw new TypeError('Expected up to 48 generated or recorded lines of 48 finite normalized heights');return data.lines;}
export function landscape(lines,t){
 const p=wrap(t,seconds)/seconds, swell=Math.sin(Math.PI*p)**4;
 return lines.map((line,j)=>line.map((h,i)=>{
  const x=i/47, ridge=Math.sin(Math.PI*x)**2;
  const mountain=(.5+.5*Math.sin(x*12+j*.23))*.7+.3*Math.cos(x*23-j*.31);
  return 370+j*23+h*(12+100*swell)-swell*ridge*(115+mountain*170)+Math.sin(2*Math.PI*p)*Math.sin(x*9+j*.3)*12;
 }));
}
export function sun(t){const p=wrap(t,seconds)/seconds;return {x:540+100*Math.sin(2*Math.PI*p),y:250-80*Math.sin(Math.PI*p)**2,split:ease((p-.32)/.13)*(1-ease((p-.6)/.16))};}
