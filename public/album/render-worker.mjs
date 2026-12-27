import {TRACKS,render,wav} from './score.mjs';
self.onmessage=({data:{id,request}})=>{
  try { const result=render(TRACKS.find(t=>t.id===id)); const bytes=wav(result);self.postMessage({request,bytes},[bytes.buffer]); }
  catch(error) {self.postMessage({request,error:error.message});}
};
