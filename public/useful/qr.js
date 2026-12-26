// Original QR encoder: version 3, level L, byte mode, UTF-8 ECI, mask 0. CC0.
// 55 data codewords + 15 Reed–Solomon codewords; one block.
export function qr(text) {
  const bytes=new TextEncoder().encode(text);
  if(!bytes.length || bytes.length>51) throw Error('use 1–51 utf-8 bytes. a short link works well.');
  const bits=[]; const put=(n,count)=>{for(let i=count-1;i>=0;i--)bits.push((n>>>i)&1);};
  put(7,4); put(26,8); put(4,4); put(bytes.length,8); bytes.forEach(b=>put(b,8));
  put(0,Math.min(4,440-bits.length)); while(bits.length%8)bits.push(0);
  const data=[]; for(let i=0;i<bits.length;i+=8)data.push(bits.slice(i,i+8).reduce((n,b)=>n*2+b,0));
  for(let i=0;data.length<55;i++)data.push(i%2?17:236);
  const mul=(a,b)=>{let r=0;for(;b;b>>=1){if(b&1)r^=a;a<<=1;if(a&256)a^=285;}return r;};
  let poly=[1], root=1;
  for(let i=0;i<15;i++){const p=Array(poly.length+1).fill(0);poly.forEach((v,j)=>{p[j]^=v;p[j+1]^=mul(v,root);});poly=p;root=mul(root,2);}
  const rem=[...data,...Array(15).fill(0)];
  for(let i=0;i<55;i++){const v=rem[i];poly.forEach((p,j)=>rem[i+j]^=mul(p,v));}
  const stream=[...data,...rem.slice(55)].flatMap(n=>Array.from({length:8},(_,i)=>(n>>>(7-i))&1));
  const size=29, m=Array.from({length:size},()=>Array(size).fill(null));
  const set=(x,y,b)=>{if(x>=0&&y>=0&&x<size&&y<size)m[y][x]=Boolean(b);};
  for(const [cx,cy] of [[3,3],[25,3],[3,25]])for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){const d=Math.max(Math.abs(dx),Math.abs(dy));set(cx+dx,cy+dy,d!==2&&d!==4);}
  for(let i=8;i<21;i++){set(i,6,i%2===0);set(6,i,i%2===0);}
  for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)set(22+dx,22+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1);
  let format=8<<10; for(let i=14;i>=10;i--)if((format>>>i)&1)format^=0x537<<(i-10);
  format=((8<<10)|format)^0x5412;
  const f=i=>(format>>>i)&1;
  for(let i=0;i<=5;i++)set(8,i,f(i));set(8,7,f(6));set(8,8,f(7));set(7,8,f(8));
  for(let i=9;i<15;i++)set(14-i,8,f(i));
  for(let i=0;i<8;i++)set(28-i,8,f(i));for(let i=8;i<15;i++)set(8,14+i,f(i));set(8,21,1);
  let index=0, up=true;
  for(let right=28;right>=1;right-=2){if(right===6)right=5;for(let v=0;v<size;v++){const y=up?28-v:v;for(let j=0;j<2;j++){const x=right-j;if(m[y][x]===null)m[y][x]=Boolean((stream[index++]||0)^((x+y)%2===0));}}up=!up;}
  return m;
}
