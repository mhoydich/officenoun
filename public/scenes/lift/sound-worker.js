import {sound} from './timeline.js';
self.onmessage=({data:rate})=>{const pcm=sound(rate);self.postMessage(pcm,[pcm.left.buffer,pcm.right.buffer]);};
