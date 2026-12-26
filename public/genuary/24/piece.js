import {C,TAU,tileState,line,mix} from '../paths-core.js';
import {mount} from '../paths-player.js';
export const seconds=16;
export function draw(ctx,t){
  const s=tileState(t),size=142,gap=10,origin=89;
  ctx.fillStyle=C.deep;ctx.fillRect(0,0,1080,1080);
  ctx.fillStyle=C.cream;ctx.font='500 15px Jost, sans-serif';ctx.fillText('24 / CEILING DEPARTMENT',89,57);
  for(let i=0;i<36;i++){
    const x=origin+i%6*152,y=origin+Math.floor(i/6)*152,active=i===s.index,o=active?s.open:0;
    ctx.fillStyle=C.blue;ctx.fillRect(x+3,y+4,size,size);
    ctx.fillStyle=C.cream;ctx.fillRect(x,y,size,size);
    // Perforations remain registered to the strict ceiling grid.
    ctx.fillStyle=C.navy;
    for(let r=0;r<7;r++)for(let c=0;c<7;c++){ctx.globalAlpha=.17;ctx.fillRect(x+20+c*17,y+20+r*17,2,2);}
    ctx.globalAlpha=1;
    if(!active||o===0)continue;
    ctx.save();ctx.beginPath();ctx.rect(x,y,size,size);ctx.clip();
    ctx.fillStyle=C.deep;ctx.fillRect(x,y,size,size);
    ctx.save();ctx.translate(x+71,y+71);
    // One square discovers a depth the building does not have.
    for(let k=16;k>=0;k--){
      const scale=(k+1)/17,side=142*scale;
      ctx.save();ctx.rotate(o*Math.sin(s.u*TAU+k*.14)*.65);
      ctx.fillStyle=[C.coral,C.sun,C.pink,C.violet,C.mint,C.navy][(k+s.slot)%6];
      ctx.fillRect(-side/2+o*Math.sin(k*.25)*14,-side/2,side,side);ctx.restore();
    }
    ctx.restore();
    // A hinged tile reveals the corridor; it closes flush, without a jump.
    ctx.fillStyle=C.cream;ctx.fillRect(x,y,size*(1-o),size);
    if(o>.01){line(ctx,[[x+size*(1-o),y],[x+size*(1-o),y+size]],C.sun,3);}
    ctx.restore();
  }
  // Final offender turns its tunnel into a miniature sunset before closing.
  if(s.slot===3&&s.open>0){
    const x=origin+s.index%6*152,y=origin+Math.floor(s.index/6)*152;
    ctx.save();ctx.beginPath();ctx.rect(x,y,size,size);ctx.clip();ctx.globalAlpha=s.open;
    for(let k=0;k<9;k++){const r=9+k*6;ctx.beginPath();ctx.arc(x+71,y+71,r,Math.PI,TAU);ctx.strokeStyle=k%2?C.sun:C.coral;ctx.lineWidth=3;ctx.stroke();}
    ctx.restore();
  }
  ctx.fillStyle=C.cream;ctx.font='500 15px Jost, sans-serif';ctx.fillText('36 TILES / ONE PRIVATE THOUGHT',89,1040);
}
if(typeof document!=='undefined')mount(seconds,draw,9.8);
