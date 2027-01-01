// Twelve composed plates, drawn with paper and three spot inks. All artwork is original / CC0.
const PAPER='#ffeecb', NAVY='#13204d';
export function drawItem(c,kind,x,y,s,ink=NAVY) {
  c.save(); c.translate(x,y); c.scale(s/100,s/100); c.strokeStyle=ink;c.fillStyle=ink;c.lineWidth=5;c.lineJoin='round';
  const box=(x,y,w,h)=>c.strokeRect(x,y,w,h);
  const line=(a,b,d,e)=>{c.beginPath();c.moveTo(a,b);c.lineTo(d,e);c.stroke();};
  switch(kind){
    case 'stapler':box(10,73,80,12);c.beginPath();c.moveTo(10,67);c.lineTo(10,38);c.lineTo(80,18);c.lineTo(88,37);c.closePath();c.stroke();break;
    case 'cup':box(12,30,60,55);c.beginPath();c.arc(75,52,18,-Math.PI/2,Math.PI/2);c.stroke();line(5,95,85,95);break;
    case 'plant':box(25,62,50,30);line(50,62,50,16);c.beginPath();c.ellipse(36,32,17,9,.6,0,7);c.ellipse(65,19,17,9,-.6,0,7);c.stroke();break;
    case 'typewriter':box(5,55,90,40);box(20,8,60,47);line(30,25,70,25);for(let i=15;i<90;i+=15){line(i,67,i+5,67);line(i,80,i+5,80);}break;
    case 'staple': line(15,70,15,30);line(15,30,85,30);line(85,30,85,70);break;
    case 'folder':box(10,30,80,55);box(10,15,35,15);line(22,48,77,48);break;
    case 'key':c.beginPath();c.arc(28,30,18,0,Math.PI*2);c.stroke();line(41,43,83,85);line(65,66,77,54);line(77,78,89,66);break;
    case 'pencil':c.beginPath();c.moveTo(15,80);c.lineTo(25,55);c.lineTo(75,5);c.lineTo(90,20);c.lineTo(40,70);c.closePath();c.stroke();line(25,55,40,70);break;
    case 'envelope':box(5,22,90,60);line(5,22,50,59);line(50,59,95,22);break;
    case 'tea bag':box(20,35,55,60);line(47,35,47,5);line(47,5,87,5);box(80,5,15,20);break;
    case 'eraser':c.beginPath();c.moveTo(10,65);c.lineTo(55,15);c.lineTo(90,45);c.lineTo(45,95);c.closePath();c.stroke();line(32,40,68,70);break;
    case 'paper clip':c.beginPath();c.moveTo(65,72);c.lineTo(65,23);c.bezierCurveTo(65,-4,20,-4,20,23);c.lineTo(20,75);c.bezierCurveTo(20,105,80,105,80,75);c.lineTo(80,22);c.stroke();break;
    case 'seed packet':box(15,10,70,85);line(50,80,50,35);c.beginPath();c.ellipse(38,42,15,8,.6,0,7);c.ellipse(62,32,15,8,-.6,0,7);c.stroke();break;
    case 'ribbon':for(const x of [25,75]){c.beginPath();c.arc(x,45,21,0,7);c.stroke();c.beginPath();c.arc(x,45,7,0,7);c.stroke();}line(25,67,75,67);break;
    case 'ruler':box(5,30,90,35);for(let x=15;x<95;x+=10)line(x,30,x,x%20?44:53);break;
    case 'stamp':box(15,65,70,20);box(35,35,30,30);c.beginPath();c.arc(50,25,20,0,7);c.stroke();break;
  } c.restore();
}
export function drawLabel(canvas,m) {
  canvas.width=1060;canvas.height=720;const c=canvas.getContext('2d');c.scale(2,2);
  const accent=['#ff5f3f','#33488f','#79d3bd','#ff9fb0'][Math.floor(m.seed/12)%4], third='#ffb81f', onAccent=accent==='#33488f'?PAPER:NAVY;
  c.fillStyle=PAPER;c.fillRect(0,0,530,360);
  const rect=(x,y,w,h,color=accent)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  const line=(x,y,w,h,color=NAVY)=>rect(x,y,w,h,color);
  const circle=(x,y,r,color=accent)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,7);c.fill();};
  const text=(t,x,y,size=38,color=NAVY,align='left')=>{c.fillStyle=color;c.textAlign=align;c.font=`700 ${size}px Jost, sans-serif`;c.fillText(t,x,y);};
  const title=(x,y,width,size=42,color=NAVY,align='left')=>{
    let lines=[''];c.font=`700 ${size}px Jost, sans-serif`;
    const words=m.title.split(' ').flatMap(w=>{const parts=[];let part='';for(const ch of w){if(c.measureText(part+ch).width>width){parts.push(part);part='';}part+=ch;}if(part)parts.push(part);return parts;});
    for(const w of words){let i=lines.length-1;if(c.measureText((lines[i]+' '+w).trim()).width>width&&lines[i])lines.push(w);else lines[i]=(lines[i]+' '+w).trim();}
    for(const [i,t] of lines.entries())text(t,x,y+i*(size+2),size,color,align);
  };
  const scene=(x,y,s)=>{
    const grid=globalThis.OfficeNoun.forDay(m.day).grid;
    // An offset underprint and a thin trap hold pale pixels against the paper.
    grid.forEach((row,j)=>row.forEach((v,i)=>{if(v){c.fillStyle=accent;c.fillRect(x+i*s/32+1.2,y+j*s/32+.8,s/32+.7,s/32+.7);}}));
    grid.forEach((row,j)=>row.forEach((v,i)=>{if(v){c.fillStyle=NAVY;c.fillRect(x+i*s/32-.5,y+j*s/32-.5,s/32+1,s/32+1);}}));
    // Preserve every occupied pixel and the complete 32×32 silhouette; only remap inks.
    grid.forEach((row,j)=>row.forEach((v,i)=>{if(!v)return;const hex=v.replace('#','');const r=parseInt(hex.slice(0,2),16),g=parseInt(hex.slice(2,4),16),b=parseInt(hex.slice(4,6),16);const lum=(r*299+g*587+b*114)/1000;c.fillStyle=lum<100?NAVY:lum<190?accent:PAPER;c.fillRect(x+i*s/32,y+j*s/32,s/32+.55,s/32+.55);}));
    // A separate work surface keeps the whole Noun unobscured.
    const dx=x+s+9;
    c.strokeStyle=NAVY;c.lineWidth=3;c.beginPath();c.moveTo(x+s*.91,y+s*.68);c.lineTo(dx+5,y+s*.68);c.lineTo(dx+s*.15,y+s*.57);c.stroke();
    drawItem(c,({staple:'stapler','tea bag':'cup','seed packet':'plant',ribbon:'typewriter'})[m.item]||m.item,dx,y+s*.36,s*.38,NAVY);
    line(dx-2,y+s*.79,s*.43,4);line(dx+3,y+s*.79,4,s*.19);line(dx+s*.35,y+s*.79,4,s*.19);
  };
  // Each plate has its own hierarchy, geometry and figure placement.
  switch(m.layout){
    case 0:rect(12,12,506,65);title(265,60,470,42,onAccent,'center');scene(70,103,210);line(25,327,480,5);break;
    case 1:rect(12,12,160,336);title(28,65,135,36,onAccent);scene(192,95,200);break;
    case 2:circle(165,164,140);circle(167,164,129,PAPER);scene(59,64,205);title(353,128,158,35);line(353,245,148,6);break;
    case 3:rect(0,244,530,116,NAVY);scene(90,20,210);title(265,294,475,40,PAPER,'center');break;
    case 4:for(let i=0;i<6;i++)rect(16+i*86,12,35,54);title(25,113,480,43);scene(120,125,205);break;
    case 5:circle(420,65,110,third);rect(15,15,9,330,NAVY);title(42,63,460,44);scene(63,119,210);break;
    case 6:rect(15,15,500,330,accent);rect(28,28,474,304,PAPER);rect(330,28,172,304,third);title(339,80,159,28);scene(40,83,192);break;
    case 7:rect(0,0,530,360,NAVY);rect(16,16,498,328,PAPER);line(16,16,498,10,accent);scene(30,65,210);title(350,106,150,35);line(350,280,140,8,accent);break;
    case 8:circle(118,80,90,third);title(25,59,470,44);scene(135,112,212);line(22,337,486,5,accent);break;
    case 9:rect(0,0,530,360,accent);rect(19,19,492,235,PAPER);scene(99,23,213);title(265,302,480,39,onAccent,'center');break;
    case 10:for(let i=0;i<16;i++)line(15+i*33,12,3,i%2?17:29);title(25,91,480,44);scene(45,112,207);rect(432,120,70,210,third);break;
    case 11:c.save();c.translate(420,180);c.rotate(-.32);rect(-80,-220,160,440,accent);c.restore();title(25,62,460,42);scene(35,112,210);break;
  }
  // A second impression at the trim: slight offset, trapped edges and dot screening.
  c.strokeStyle=accent;c.lineWidth=2;c.strokeRect(6.5,5,517,347);c.strokeStyle=NAVY;c.strokeRect(5,6.5,517,347);
  c.fillStyle=NAVY; c.globalAlpha=.18;
  for(let y=300;y<344;y+=6)for(let x=465;x<516;x+=6){c.beginPath();c.arc(x,y,1,0,7);c.fill();}
  let r=m.seed;for(let i=0;i<3800;i++){r=(Math.imul(r,1664525)+1013904223)>>>0;const x=r%530;r=(Math.imul(r,1664525)+1013904223)>>>0;const y=r%360;c.fillStyle=i%3?PAPER:NAVY;c.globalAlpha=.10;c.fillRect(x,y,.7+(i%3)*.3,.5);}
  c.globalAlpha=1;
  canvas.setAttribute('role','img');canvas.setAttribute('aria-label',`${m.title}: a whole office noun ${m.action}. three printed inks on paper.`);
}
