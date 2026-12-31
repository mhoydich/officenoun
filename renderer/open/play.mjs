// the show, played on a pretend server with pretend people in it. node play.mjs SECONDS-AFTER-NINE PIECES OUT.ts
import { readFileSync, writeFileSync, existsSync } from 'node:fs'; 
const store=new Map(); globalThis.caches={default:{match:async(r)=>{const x=store.get(r.url);return x?new Response(x):undefined},put:async(r,v)=>{store.set(r.url,await v.text())}}};
const A=await import('../../live-lib/open/live.js'), { shift }=await import('../../live-lib/channel.js');
const here=new URL('../../public/live/',import.meta.url); const get=(n)=>existsSync(new URL(n,here))?readFileSync(new URL(n,here)):null;
const env={ASSETS:{fetch:async(u)=>{const b=get(new URL(u).pathname.replace('/live/','')); return b?new Response(b):new Response('no',{status:404})}}};
const NINE=Date.parse('2027-01-04T09:00:00-08:00')/1000; const N=(m,name,kind,body)=>({id:'m_'+m+name,seq:Math.round(m*10),at:new Date((NINE+m*60)*1000).toISOString(),from:{name,kind},body,parent:null,via:null,hidden:false});
const notes=[N(0,'ana','human','in inbox'),N(.2,'clerk','agent','!in admin'),N(1,'Sam','human','!in my tax return'),N(4,'mo','human','!in a song'),N(9,'night owl','agent','!in fixing a bug'),N(18,'ana','human','done inbox'),N(19,'ana','human','in dishes')];
const HEX=process.env.HEX||'1e269ab4d2cccf377d1e64948af80abbe705740b4aa25a3dc2a9e4daa881bc8b';
globalThis.fetch=async(u)=>{ if(String(u).includes('loom')) return Response.json({messages:notes,ops:[]}); const m=/public\/(\d+)$/.exec(String(u)); if(m){ if(process.env.NONUMBER) throw new Error('no'); return Response.json({round:Number(m[1]),randomness:HEX}); } throw new Error('who? '+u); };
const [,,from,count,out]=process.argv, w0=NINE+Number(from), parts=[]; const real=Date.now; let worst=0,sum=0;
for(let i=0;i<Number(count);i++){ const when=w0+i*6; Date.now=()=>(when+8)*1000; const trip=Math.round((((when-Date.UTC(2026,11,22,12)/1000)%360)+360)%360/6), ticks=Math.floor((when-w0+ ((w0-Date.UTC(2026,11,22,12)/1000)%360))/360)*360*90000; const a=performance.now(); const g=await A.live(env,'https://live.officenoun.pages.dev/x',when,trip,()=>{}); shift(g.body,ticks,1,{cc:{}}); const d=performance.now()-a; worst=Math.max(worst,d); sum+=d; if(!g.ok) console.log(i,'not ok:',g.why); parts.push(Buffer.from(g.body)); }
Date.now=real; writeFileSync(out,Buffer.concat(parts)); console.log(count,'pieces',(Buffer.concat(parts).length/1e6).toFixed(1),'MB, average',(sum/count).toFixed(0),'ms, worst',worst.toFixed(0),'ms');
