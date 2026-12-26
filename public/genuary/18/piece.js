import {C,TAU,mix,network,kettleState,line,disk} from '../paths-core.js';
import {mount} from '../paths-player.js';
export const seconds=18;
const map=network();
export function draw(ctx,t){
  // Reset stroke state so the survey ellipses are identical after any seek.
  ctx.lineCap='butt';ctx.lineJoin='miter';
  const {p,bundle,tea}=kettleState(t);
  ctx.fillStyle=C.cream;ctx.fillRect(0,0,1080,1080);
  // Quiet cartographic stippling and survey lines.
  for(let y=68;y<1020;y+=24)for(let x=64;x<1020;x+=24)disk(ctx,x,y,.8,C.blue);
  ctx.globalAlpha=.16;
  for(let i=0;i<7;i++){ctx.beginPath();ctx.ellipse(760,480,100+i*67,75+i*56,-.3,0,TAU);ctx.strokeStyle=C.blue;ctx.lineWidth=1;ctx.stroke();}
  ctx.globalAlpha=1;
  const paths=map.roads.map((road,i)=>road.map((q,j)=>q.map((n,k)=>mix(map.straight[i][j][k],n,bundle))));
  // Shared roads become wider, dark banks with warm route threads.
  paths.forEach(road=>line(ctx,road,C.cream,13+bundle*7));
  paths.forEach(road=>line(ctx,road,C.navy,5+bundle*5));
  paths.forEach((road,i)=>{
    line(ctx,road,[C.coral,C.sun,C.mint][i%3],2.5);
    for(let k=0;k<3;k++){
      const u=((p*2+k/3+i/18)%1)*40,j=Math.floor(u),f=u-j;
      const a=road[j],b=road[Math.min(j+1,40)];
      disk(ctx,mix(a[0],b[0],f),mix(a[1],b[1],f),3,C.cream);
    }
  });
  map.desks.forEach(([x,y],i)=>{
    ctx.fillStyle=C.navy;ctx.fillRect(x-22,y-16,44,32);
    ctx.fillStyle=[C.coral,C.sun,C.mint][i%3];ctx.fillRect(x-15,y-10,30,5);
    line(ctx,[[x-15,y+20],[x+15,y+20]],C.navy,3);
    ctx.fillStyle=C.navy;ctx.font='500 26px Jost, sans-serif';ctx.fillText(String(i+1).padStart(2,'0'),x-9,y+42);
  });
  // The capital grows a generous sun; all roads stay connected beneath it.
  disk(ctx,760,480,61+tea*35,C.sun);
  ctx.strokeStyle=C.navy;ctx.lineWidth=7;ctx.beginPath();ctx.arc(791,482,18,-Math.PI/2,Math.PI/2);ctx.stroke();
  ctx.fillStyle=C.navy;ctx.beginPath();ctx.roundRect(734,452,48,65,10);ctx.fill();
  line(ctx,[[736,478],[717,459],[720,490],[738,500]],C.navy,7);
  line(ctx,[[738,447],[776,447]],C.navy,6);disk(ctx,757,440,5,C.navy);
  for(let i=0;i<3;i++){
    const pts=Array.from({length:40},(_,j)=>[742+i*17+Math.sin(j*.16-p*TAU*2+i)*8*tea,425-j*(.8+tea)]);
    line(ctx,pts,C.coral,2+tea*2);
  }
  // Late-loop toast: a ring of little cups, then everyone goes home.
  ctx.globalAlpha=tea;
  for(let i=0;i<12;i++){const a=i/12*TAU;ctx.save();ctx.translate(760+Math.cos(a)*124,480+Math.sin(a)*124);ctx.rotate(a+Math.PI/2);line(ctx,[[-6,-8],[-6,6],[6,6],[6,-8]],C.navy,3);ctx.restore();}
  ctx.globalAlpha=1;
  ctx.fillStyle=C.navy;ctx.font='500 26px Jost, sans-serif';ctx.fillText('18 / THE KETTLE IS THE CAPITAL',64,64);
  ctx.fillText('DESKS → FOOTSTEPS → ROADS',64,1018);
  line(ctx,[[880,965],[980,965]],C.navy,3);line(ctx,[[880,959],[880,971]],C.navy,2);line(ctx,[[980,959],[980,971]],C.navy,2);
}
if(typeof document!=='undefined')mount(seconds,draw,10.8);
