export const COLORS=['#13204d','#0b1533','#ffeecb','#ffb81f','#ff5f3f','#79d3bd','#33488f','#b79bff'];
// Each box: x, height above floor, z, width, height, depth, optional palette index.
const top=[0,.6,0,.85,.12,.65], leg=[0,.28,0,.12,.56,.12];
export const PIECES=[
 ['desk',1,1,[top,leg,[0,.86,-.14,.36,.3,.07,0]]],
 ['chair',1,1,[[0,.35,0,.48,.1,.48],[0,.62,-.2,.48,.5,.08],leg]],
 ['plant',1,1,[[0,.2,0,.35,.4,.35,4],[0,.65,0,.5,.55,.5,5]]],
 ['lift',1,1,[[0,.8,-.35,.9,1.6,.12],[0,.75,-.26,.65,1.4,.08,6],[0,.75,-.2,.025,1.4,.02,2]]],
 ['kettle',1,1,[top,leg,[0,.86,0,.25,.4,.25,2],[.16,.87,0,.12,.1,.1,0]]],
 ['copier',1,1,[[0,.4,0,.65,.8,.6],[0,.84,0,.7,.08,.65,0],[0,.9,0,.4,.04,.35,2]]],
 ['fish tank',1,1,[[0,.25,0,.8,.5,.5],[0,.7,0,.78,.4,.48,5],[.1,.72,.25,.2,.1,.03,4]]],
 ['sofa',2,1,[[.5,.3,0,1.8,.45,.75],[.5,.65,-.3,1.8,.5,.15],[ -.35,.55,0,.16,.45,.75],[1.35,.55,0,.16,.45,.75]]],
 ['window wall',1,1,[[0,.9,-.4,.95,1.8,.08],[0,1,-.34,.75,1.35,.04,5],[0,1,-.3,.04,1.4,.04,2]]],
 ['lamp',1,1,[[0,.05,0,.4,.1,.4],[0,.6,0,.07,1.2,.07,0],[0,1.23,0,.48,.25,.48,3]]],
 ['very long table',3,1,[[1,.6,0,2.8,.12,.7],leg,[2,.28,0,.12,.56,.12]]],
 ['bookcase',1,1,[[0,.7,-.25,.8,1.4,.25],[0,.55,0,.8,.07,.5,2],[0,1,0,.8,.07,.5,2],[.2,.76,0,.12,.35,.3,4]]],
 ['rug',1,1,[[0,.025,0,.96,.05,.96]]],
 ['water cooler',1,1,[[0,.4,0,.4,.8,.4],[0,.96,0,.3,.32,.3,5]]],
 ['meeting table',2,2,[[.5,.6,.5,1.8,.12,1.8],[.5,.28,.5,.2,.56,.2]]],
 ['stool',1,1,[[0,.38,0,.42,.12,.42],leg]],
 ['noticeboard',1,1,[[0,.8,-.25,.9,.9,.1],leg,[-.2,.9,-.18,.23,.3,.02,2],[.2,.7,-.18,.25,.22,.02,3]]],
 ['bin',1,1,[[0,.24,0,.4,.48,.4],[0,.49,0,.43,.04,.43,0]]],
 ['partition',1,1,[[0,.55,-.35,.98,1.1,.1]]],
 ['mail trolley',1,1,[[0,.4,0,.7,.5,.5],[-.25,.1,0,.12,.2,.4,0],[.25,.1,0,.12,.2,.4,0],[0,.7,0,.5,.1,.3,2]]]
].map(([name,w,h,boxes])=>({name,w,h,boxes}));
export function cleanName(value){return Array.from(String(value)).filter(c=>!/[\u0000-\u001f\u007f]/.test(c)).slice(0,24).join('');}
export function cells(p){const {w,h}=PIECES[p.k];const out=[];for(let z=0;z<h;z++)for(let x=0;x<w;x++){const [dx,dz]=[[x,z],[-z,x],[-x,-z],[z,-x]][p.r];out.push([p.x+dx,p.z+dz]);}return out;}
export function fits(items,p,skip=-1){if(!p||!Number.isInteger(p.k)||!PIECES[p.k]||![p.x,p.z,p.r,p.c].every(Number.isInteger)||p.r<0||p.r>3||p.c<0||p.c>7)return false;const used=new Set(items.flatMap((q,i)=>i===skip?[]:cells(q).map(c=>c.join(','))));return cells(p).every(([x,z])=>x>=0&&x<8&&z>=0&&z<8&&!used.has(`${x},${z}`));}
export function valid(s){if(!s||typeof s.name!=='string'||s.name!==cleanName(s.name)||!Array.isArray(s.items)||s.items.length>64||!Array.isArray(s.nouns)||s.nouns.length>30||new Set(s.nouns).size!==s.nouns.length||!s.nouns.every(n=>Number.isInteger(n)&&n>=0&&n<30))return false;return s.items.every(p=>p&&Number.isInteger(p.k)&&PIECES[p.k]&&[p.x,p.z,p.r,p.c].every(Number.isInteger)&&p.r>=0&&p.r<4&&p.c>=0&&p.c<8)&&s.items.every((p,i)=>fits(s.items,p,i));}
export function encode(s){if(!valid(s))throw Error('invalid floor');const name=new TextEncoder().encode(s.name);const bytes=[1,name.length,...name,s.items.length,...s.items.flatMap(p=>[p.x+p.z*8,p.k+p.r*32,p.c]),s.nouns.length,...s.nouns];return btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');}
export function decode(text){if(typeof text!=='string'||text.length>500||!/^[\w-]+$/.test(text))throw Error('invalid link');const b=Uint8Array.from(atob(text.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));let i=0;const take=()=>{if(i>=b.length)throw Error('short link');return b[i++];};if(take()!==1)throw Error('unknown version');const n=take();if(n>96||i+n>b.length)throw Error('name');const name=new TextDecoder('utf-8',{fatal:true}).decode(b.slice(i,i+n));i+=n;const count=take(),items=[];for(let j=0;j<count;j++){const pos=take(),kind=take(),c=take();items.push({x:pos%8,z:Math.floor(pos/8),k:kind%32,r:Math.floor(kind/32),c});}const people=take(),nouns=[];for(let j=0;j<people;j++)nouns.push(take());const s={name,items,nouns};if(i!==b.length||!valid(s)||encode(s)!==text)throw Error('invalid floor');return s;}
export function edit(s,action){const next=structuredClone(s);if(action.type==='name')next.name=cleanName(action.value);if(action.type==='noun'){const i=next.nouns.indexOf(action.id);if(i<0)next.nouns.push(action.id);else next.nouns.splice(i,1);}if(action.type==='place'){if(!fits(next.items,action.p))return s;next.items.push(action.p);}if(action.type==='remove')next.items.splice(action.index,1);if(action.type==='change'){const p={...next.items[action.index],...action.patch};if(!fits(next.items,p,action.index))return s;next.items[action.index]=p;}return valid(next)?next:s;}
export const STARTERS=['first day','plant department','kettle committee','long meeting','quiet corner','paper business'].map((name,j)=>{const layouts=[[[0,1,1],[1,1,2],[4,5,1],[2,6,6],[8,3,0],[12,3,4],[12,4,4],[7,3,5],[9,2,4],[11,7,3],[13,0,4],[0,6,4],[1,6,5]],[[2,1,1],[2,3,1],[2,5,1],[0,3,4],[1,3,5],[9,6,6]],[[4,3,3],[7,1,6],[6,6,1],[13,5,3]],[[10,2,3],[1,2,4],[1,3,4],[1,4,4],[16,6,2]],[[7,2,3],[11,1,1],[9,5,5],[2,6,1],[8,4,0]],[[5,1,1],[19,3,1],[0,4,4],[1,4,5],[17,6,6],[3,7,0]]];return{name,items:layouts[j].map(([k,x,z],i)=>({k,x,z,r:0,c:[5,4,3,7][i%4]})),nouns:[j,j+12,j+24]};});
// Walk on free tiles; chairs are destinations, kettle neighbours are gathering places.
export function route(s,id){const blocked=new Set(s.items.filter(p=>p.k!==1&&p.k!==15&&p.k!==12).flatMap(p=>cells(p).map(c=>c.join(','))));const free=[];for(let z=0;z<8;z++)for(let x=0;x<8;x++)if(!blocked.has(`${x},${z}`))free.push([x,z]);if(!free.length)return[];const start=free[id%free.length],queue=[start],seen=new Map([[start.join(','),null]]);for(let i=0;i<queue.length;i++){const [x,z]=queue[i];for(const q of [[x+1,z],[x-1,z],[x,z+1],[x,z-1]]){const key=q.join(',');if(q.every(v=>v>=0&&v<8)&&!blocked.has(key)&&!seen.has(key)){seen.set(key,[x,z]);queue.push(q);}}}const targets=s.items.flatMap(p=>p.k===1?[[p.x,p.z]]:p.k===4?[[p.x+1,p.z],[p.x-1,p.z],[p.x,p.z+1],[p.x,p.z-1]]:[]).filter(q=>seen.has(q.join(',')));const end=(targets.length?targets:queue)[id%(targets.length||queue.length)];const path=[];let q=end;while(q){path.unshift(q);q=seen.get(q.join(','));}return path;}
export function pose(path,t,id=0){if(!path.length)return null;const duration=path.length-1,cycle=duration*2+8,u=((Math.max(0,t)*.55+id)%cycle);let d=u<duration?u:u<duration+4?duration:u<duration*2+4?duration*2+4-u:0;const a=Math.floor(d),b=Math.min(a+1,path.length-1),f=d-a;return{x:path[a][0]*(1-f)+path[b][0]*f,z:path[a][1]*(1-f)+path[b][1]*f,rest:u>=duration&&u<duration+4};}
