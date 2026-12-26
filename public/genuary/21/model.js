// Original geometry and choreography, CC0. Y planes partition an actual hollow solid.
export const seconds = 16;
export const wrap = t => ((t % seconds) + seconds) % seconds;
export const ease = x => { x = Math.max(0, Math.min(1, x)); return x*x*x*(x*(x*6-15)+10); };
export function pose(t, i) {
  const s = wrap(t), out = ease((s-1.2-i*.035)/3), back = ease((s-10-i*.035)/3.4);
  const spread = out*(1-back);
  return {spread, x: ((i%5)-2)*188*spread, y: (Math.floor(i/5)-1.5)*174*spread,
    scale: 180+(54-180)*spread, tilt: .48+spread*.78, turn: -.32+spread*.32};
}
const point = (r,y,a) => [r*Math.cos(a), y, r*Math.sin(a)];
export function makeSlice(i) {
  const lo=-1+i*.1, hi=-1+(i+1)*.1, triangles=[];
  const tri=(a,b,c,kind)=>triangles.push({v:[a,b,c],kind});
  const quad=(a,b,c,d,k)=>{tri(a,b,c,k);tri(a,c,d,k);};
  const radius=y=>.86+.12*(y+1)/2;
  const ring=(y,inner,k)=>{for(let j=0;j<64;j++){
    const a=j*Math.PI/32,b=(j+1)*Math.PI/32;
    quad(point(radius(y),y,a),point(radius(y),y,b),point(inner,y,b),point(inner,y,a),k);
  }};
  for(let j=0;j<64;j++) {
    const a=j*Math.PI/32,b=(j+1)*Math.PI/32;
    quad(point(radius(lo),lo,a),point(radius(lo),lo,b),point(radius(hi),hi,b),point(radius(hi),hi,a),'glaze');
    if(i>0) quad(point(radius(lo)-.14,lo,a),point(radius(hi)-.14,hi,a),point(radius(hi)-.14,hi,b),point(radius(lo)-.14,lo,b),'inside');
  }
  ring(lo,i===0?0:radius(lo)-.14,'cut');
  ring(hi,i===0?0:radius(hi)-.14,i===19?'rim':'cut');
  // Extruded C handle. Its curved profile is split at exactly the same Y planes.
  const h0=Math.max(lo,-.7),h1=Math.min(hi,.8);
  const range=y=>{const d=y-.05;return [.86+Math.sqrt(Math.max(0,.48**2-d*d)),.86+Math.sqrt(Math.max(0,.75**2-d*d))];};
  const cross=y=>{const [a,b]=range(y);return [[a,y,-.14],[b,y,-.14],[b,y,.14],[a,y,.14]];};
  if(h1>h0){
    const cuts=[h0,h1,-.43,.53].filter(y=>y>=h0&&y<=h1).sort((a,b)=>a-b);
    for(let k=0;k<cuts.length-1;k++)for(let n=0;n<4;n++){
      const y=cuts[k]+(cuts[k+1]-cuts[k])*n/4, z=cuts[k]+(cuts[k+1]-cuts[k])*(n+1)/4;
      const a=cross(y),b=cross(z);for(let j=0;j<4;j++)quad(a[j],a[(j+1)%4],b[(j+1)%4],b[j],'handle');
    }
    const a=cross(h0),b=cross(h1);quad(...a,'cut');quad(...b,'cut');
  }
  return {lo,hi,triangles};
}
export const slices=Array.from({length:20},(_,i)=>makeSlice(i));
