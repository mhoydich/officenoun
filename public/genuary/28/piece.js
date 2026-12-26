import {C,TAU,queueState,ribbon,line} from '../paths-core.js';
import {mount} from '../paths-player.js';
export const seconds=20;
export function draw(ctx,t){
  const s=queueState(t);
  ctx.fillStyle=C.deep;ctx.fillRect(0,0,1080,1080);
  // All visible marks are strokes, including the pot and leaves.
  // Closely spaced contour strands make a ribbon without a filled silhouette.
  for(let j=0;j<25;j++){
    const points=Array.from({length:401},(_,i)=>ribbon(i/400,t,(j-12)*3));
    line(ctx,points,[C.coral,C.pink,C.sun,C.cream,C.violet][Math.floor(j/5)],1.8);
  }
  // Traveling little gaps separate the waiting line; each completes two circuits.
  for(let k=0;k<32;k++){
    const u=(k/32+s.p*2)%1;
    const points=Array.from({length:9},(_,i)=>ribbon(u,t,(i-4)*9));
    line(ctx,points,C.deep,3.2);
  }
  // Plant occupies the quiet pocket above the crossing, never covered by a strand.
  const sway=Math.sin(s.p*TAU)*7;
  line(ctx,[[514,455],[520,485],[560,485],[566,455]],C.coral,3);
  line(ctx,[[510,451],[570,451]],C.coral,3);
  line(ctx,[[540,451],[540+sway,392],[538+sway,348]],C.mint,3);
  for(let j=0;j<5;j++){
    const y=425-j*17,side=j%2?1:-1,x=540+sway*(451-y)/103;
    const reach=28+s.bloom*14;
    const pts=Array.from({length:41},(_,i)=>{const a=i/40*TAU;return[x+side*reach*(1-Math.cos(a))/2,y-18*(1-Math.cos(a))/2+Math.sin(a)*7];});
    line(ctx,pts,C.mint,2.5);
  }
  // In the long pause the plant gets a flower, also drawn only as moving lines.
  if(s.bloom>0){
    for(let j=0;j<8;j++){
      const a=j/8*TAU+s.p*TAU,pts=Array.from({length:41},(_,i)=>{const b=i/40*TAU,r=(10+9*Math.cos(b))*s.bloom;return[538+sway+Math.cos(a)*r-Math.sin(a)*Math.sin(b)*5*s.bloom,342+Math.sin(a)*r+Math.cos(a)*Math.sin(b)*5*s.bloom];});
      line(ctx,pts,C.sun,2);
    }
  }
  // Registration strokes echo a folded sheet, keeping the canvas text-free.
  const drift=Math.sin(s.p*TAU)*6;
  for(const [x,y,sign] of [[74,74,1],[1006,1006,-1]])line(ctx,[[x,y+sign*25],[x,y],[x+sign*(60+drift),y]],C.blue,2);
}
if(typeof document!=='undefined')mount(seconds,draw,12);
