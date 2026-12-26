// CC0. F → F[+F]F[-F]F; bracketed turtle branches, four generations.
import {wrap,ease,bump,mix} from './studio.js';
export const seconds=18;
export function lsystem(generations=4){let word='F';for(let i=0;i<generations;i++)word=word.replaceAll('F','F[+F]F[-F]F');return word;}
export function branches(){let x=300,y=712,a=-Math.PI/2,depth=0;const stack=[],out=[];for(const ch of lsystem()){
 if(ch==='F'){const len=5.3/(1+depth*.17),end=[x+Math.cos(a)*len,y+Math.sin(a)*len];out.push({from:[x,y],to:end,depth,index:out.length});[x,y]=end;}
 if(ch==='+')a+=.53;if(ch==='-')a-=.53;
 if(ch==='['){stack.push([x,y,a,depth]);depth++;}if(ch===']')[x,y,a,depth]=stack.pop();
}return out.map(b=>({...b,from:[300+(b.from[0]-300)*1.8,b.from[1]],to:[300+(b.to[0]-300)*1.8,b.to[1]]}));}
export const tree=branches();
export function state(t){t=wrap(t,seconds);return {growth:bump(t,0,5,15,18),learn:bump(t,4,10,13,18),bloom:bump(t,9,12,14,17),breath:Math.sin(2*Math.PI*t/seconds)};}
export function segment(branch,s){const snap=v=>Math.round(v/14)*14;return {from:branch.from.map(v=>mix(v,snap(v),s.learn)),to:branch.to.map(v=>mix(v,snap(v),s.learn)),amount:ease((s.growth-branch.index/tree.length)*18)};}
