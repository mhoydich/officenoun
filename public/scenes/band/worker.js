import {sound} from './score.js';
self.onmessage=({data:rate})=>{try{const {left,right}=sound(rate);self.postMessage({left,right},[left.buffer,right.buffer]);}catch(error){self.postMessage({error:error.message});}};
