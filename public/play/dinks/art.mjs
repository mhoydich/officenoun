// An original pickle trait, encoded for the office renderer. No shared pool edits.
export function pickleTrait(){
 const pixels=[];
 for(let y=0;y<18;y++)for(let x=0;x<17;x++){
  const edge=(x-8)**2/44+(y-8.5)**2/78;
  pixels.push(edge>1?0:edge>.70?1:(x*7+y*11)%17<3?3:2);
 }
 const bytes=[0,2,24,20,7];
 for(let i=0;i<pixels.length;){let j=i+1;while(j<pixels.length&&pixels[j]===pixels[i]&&j-i<255)j++;bytes.push(j-i,pixels[i]);i=j;}
 return {filename:'head-kitchen-pickle',label:'pickle head',data:'0x'+bytes.map(n=>n.toString(16).padStart(2,'0')).join('')};
}
export function makeNouns(office,traits){
 const player=office.forDay(31),saved=globalThis.OFFICE_TRAITS;
 try{
  // Reserve a tiny local palette and remap only our original trait to it.
  const palette=[...traits.palette,'285943','79d3bd','ffb81f'];
  const trait=pickleTrait(),bytes=trait.data.slice(2).match(/../g).map(h=>parseInt(h,16));
  for(let i=6;i<bytes.length;i+=2)if(bytes[i])bytes[i]=traits.palette.length+bytes[i]-1;
  trait.data='0x'+bytes.map(n=>n.toString(16).padStart(2,'0')).join('');
  const heads=[...traits.heads];heads[1]=trait;
  globalThis.OFFICE_TRAITS={...traits,palette,heads};
  return {player,pickle:office.forDay(42)};
 }finally{globalThis.OFFICE_TRAITS=saved;}
}
export function drawNoun(ctx,noun,x,y,scale=2){
 noun.grid.forEach((row,j)=>row.forEach((color,i)=>{if(color){ctx.fillStyle='#'+color;ctx.fillRect(Math.round(x)+i*scale,Math.round(y)+j*scale,scale,scale);}}));
}
export function banknote(ctx,ben){
 const w=1200,h=700;ctx.fillStyle='#ff9fb0';ctx.fillRect(0,0,w,h);
 ctx.fillStyle='#13204d';ctx.fillRect(30,30,w-60,h-60);ctx.fillStyle='#ffeecb';ctx.fillRect(42,42,w-84,h-84);
 ctx.fillStyle='#79d3bd';ctx.fillRect(70,70,310,560);
 ctx.strokeStyle='#13204d';ctx.lineWidth=4;
 for(let y=100;y<630;y+=35){ctx.beginPath();ctx.moveTo(70,y);ctx.lineTo(380,y);ctx.stroke();}
 ctx.fillStyle='#79d3bd';ctx.fillRect(80,200,290,290);ctx.imageSmoothingEnabled=false;if(ben?.complete&&ben.naturalWidth)ctx.drawImage(ben,97,215,256,256);
 ctx.fillStyle='#13204d';ctx.font='500 32px Jost, sans-serif';ctx.fillText('bank of the kitchen line',420,120);
 ctx.font='700 170px Jost, sans-serif';ctx.fillText('100',410,310);
 ctx.font='700 58px Jost, sans-serif';ctx.fillText('one hundred dinks',420,390);
 ctx.font='500 30px Jost, sans-serif';ctx.fillText('worth nothing at all',420,455);ctx.fillText('a joke banknote • no cash value',420,560);
 ctx.font='500 25px Jost, sans-serif';ctx.fillText('issued after one very patient rally',420,606);
}
