import {writeFile,realpath} from 'node:fs/promises';
import {resolve,dirname,relative,isAbsolute} from 'node:path';
import {fileURLToPath} from 'node:url';
import {TRACKS,render,wav} from '../public/album/score.mjs';
const root=await realpath(fileURLToPath(new URL('../',import.meta.url)));
const [id='lift',name=`public/album/${id}.wav`]=process.argv.slice(2);
const track=TRACKS.find(t=>t.id===id);
if(!track) throw new Error(`choose: ${TRACKS.map(t=>t.id).join(', ')}`);
const target=resolve(root,name),parent=await realpath(dirname(target)),rel=relative(root,parent);
if(rel.startsWith('..')||isAbsolute(rel)||!target.endsWith('.wav'))throw new Error('write a .wav inside this checkout');
const audio=render(track);
// Exclusive creation avoids following a pre-existing file or symlink.
await writeFile(target,wav(audio),{flag:'wx'});
console.log(`${id}: ${audio.duration.toFixed(2)}s; peak ${audio.peak.toFixed(3)}; RMS ${audio.db.toFixed(2)} dBFS → ${relative(root,target)}`);
