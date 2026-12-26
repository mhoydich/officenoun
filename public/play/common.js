// Original interface and mechanical sound effects, CC0. No storage or network.
export function el(tag, text, cls) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}
export function noun(day) {
  const person = OfficeNoun.forDay(day), canvas = el('canvas');
  canvas.width = canvas.height = 32;
  canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', person.description);
  const ctx = canvas.getContext('2d');
  person.grid.forEach((row,y)=>row.forEach((color,x)=>{if(color){ctx.fillStyle=color;ctx.fillRect(x,y,1,1);}}));
  return canvas;
}
let context, muted = false;
export function sound() {
  if (muted) return;
  try {
    context ||= new (window.AudioContext || window.webkitAudioContext)();
    context.resume().catch(()=>{});
    // A short, quiet filtered mechanical click, not a musical score.
    const buffer = context.createBuffer(1, Math.floor(context.sampleRate * .085), context.sampleRate);
    const data = buffer.getChannelData(0);
    for(let i=0;i<data.length;i++) data[i]=(Math.random()*2-1)*.045*Math.exp(-i/(data.length/7));
    const source=context.createBufferSource(), filter=context.createBiquadFilter();
    source.buffer=buffer; filter.type='lowpass';filter.frequency.value=950;
    source.connect(filter);filter.connect(context.destination);source.start();
    source.onended=()=>{source.disconnect();filter.disconnect();};
  } catch { /* The game remains playable without audio. */ }
}
export function setupSound() {
  const button=document.querySelector('#sound');
  button.onclick=()=>{muted=!muted;button.textContent=muted?'sound off':'sound on';button.setAttribute('aria-pressed',String(!muted));if(!muted)sound();};
}
