import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'; const { frames, from } = await import('../../live-lib/open/ts.js');
const all=frames(new Uint8Array(readFileSync('show.aac'))); console.log('frames',all.length,'want',from(300)); const mine=all.slice(1); /* the first one's only the encoder warming up */
const last=mine[mine.length-1]; while(mine.length<from(300)) mine.push(last); mkdirSync('out',{recursive:true}); let t=0;
for(let i=0;i<300;i++){ const b=Buffer.concat(mine.slice(from(i),from(i+1))); t+=b.length; writeFileSync(`out/s-${String(i).padStart(3,'0')}.aac`,b); } console.log('300 pieces',(t/1e6).toFixed(1),'MB, biggest frame',Math.max(...mine.map(f=>f.length)));
