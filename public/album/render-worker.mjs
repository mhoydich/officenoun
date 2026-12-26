import {TRACKS,render} from './score.mjs';
self.onmessage=({data:{id,request}})=>{
  try { const result=render(TRACKS.find(t=>t.id===id)); self.postMessage({request,result},result.channels.map(c=>c.buffer)); }
  catch(error) {self.postMessage({request,error:error.message});}
};
