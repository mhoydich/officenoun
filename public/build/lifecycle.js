export function loadFloor(hash,read,decode){
  if(hash)return decode(hash.slice(1));
  try{const value=read();return value?decode(value):null;}catch{return null;}
}
export function saveFloor(state,write,encode){try{write(encode(state));}catch{}}
export function animationLoop(active,draw,request=cb=>requestAnimationFrame(cb),cancel=id=>cancelAnimationFrame(id)){
  let pending=null,last=null;
  function stop(){if(pending!==null)cancel(pending);pending=last=null;}
  function frame(t){pending=null;if(!active()){last=null;return;}draw(last===null?0:(t-last)/1000);last=t;sync();}
  function sync(){if(!active())stop();else if(pending===null)pending=request(frame);}
  return {sync,stop};
}
