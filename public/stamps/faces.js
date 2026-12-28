/* Stamp, Office Noun. IDs 0–75 are the original v2 sheet alphabet. */
(function (root) {
"use strict";
const SP={"whole":["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAABRUlEQVR42mNgGAWjAA94tVHiPyF5YtTgk2caaE8ykRsKyOLEqMEFGHFJqNa8/c/AwMCwjd2MgV/vK4OY/wtGZIO9fmegqN/GOgNDzcdL3Awq019ALHr2lZHkELh9dj2Gb5B9xRdswMAXbMBw6e4BnGouc/zDGwIsxFiOK0g/rb0AtxxfsONzBCMlKZhYgBw1RIcAFkNwORKvHMW5ABn8//+f4f///yTLkZUG8PmaVDWUlgN4g5KYYB7UJSELId+jZBlG3JkGnxzZDiA2qCmJBoLOzjNi+58bKIshPnn9YxQ+LjWTzv1iJNsB9CiIBjwREpVyTNY0kBUSZ0IaGGmSDU+LTqBfgwSX5eg0uQ4j2QGmrwtQaGxyNHMALE5hFmELBZoVRITSAEyM1FAgywHoIUBu8FNcDuBLD0OmNqTYAZT4flCEAADBkqAyh+hdwwAAAABJRU5ErkJggg==","data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAABoUlEQVR42uVWPU/DQAy1KwQTSAQJsTNkKUsZYW+q7GWlf4GVMJGO/IbMYUMC2u7hP8BQJLZ2aCq1LO1ipkSn9M53yjVBgrdcel9+z/bZBfjvwLIHiYjySxCxNgKi4Y3LShBplGIt2LEQb+4BujmWq36Yar0Q+S71Xj4wG61CwLmfC0PkuwQAICPQUG3ORi4ExVHEstXMz8sMs4h8l1QEiIHMuE6MNAlVjFeTMX2fn8F6+gmycTUZ07LVpN3XJ1hNxmQidqeK4rJ3corFJCz1CsTk6XozqaJ44MBVJ5WefxweoY6AcfZ3vZkYawKAfI5b4+KvDUGmWqVQtwYAcP38Dj2mWGkrYTxwIB447LoNGlAD2P5heljlai4JRe+oGhVuo/waNjC0qgN3b0u4v9iXzouQ7UHblpk9sSBZkCmyvUGyIOt2zF1i4pXw8gCtCAxvD0vlQdL5Yo3X9gwrIdAOU/a3zvVWBERjqu+t/ifMcsDrz1HMB9HgKNgsyV5/jr8agkpzoKhY5oHKCLTDFNphmhsdBU4+VwsBUa3q+2+HYJv4AQS7PtIocDUwAAAAAElFTkSuQmCC","data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAABsklEQVR42mNgGAVDGfx2m/L/t9uU/5SYwUSJ5djYNHHAv8ef//97/BluyRnWqRgWIouhq6fIAcgGETIYXZ4YRzARazkyMLoXx3BxPyOcf3E/I4PRvTiSzIABRnIcwMDAwPB7jS0KnzXkMG5fyvIykuUAbI6AWcwWxYmi7tey71gdgs9ykh3we40thsXo4Ney7yiOIOQAvOAM69T/Z1inwhIWVvz/pSVOOZh+fHaw4M/nEL3nlBYxMDAwMPz/DzWLnx8SfJ8+wdVjk9N3hIj9Zpjyn3VXDiPRDoAVLKy7cgiGEqP4caILLmyOYCJCI8Nvtyk45f+/tGSgelGM7lLkPE8uwBUFA54IBzwbUlQQ+dk9gouvyRClfkFEj6KYhdxEdbksFZ7PL+5nZDAKoUF7AJfLzyktglvOwMDAoO/4H15YkeJ7osoBZAOu2IsxXLEXw6kWXZ6YeoCovHlJiRMjLWiqdKPwr98pxdCnd+87I83ahHeneKOw2XZcI8sckkJA7953xktKnP/xWfbLQ4s+IUAtQJYDkH1JjDhNQgDdMnIspzgKYJaSazlV0gAllg+KRAgA7oAL4h05E7oAAAAASUVORK5CYII=","data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAABoUlEQVR42mNgGOmAkVQNv92m/Mcnz7orhyQzmch1OcvObDj7v6Yf/UIAPRT+a/oxMF7fRJbvSXbA/y+ecIv/BHmjhsi6rQhDebYzUtUBMIvfPznBwMDAwCAoY4HiCJjl6PLEOISRGMvRDSYEkNUTcgQjsUGObLiQxntGUvTgcwQLsXFFyGJ0y7A5hKRsiGwALEhJSt1IvsbnGPwhwL2NgeGrFyQ+u2sY/iczYAbv3GLGM6xTcViwhXB5glcWajkczCmCWMoI8dz/5F64lPGvLBS5M6xTiSvQ8EmeFfSBsnwYjON+YFWD2/dUKoqN329hULpcg1Pe5Hc2I8FopEVdQC3AQsj3KCClDyPu4dHFNg173KOnI3ILIlhWJKYsQNdLlYIIVgy/u3HiPzHqqFYZEVuiEVMgkZUISalaydFLVBREF25kYGBgYFja789AinoGBjYGqjgA02A6ZUNiAHKokONAFkotR7YUnU/1VvGy2WyM6D4nNl1QtShG9ml04UaKHEFRXYBsOTnBT5XKCDkk6JYL0IOdkuzJQqnPKQUD3h4AAKNLqljEluC0AAAAAElFTkSuQmCC","data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAABUElEQVR42mNgGAWjYBSMggEGjNgEey8q/aeFZcX69xjxOgDZ4qKN3QwMM1QRkhm3Gfr8S4myiJBeZIewoGv+fI2bgVfrK4ah7OyTGRh2yGGIt3s8Ypix+jSK2AwGBgaGJAaGW/OeEjSbhZRg/1m2HxJsjBAPsHU6wOVuNQuhyKnWvMVpTu9Fpf+wUGDBpajPv5Rhxq/TBIMb3ffIYHP1bobbNlPx6mciZEGv5AKGjFBTnPL45IgBTAOdDVnwSWaEmjIwHMlGJMQuR4y4hwG12ncE454kB6BmJVeGIjzZED0aEHpdIRiPXiZ8hQQxYJIPOxyTUyBhhAC2MgAfyNvyk2i12MweXEUxLsDW6UCWg36VH2Ac9NlwaDvgh8FUhh8GU+nnAOQ4pdRiqkUBx4XsgXEAzOKft3wZft7yHZgQgDmCXW3zwEUBJZaPlgMMDAwMAH9YcCkc4mR2AAAAAElFTkSuQmCC","data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAABJ0lEQVR42mNgGAWjYBQMMGAkVcNObZv/6GLuV48wkusApiEdfDu1bf5jCxGKo6Chvo4oQy3X7GNgYGBgOB7ihNDb2ERSdLAQq9By5j0sogoMDMIPUOR2SsTAHe/+Ygkj1RzAwMDA4PZ8MSTYGBlhlhElR7YDsPsaDbxVoCgdEcwFx9OVGI6nK+FWIPwAp9R/JDBg2TC9+hd1cgHO6BB+gDMaYOkCmjYYKUqE2KIBng2R5OobGhlokg1JKlzQPIsnCVDmAOQCiFgLqVoSkgPQS0qiis1T73+S5SAzQXbGQV8bDj0HJE75i0I3/i7AKk5VcOr9z/+wdHDq/c//2s3f/p96//O/96tMOEYWR1ZP8yioZ51A+zYhzDdmguyMpOSI0Vww6gBiAABi+4yQAPJgOQAAAABJRU5ErkJggg==","data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAABpklEQVR42u1WLU/DUBQ9baoGArUilimSrZnATWIxiGYJmW4rSc1+CIYgN34AyVKBmUXOoQrJVINo1RBjkodYXuna149324HhJk3a3r77cc557xb4tz82RXaBbbmsyD97uJOKqVGqni5mwvfOpX1YBHj398aj0H/jX0ujoJG6vz0S+wYzaRQ0EveDzwzkSVpsy2VVUSBpIN3ldPHTefK+MQ3w7mWDV0FBpXQehSuhP+99LbMtl9mWy9i6LbzKfM1q4CTa8abskGXrdjUfVQNs3WZ1CnAm41ItlGrAmYzjQHn+OqZSz/ym5odW1v2efej5/Bb5ZDXAK+bbSj89I3cfhat4vUgLap3AVayseIXKfRSu8PTyHD9fnV9kkokQTKOgUaDk904isN70H1GTu6DoLKg0jL7M47iYUcvEfOvlfpv0q96m2WEEAPOth1HLLE1e+yCSLYKSXHoYqd5G4XSki6AkJ/8RJZMOAwPLrk+OQSpgGBgAgE6/h04fGKFHRoKkAd7x++tbBpFfo2DZ9TEMjLgIKg3kWbBPQy93ax4UAQDA1q+jY3wDjn3ic5nv680AAAAASUVORK5CYII=","data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAABjklEQVR42mNgGAVUAqF6rP/J0cc0WB1GsSWheqz/KbacZa7zf2w0PgeQajEjPsvZNz9h+Okrw4BO/0ney8jAwMCwIj/hPwMDA0NAXgBcH+u61XA2c+lSRrIcgG45AwMDwydrE7j86iescDay5cgA5hBCjmAkxfI3s1GV828PgbPZj+bB2T+tJ8EdAXNsxMQFjGTlAlyWMzAwMHz0XIOwXJ0djpEdAwOw6MIZAv//fvpPz3KDkZmPESMK8Dmi74oBVvEinQt45fBZzsDAwMCCLLFLzwu3k5cxMBTp3YUYwAjR33tRCaIHnxyhrI7Mcb96hHGntg08FK4se0bQAGLUoNuBV8H/v5/+w3DvRSVUNhQwMDD8Z2BggMvjk0PHeEMAFj/wUFiGFC3LsDsYFgU45Qj4nhFXKNAiESInPoJFMbWzJTbL8TqAkCPwpXC3S9uIspygA6gREvgsJ8oB5DqEkMUkOWCnRAyG5e4vlqCrYcCihpFmTbKnT+9hZQ+6NuHwcgAxcToaBaMOGHUAqQAAYUryLHva1a8AAAAASUVORK5CYII=","data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAABFUlEQVR42u1WQQrCMBDclUIu+hO96CMU9BGB+KwG+ogK9RF60Z/opad4aWqbJjFpUlTIQCFh6c5kd7YpQEJCIESDse9jKPkgISJOKsDltD4ispjEk7TAl9i3BQlOyMtKAID2scVccs88JwBMlrDFQkwoVJLGaFoBmhjGqADmZWVrT1B7Z9/2V6YxGxwPO9SV0DbiupjMJyHzCiGE/F5kHpPQ27P99r3umI+fzuMrYFKuoktuipmEqLl7dXuslx/naH65Wdshp+G5WQ1ii+t90AL0Ob3t5Cp0FdB5wOniYEU96ibklODPj+H/CuCUAKfEuI/+RyR7yopacEqAFXVL3Pik3cv1ZBWwEfiQe1cgBmGagiRAxQvnnpKoCHl9lgAAAABJRU5ErkJggg=="]};
const load=src=>{const i=new Image();i.src=src;return i;};
const IMG={};for(const k in SP)IMG[k]=SP[k].map(load);
const allLoaded=()=>Promise.all(Object.values(IMG).flat().map(i=>i.decode?i.decode().catch(()=>null):null));
function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const {LIB,add,petal,carve,fit,ring,rrect,word}=officeCarvings(IMG);
// ===== infinite trays: each generator draws from a seed (or your words), so every stamp is one of a kind and its link rebuilds it =====
function nounsDecode(hex,ctx,cell,ox,oy,pal){const b=[];for(let i=0;i<hex.length;i+=2)b.push(parseInt(hex.substr(i,2),16));const top=b[1],right=b[2],bottom=b[3],left=b[4];let x=left,y=top;for(let i=5;i<b.length;i+=2){let len=b[i];const c=b[i+1];while(len-->0){if(c){ctx.fillStyle=pal[c];ctx.fillRect(ox+x*cell,oy+y*cell,cell+.4,cell+.4);}x++;if(x>=right){x=left;y++;}}}}
function anyNoun(seed){const N=globalThis.NOUNS_ALL;if(!N)return null;const r=mulberry(seed);const pick=a=>a[Math.floor(r()*a.length)];return{body:pick(N.bodies),acc:pick(N.accessories),head:pick(N.heads),gl:pick(N.glasses)};}
function nounName(seed){const n=anyNoun(seed);return n?n.head[0].replace(/-/g," "):"noun";}
const GEN={
 Word(x,e){const g=String(e.g||"1~HELLO"),st=+g[0]||0,txt=g.slice(2).toUpperCase().slice(0,24)||"HELLO";x.textAlign="center";x.textBaseline="middle";
  if(st<3)return word(txt,st)(x,e);
  if(st===3){x.save();x.translate(200,200);x.rotate(-.18);rrect(x,-190,-70,380,140,6);x.lineWidth=10;x.stroke();fit(x,txt,340,110,"900");x.fillText(txt,0,8);x.restore();return;}
  if(st===4){x.beginPath();for(let i=0;i<24;i++){const a=i/24*Math.PI*2,r=i%2?150:188;x.lineTo(200+Math.cos(a)*r,200+Math.sin(a)*r);}x.closePath();x.fill();carve(x,()=>{fit(x,txt,220,70,"900");x.fillText(txt,200,206);});return;}
  if(st===5){fit(x,txt,360,150,"italic 600",'"Bodoni Moda",Georgia,serif');x.fillText(txt,200,196);x.lineWidth=6;x.beginPath();x.moveTo(40,280);x.lineTo(360,280);x.stroke();return;}},
 Bloom(x,e){const r=mulberry(e.g|0);const layers=1+Math.floor(r()*3),shape=Math.floor(r()*4),cx=200,cy=200;
  for(let L=0;L<layers;L++){const n=5+Math.floor(r()*18),len=180-L*42-r()*20,w=10+r()*34,off=r()*Math.PI;
   for(let i=0;i<n;i++){const a=off+i/n*Math.PI*2;if(shape===0)petal(x,cx,cy,a,len,w);else{x.save();x.translate(cx,cy);x.rotate(a);x.beginPath();if(shape===1)x.ellipse(0,-len*.55,w,len*.48,0,0,7);else if(shape===2){x.moveTo(0,0);x.lineTo(w,-len*.7);x.lineTo(0,-len);x.lineTo(-w,-len*.7);x.closePath();}else{x.moveTo(0,0);x.bezierCurveTo(w*1.6,-len*.5,w,-len,0,-len*.82);x.bezierCurveTo(-w,-len,-w*1.6,-len*.5,0,0);}x.fill();x.restore();}}
   if(L<layers-1)carve(x,()=>{x.lineWidth=3+r()*4;x.beginPath();x.arc(cx,cy,len-36-r()*30,0,7);x.stroke();});}
  const cr=26+r()*40,cs=Math.floor(r()*3);carve(x,()=>{x.beginPath();x.arc(cx,cy,cr+10,0,7);x.fill();if(r()<.6){x.lineWidth=3;const n=8+Math.floor(r()*20);for(let i=0;i<n;i++){const a=i/n*Math.PI*2;x.beginPath();x.moveTo(cx+Math.cos(a)*(cr+16),cy+Math.sin(a)*(cr+16));x.lineTo(cx+Math.cos(a)*(cr+70+r()*50),cy+Math.sin(a)*(cr+70+r()*50));x.stroke();}}});
  x.beginPath();x.arc(cx,cy,cr,0,7);x.fill();carve(x,()=>{if(cs===0)for(let i=0;i<40;i++){const a=i*2.4,rr=Math.sqrt(i)*cr/7;x.beginPath();x.arc(cx+Math.cos(a)*rr,cy+Math.sin(a)*rr,2.4,0,7);x.fill();}else if(cs===1){x.lineWidth=3;for(let k=-6;k<=6;k++){x.beginPath();x.moveTo(cx-cr,cy+k*9-cr);x.lineTo(cx+cr,cy+k*9+cr);x.stroke();}}else{x.lineWidth=4;x.beginPath();x.arc(cx,cy,cr*.55,0,7);x.stroke();}});
  if(r()<.4){x.lineWidth=10;x.lineCap="round";x.beginPath();x.moveTo(cx,cy+cr);x.quadraticCurveTo(cx+40,320,cx+10,398);x.stroke();}},
 Rosette(x,e){const r=mulberry(e.g|0),k1=3+Math.floor(r()*9),k2=5+Math.floor(r()*13),R=150+r()*30,amp=10+r()*28,lines=6+Math.floor(r()*14);x.lineWidth=1.6+r()*2.2;
  for(let j=0;j<lines;j++){const rr=R-j*(R*.62/lines),ph=j*.31+r()*.2;x.beginPath();for(let t=0;t<=Math.PI*2+.01;t+=.01){const q=rr+Math.sin(t*k1+ph)*amp*(1-j/lines*.5)+Math.sin(t*k2-ph)*amp*.4;x.lineTo(200+Math.cos(t)*q,200+Math.sin(t)*q);}x.stroke();}
  ring(x,190,6);if(r()<.6){x.beginPath();x.arc(200,200,44+r()*20,0,7);x.fill();carve(x,()=>{x.textAlign="center";x.textBaseline="middle";x.font='italic 600 46px "Bodoni Moda",Georgia,serif';x.fillText("ON",200,204);});}},
 Critter(x,e){const r=mulberry(e.g|0),body=Math.floor(r()*4),bw=110+r()*60,bh=100+r()*70,cy=220;
  x.beginPath();if(body===0)x.arc(200,cy,Math.min(bw,bh)+10,0,7);else if(body===1)x.ellipse(200,cy,bw+20,bh,0,0,7);else if(body===2)x.ellipse(200,cy,bw,bh+30,0,0,7);else{for(let i=0;i<=24;i++){const a=i/24*Math.PI*2,q=1+.12*Math.sin(a*3+r()*6);x.lineTo(200+Math.cos(a)*bw*q,cy+Math.sin(a)*bh*q);}}x.fill();
  const ears=Math.floor(r()*4);for(const s of[-1,1]){x.beginPath();if(ears===0){x.moveTo(200+s*bw*.4,cy-bh*.7);x.lineTo(200+s*bw*.95,cy-bh-50);x.lineTo(200+s*bw*.9,cy-bh*.3);}else if(ears===1)x.arc(200+s*bw*.7,cy-bh*.8,34,0,7);else if(ears===2)x.ellipse(200+s*bw*.5,cy-bh-30,20,60,s*.3,0,7);else{x.ellipse(200+s*(bw+16),cy,26,70,s*.5,0,7);}x.fill();}
  if(r()<.5){x.lineWidth=12;x.lineCap="round";for(const s of[-1,1]){x.beginPath();x.moveTo(200+s*bw*.45,cy+bh*.8);x.lineTo(200+s*bw*.5,392);x.stroke();}}
  const eyes=1+Math.floor(r()*3),es=14+r()*20;carve(x,()=>{for(let i=0;i<eyes;i++){const ex=200+(eyes===1?0:(i/(eyes-1)-.5)*bw*.9);x.beginPath();x.arc(ex,cy-bh*.25,es,0,7);x.fill();}
   x.lineWidth=8;const m=Math.floor(r()*3);x.beginPath();if(m===0)x.arc(200,cy+bh*.1,bw*.35,.3,Math.PI-.3);else if(m===1){x.moveTo(200-bw*.3,cy+bh*.35);x.lineTo(200,cy+bh*.45);x.lineTo(200+bw*.3,cy+bh*.35);}else x.arc(200,cy+bh*.3,14,0,7);x.stroke();
   const spots=Math.floor(r()*6);for(let i=0;i<spots;i++){x.beginPath();x.arc(200+(r()-.5)*bw*1.3,cy+bh*.2+r()*bh*.6,6+r()*12,0,7);x.fill();}});
  for(let i=0;i<eyes;i++){const ex=200+(eyes===1?0:(i/(eyes-1)-.5)*bw*.9);x.beginPath();x.arc(ex+es*.25,cy-bh*.25,es*.45,0,7);x.fill();}},
 Noun(x,e){const n=anyNoun(e.g|0);if(!n){x.font='900 60px "Inter Tight",Arial';x.textAlign="center";x.fillText("NOUN",200,210);return;}
  const c=document.createElement("canvas");c.width=c.height=320;const cx=c.getContext("2d"),pal=globalThis.NOUNS_ALL.palette.map(p=>p?"#"+p.replace("#",""):"");[n.body,n.acc,n.head,n.gl].forEach(t=>nounsDecode(t[1],cx,10,0,0,pal));
  const d=cx.getImageData(0,0,320,320).data,cell=11.5;for(let j=0;j<32;j++)for(let i=0;i<32;i++){const k=((j*10+5)*320+(i*10+5))*4,a=d[k+3]/255;if(a<.1)continue;const lum=(.299*d[k]+.587*d[k+1]+.114*d[k+2])/255;x.globalAlpha=a*(lum<.16?1:lum>.92?.22:.95-lum*.62);x.fillRect(16+i*cell,8+j*cell,cell+.5,cell+.5);}x.globalAlpha=1;},
 Monogram(x,e){const r=mulberry(e.g|0),L="ABCDEFGHIJKLMNOPRSTW",a=L[Math.floor(r()*L.length)],b=L[Math.floor(r()*L.length)],sh=Math.floor(r()*3);x.textAlign="center";x.textBaseline="middle";
  if(sh===0){x.beginPath();x.moveTo(200,20);x.lineTo(370,80);x.lineTo(350,260);x.lineTo(200,385);x.lineTo(50,260);x.lineTo(30,80);x.closePath();x.lineWidth=12;x.stroke();}else if(sh===1){ring(x,184,12);for(let i=0;i<36;i++){const t=i/36*Math.PI*2;x.beginPath();x.arc(200+Math.cos(t)*160,200+Math.sin(t)*160,6,0,7);x.fill();}}else{x.beginPath();for(let i=0;i<16;i++){const t=i/16*Math.PI*2,q=i%2?150:190;x.lineTo(200+Math.cos(t)*q,200+Math.sin(t)*q);}x.closePath();x.lineWidth=10;x.stroke();}
  x.font='italic 600 150px "Bodoni Moda",Georgia,serif';x.fillText(a,150,190);x.fillText(b,250,230);x.lineWidth=5;x.beginPath();x.moveTo(110,300);x.lineTo(290,300);x.stroke();}
};
const GENS=["Word","Bloom","Rosette","Critter","Noun","Monogram"];
GENS.forEach(n=>LIB.push({n:"∞ "+n,tray:"Make",gen:n,draw:(x,e)=>GEN[n](x,e)}));
const BLOCKS = [
  ["Botanical",["Peony","Dahlia","Hibiscus","Bird of paradise","Protea","Magnolia","Iris","Dandelion","Thistle","Ginkgo","Monstera","Posy"]],
  ["Birds",["Hummingbird","Heron","Rooster","Peacock","Swan","Puffin","Flamingo","Swallow","Crow","Goose","Robin","Carrier pigeon"]],
  ["Animals",["Rabbit","Fox","Hedgehog","Bear","Elephant","Tortoise","Squirrel","Fawn","Mouse","Dragonfly","Moth","Sloth"]],
  ["Beach",["Palm","Wave","Pelican","Surfboards","Lifeguard tower","Starfish","Seashell","Crab","Octopus","Whale","Seahorse","Sailboat"]],
  ["Kitchen",["Lemon","Cherries","Strawberry","Artichoke","Coffee","Teapot","Croissant","Pizza","Ramen","Taco","Ice cream","Martini"]],
  ["Party",["Cake","Balloons","Present","Champagne","Clink","Disco ball","Firework","Party hat","Party blower","Party popper","Lantern","Midnight"]],
  ["Sky",["Sun face","Moon face","Shooting star","Saturn","Cloud","Rain","Rainbow","Snowflake","Hot air balloon","Kite","Airplane","Wind"]],
  ["Luck",["Clover","Horseshoe","Dice","Wishbone","Eye","Acorn","Old key","Ladybug","Open hand","Lucky cat","Fortune cookie","Hourglass"]],
  ["Desk",["Desk lamp","Stapler","Scissors","Pencil","Telephone","Typewriter","Tape","Rubber stamp","Envelope","Paper plane","Swivel chair","Mug of pens"]],
  ["Greetings",["Happy birthday","Thank you","Cheers","Congrats","I love you","Hello","XOXO","Good luck","Happy new year","You're invited","Nice work","See you soon"]],
  ["Stations",["El Segundo","Night Mail","The Pier","Print Room","Arcade","Bloom House","Port","The Loom","Last Stop","Lunch","Race Day","After Hours"]]
];
const FIRST = ["Peony","Swallow","Wave","Cherries","Lucky cat","Desk lamp","Hello","El Segundo","After Hours","Hummingbird","Ginkgo","Hibiscus"];

// The preferred order in the drawer can change. The order in LIB can't.
const paths = new Map(), loading = new Map();
for (const [tray,names] of BLOCKS) {
  for (const n of names) LIB.push({
    n, tray, pack: FIRST.includes(n) ? "first" : tray.toLowerCase(),
    draw(x) {
      x.scale(.5,.5);
      x.fill(paths.get(n));
    }
  });
}
root.StampEditions(add,carve);
LIB.push({n:"∞ Butterfly",tray:"Make",gen:"Butterfly",pack:"makers",
  draw(x,e){root.STAMP_MAKERS.Butterfly.draw(x,e.g,{mulberry,carve})}});
LIB.find(s=>s.gen==="Noun").pack="nouns-all";
root.StampVisits.install(LIB,paths,carve);

function packURL(file) {
  return file==="makers" || file==="nouns-all" ? "./"+file+".js" : "./blocks/"+file+".json";
}
function loadPack(file) {
  if(loading.has(file)) return loading.get(file);
  const url=packURL(file);
  const work=url.endsWith(".js") ? new Promise((resolve,reject)=>{
    const script=document.createElement("script");
    script.onload=()=>{
      if (file==="makers" ? root.STAMP_MAKERS?.Butterfly : root.NOUNS_ALL?.bodies) resolve();
      else reject(new Error("Incomplete stamp maker"));
      script.remove();
    };
    script.onerror=()=>{script.remove();reject(new Error("Missing stamp maker"))};
    script.src=url;
    document.head.append(script);
  }) : fetch(url).then(async res=>{
    if(!res.ok) throw new Error("Missing drawer");
    const block=await res.json();
    const names=new Set(LIB.filter(v=>v.pack===file).map(s=>s.block||s.n));
    for(const name of names){
      if(typeof block[name]!=="string" || !block[name].startsWith("M")) throw new Error("Incomplete drawer");
      paths.set(name,new Path2D(block[name]));
    }
  });
  loading.set(file,work.catch(e=>{loading.delete(file);throw e}));
  return loading.get(file);
}
// A portable file has no asset server. Load every path before drawing
// thumbnails, including those used only by the starter sheets.
if(root.StampArchive){
  for(const [name,d] of Object.entries(root.StampArchive))paths.set(name,new Path2D(d));
}
function prepare(items){
  if(root.StampArchive)return Promise.resolve();
  const packs=new Set(items.map(i=>LIB[i].pack).filter(Boolean));
  return Promise.all([...packs].map(loadPack));
}
const index=name=>LIB.findIndex(s=>s.n===name);
const MIX=["El Segundo","Swallow","Peony","Fishing cap","Hello","Knight","Cherries","Wave","Tezzardz","Night watch","Sun","Calendar Noun"].map(index);
const TRAYS=["Mix","Visitors","Froggos","Tezzardz","Buildings","Day trips","Night train","Souvenirs","Stations","Make","Greetings","Botanical","Birds","Shop marks","Chess","Air mail","Beach","Animals","Kitchen","Desk","Party","Sky","Luck","Flowers","Office","Passport","Critters","Nouns","Marks"];
const drawer = tray => tray==="Mix" ? MIX : LIB.flatMap((s,i)=>s.tray===tray?[i]:[]);

// A full-size mask costs 625 KiB. Bound the cache even when shuffling through endless stamps.
const faces = new Map();
function face(k,day,g,reverse=false){
  const key=[k,day,g,reverse].join("|");
  if(faces.has(key)) return faces.get(key);
  const c=document.createElement("canvas");
  c.width=c.height=400;
  const x=c.getContext("2d");
  if(reverse){
    x.fillRect(0,0,400,400);
    x.globalCompositeOperation="destination-out";
    x.drawImage(face(k,day,g),0,0);
  }else{
    LIB[k].draw(x,{d:day||0,g});
  }
  if(faces.size>=44) faces.delete(faces.keys().next().value);
  faces.set(key,c);
  return c;
}
root.StampFaces={LIB,TRAYS,drawer,index,prepare,allLoaded,mulberry,nounName,face,packURL};
})(globalThis);
