// Original geometry and choreography by Astra. CC0.
export const TAU = Math.PI * 2;
export const C = {navy:'#13204d',deep:'#0b1533',cream:'#ffeecb',sun:'#ffb81f',coral:'#ff5f3f',mint:'#79d3bd',blue:'#33488f',pink:'#ff9fb0',violet:'#b79bff'};
export const phase = (t,seconds) => { if (!Number.isFinite(t)) throw new TypeError('Time must be finite'); return ((t % seconds) + seconds) % seconds / seconds; };
export const ease = x => { x=Math.max(0,Math.min(1,x));return x*x*x*(x*(x*6-15)+10); };
export const envelope = (p,a,b,c,d) => ease((p-a)/(b-a))*(1-ease((p-c)/(d-c)));
export const mix = (a,b,t) => a+(b-a)*t;
export function random(seed) {return () => {seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
export function network(seed=18) {
  const rng=random(seed), capital=[760,480];
  const desks=Array.from({length:18},(_,i)=>[130+(i%3)*178+(rng()-.5)*65,170+Math.floor(i/3)*140+(rng()-.5)*45]);
  const straight=desks.map(a=>Array.from({length:41},(_,j)=>a.map((v,k)=>mix(v,capital[k],j/40))));
  let roads=structuredClone(straight);
  // Synchronous attraction at equal progress: neighboring footsteps share a road.
  // Fixed endpoints, local spring tension, and a finite seeded relaxation.
  for(let step=0;step<95;step++) roads=roads.map((road,i)=>road.map((v,j)=>{
    if(j===0||j===40)return [...v];
    let x=0,y=0,w=0;
    for(let k=0;k<roads.length;k++)if(k!==i){const q=roads[k][j],d=Math.hypot(q[0]-v[0],q[1]-v[1]);if(d<105){const f=(1-d/105)**2;x+=q[0]*f;y+=q[1]*f;w+=f;}}
    return v.map((n,k)=>n+.22*((road[j-1][k]+road[j+1][k])/2-n)+(w?.065*((k?y:x)/w-n):0));
  }));
  return {capital,desks,straight,roads};
}
export const kettleState=t=>{const p=phase(t,18);return {p,bundle:envelope(p,.05,.43,.76,.98),tea:envelope(p,.48,.6,.71,.85)};};
export function tileState(t){const p=phase(t,16),slot=Math.min(3,Math.floor(p*4)),u=p*4-slot;return {p,slot,index:[9,26,20,14][slot],open:envelope(u,.08,.38,.63,.94),u};}
export function queueState(t){const p=phase(t,20);return {p,fold:envelope(p,.04,.42,.72,.98),bloom:envelope(p,.44,.57,.7,.88)};}
export function ribbon(s,t,offset=0){const {fold}=queueState(t),a=TAU*s;
  // A straight queue grows two lobes, crossing its own route beside the plant.
  const x=mix(135+810*s,540+350*Math.sin(a),fold);
  const y=mix(540,540-305*Math.sin(2*a),fold);
  const dx=mix(810,350*TAU*Math.cos(a),fold),dy=-610*TAU*Math.cos(2*a)*fold,n=Math.hypot(dx,dy)||1;
  return [x-dy/n*offset,y+dx/n*offset];
}
export function line(ctx,points,color,width=2){ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineJoin='round';ctx.lineCap='round';ctx.stroke();}
export function disk(ctx,x,y,r,color){ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();}
