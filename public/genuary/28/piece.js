// Original queue drawing by Astra. CC0.
import {C,TAU,queueState,ribbon,line} from '../paths-core.js';
import {mount} from '../paths-player.js';
export const seconds=20;
export const strandCount=40;
const samples=640;
export function strand(u,t,j){
 const {p,fold}=queueState(t);
 // Each waiting person is a continuous fine line, with an individual gait.
 const step=Math.sin(TAU*(u*5-p*3)+j*.39)*.48*fold;
 return ribbon(u,t,(j-(strandCount-1)/2)*2.15+step);
}
// Find actual crossings as the queue folds, rather than guessing a screen mask.
export function crossings(t){
 if(queueState(t).fold===1)return [.5];
 const pts=Array.from({length:161},(_,i)=>ribbon(i/160,t)),hits=[];
 for(let a=0;a<160;a++)for(let b=a+12;b<160;b++){
  if(a<4&&b>155)continue;
  const p=pts[a],q=pts[b],r=[pts[a+1][0]-p[0],pts[a+1][1]-p[1]],s=[pts[b+1][0]-q[0],pts[b+1][1]-q[1]];
  const cross=(v,w)=>v[0]*w[1]-v[1]*w[0],d=cross(r,s);if(Math.abs(d)<1e-8)continue;
  const v=[q[0]-p[0],q[1]-p[1]],u=cross(v,s)/d,w=cross(v,r)/d;
  if(u>=-1e-9&&u<1&&w>=-1e-9&&w<1){const first=(a+u)/160,last=(b+w)/160,at=Math.abs(first-.5)<Math.abs(last-.5)?first:last;if(!hits.some(h=>Math.abs(h-at)<.04))hits.push(at);}
 }
 return hits;
}
function plant(ctx,s){
 const sway=Math.sin(s.p*TAU)*3,g=s.growth;
 line(ctx,[[508,435],[516,470],[563,470],[571,435]],C.coral,2);
 line(ctx,[[506,430],[573,430]],C.coral,2);
 const top=385-g*15;
 line(ctx,[[539,430],[539+sway,top]],C.mint,1.7);
 for(let j=0;j<9;j++){
  const emergence=Math.max(0,Math.min(1,(g*2+3-j))),y=419-j*9,side=j%2?1:-1,x=539+sway*(430-y)/(430-top);
  if(!emergence)continue;
  const length=(19+j*.8)*emergence;
  const points=Array.from({length:40},(_,k)=>{const a=k/39*TAU;return[x+side*length*(1-Math.cos(a))/2,y-9*(1-Math.cos(a))/2+Math.sin(a)*4*emergence];});
  line(ctx,points,C.mint,1.4);
 }
 for(let j=0;j<5;j++)line(ctx,[[520+j*8,443],[523+j*7,462]],C.coral,.7);
}
export function draw(ctx,t){
 const s=queueState(t);ctx.fillStyle=C.deep;ctx.fillRect(0,0,1080,1080);
 const colors=[C.cream,C.sun,C.pink,C.coral,C.violet,C.mint];
 const drawStrands=(from,to)=>{
  const n=Math.max(2,Math.ceil((to-from)*samples));
  for(let j=0;j<strandCount;j++)line(ctx,Array.from({length:n+1},(_,i)=>strand(from+(to-from)*i/n,t,j)),colors[Math.floor(j/7)],.85);
 };
 drawStrands(0,1);
 for(const u of crossings(t)){
  // An opaque deck replaces the lower threads; the upper threads are redrawn.
  // Length is measured along the path so changing fold speed cannot expose a seam.
  let lo=u,hi=u,length=0,prev=ribbon(u,t);
  while(lo>0&&length<82){lo=Math.max(0,lo-1/samples);const q=ribbon(lo,t);length+=Math.hypot(q[0]-prev[0],q[1]-prev[1]);prev=q;}
  length=0;prev=ribbon(u,t);
  while(hi<1&&length<82){hi=Math.min(1,hi+1/samples);const q=ribbon(hi,t);length+=Math.hypot(q[0]-prev[0],q[1]-prev[1]);prev=q;}
  // Flat ends sit exactly on the existing threads, without round-cap erasure.
  const n=Math.ceil((hi-lo)*samples),edge=Array.from({length:n+1},(_,i)=>lo+(hi-lo)*i/n);
  ctx.beginPath();[...edge.map(v=>ribbon(v,t,-44)),...edge.toReversed().map(v=>ribbon(v,t,44))].forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=C.deep;ctx.fill();
  drawStrands(lo,hi);
 }
 ctx.save();ctx.translate(0,-90);plant(ctx,s);ctx.restore();
}
if(typeof document!=='undefined')mount(seconds,draw,12);
