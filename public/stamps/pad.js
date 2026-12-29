/* Office Noun · Form 87. The active solo page is set aside for the entire life of a table. */
(function () {
"use strict";
const {LIB,TRAYS,drawer,index,face,prepare,mulberry,nounName,allLoaded,packURL} = StampFaces;
const {INKS,SHEETS,SHAPES,SFX,FX,wake,freshSeed,paper,savePNG,fontsReady} = StampPress;
const {encode,decode,MAX} = StampSheets;
const portable=!!window.StampArchive;
const $ = id=>document.getElementById(id);
const cv=$("bed"), g=cv.getContext("2d"), ghost=$("ghost");
const pick={tray:"Mix",kind:index("El Segundo"),ink:0,reverse:false,style:1};
const inkOrder=[0,4,1,3,5,6,0,4,2,3,1,5];
const today=()=>Math.floor((Date.now()-new Date().getTimezoneOffset()*6e4)/864e5);
const number=n=>String(n).padStart(6,"0");
const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
const element=(tag,cls,label)=>{
  const el=document.createElement(tag);
  if(cls) el.className=cls;
  if(label!=null) el.textContent=label;
  return el;
};
function button(name,cls,act) {
  const b=element("button",cls,name);
  b.type="button";
  b.addEventListener("click",act);
  return b;
}
const toggle=(b,flag)=>b.setAttribute("aria-pressed",String(flag));
const only=(box,b)=>[...box.children].forEach(c=>toggle(c,c===b));
function say(heading,body=""){
  $("verdict").textContent=heading;
  $("line").textContent=body;
}
function note(text=""){
  $("actnote").textContent=text;
  $("ticket").hidden=true;
}
function failure(){
  say("That tray couldn’t open.","Check the connection and pick it again.");
}
function blank(){return {serial:freshSeed()%1000000,sheet:0,shape:0,log:[],photo:null,counter:null}}
let page=blank(),base,ready=false,loading=false,seed=freshSeed(),drag=null,keyboard=null;
let past=null,undone=[],solo=null,table=null,roomState={},inviteKey=null;
let trayRequest=0,viewRequest=0,joinRequest=0,inkNext=0;
const selected=()=>LIB[pick.kind];
const colour=()=>pick.ink===INKS.length?inkNext:pick.ink;
const canPress=()=>ready && !loading && (!table || (roomState.ready && roomState.left>0));
const link=()=>(portable?"":location.origin+location.pathname)+"#"+encode(page);
function showBase(){
  const {shape,sheet,serial,photo}=page;
  const [,w,h]=SHAPES[shape];
  const ratio=photo ? 2400/Math.max(photo.width,photo.height) : 1;
  const W=cv.width=photo ? Math.max(1,Math.round(photo.width*ratio)) : w;
  const H=cv.height=photo ? Math.max(1,Math.round(photo.height*ratio)) : h;
  $("wrap").style.aspectRatio=W+" / "+H;
  $("wrap").style.maxWidth="min(100%, "+(78*W/H)+"svh)";
  if(photo){
    base=element("canvas");
    base.width=W; base.height=H;
    base.getContext("2d").drawImage(photo,0,0,W,H);
  }else{
    base=paper(W,H,serial||7,SHEETS[sheet][1]);
    const x=base.getContext("2d");
    if(sheet===4)StampVisits.paper(x,W,H,number(serial));
    else {
      x.fillStyle=sheet===3?"rgba(246,241,228,.75)":"rgba(21,19,15,.8)";
      x.font='600 28px "IBM Plex Mono",monospace';
      x.fillText("OFFICE NOUN · STAMP SHEET",90,100);
      const f="FORM 87 · No. "+number(serial);
      x.fillText(f,W-90-x.measureText(f).width,100);
      x.fillRect(90,118,W-180,4);
    }
  }
  [$("shapes"),$("sheets")].forEach((box,i)=>only(box,photo?null:box.children[i?sheet:shape]));
  $("empty").style.color=sheet===3?"#f6f1e4":"";
  $("photo").value="";
  $("send").disabled=$("mint").disabled=!!photo;
  keyboard=drag=null;
  ghost.hidden=true;
  redraw();
}

// Reuse the two 400px blocks. Replaying hundreds of impressions used to
// allocate a fresh pair of full-size canvases for every hit (and each bounce).
function block(){
  const c=element("canvas");
  c.width=c.height=400;
  return c.getContext("2d");
}
const worn=block(), colourBlock=block();
function clearBlock(x){
  x.globalAlpha=1;
  x.globalCompositeOperation="source-over";
  x.clearRect(0,0,400,400);
}
function stampFace(e,rnd){
  const x=worn;
  clearBlock(x);
  x.drawImage(face(e.k,e.d,e.g,e.reverse),0,0);
  if(e.perfect)return x.canvas;
  x.globalCompositeOperation="destination-out";
  const side=rnd()*Math.PI*2,pr=.22+rnd()*.35;
  const c=Math.cos(side),s=Math.sin(side);
  for(let n=0;n<1400;n++){
    const px=rnd()*400,py=rnd()*400,edge=((px-200)*c+(py-200)*s)/200;
    if(rnd()<Math.max(0,edge)*pr+.04){
      x.globalAlpha=.4+rnd()*.6;
      x.beginPath();x.arc(px,py,1+rnd()*4,0,7);x.fill();
    }
  }
  return x.canvas;
}
function inked(mask,col,alpha,col2){
  const x=colourBlock;
  clearBlock(x);
  x.drawImage(mask,0,0);
  x.globalCompositeOperation="source-in";
  if(col2){
    const gr=x.createLinearGradient(0,0,400,400);
    gr.addColorStop(.15,col);
    gr.addColorStop(.85,col2);
    x.fillStyle=gr;
  }else x.fillStyle=col;
  x.globalAlpha=alpha;
  x.fillRect(0,0,400,400);
  return x.canvas;
}
function put(e,target=g,sheet=page.sheet,photo=page.photo){
  // Keep the original sequence of random numbers for old paper links.
  const rnd=mulberry(e.seed),v=rnd();
  e.perfect=v<.02;
  e.dbl=!e.perfect && v<.1;
  e.split=!e.perfect && !e.dbl && v<.133;
  const mask=stampFace(e,rnd),ink=INKS[e.i][1];
  const ink2=e.split ? INKS[(e.i+3)%INKS.length][1] : null;
  const light=e.i===7 || (sheet===3 && !photo);
  const sz=e.s*2.2,alpha=e.perfect ? .95 : .8+rnd()*.15;
  function draw(dx,dy,a){
    target.save();
    target.globalCompositeOperation=light?"source-over":"multiply";
    target.translate(e.x+dx,e.y+dy);
    target.rotate(e.r);
    target.drawImage(inked(mask,ink,a,ink2),-sz/2,-sz/2,sz,sz);
    target.restore();
  }
  if(e.dbl)draw(8+rnd()*8,-5-rnd()*6,.3);
  draw(0,0,alpha);
}

function drawCounter(){const {serial,sheet,photo,counter}=page,W=cv.width,H=cv.height;const c=counter,r=mulberry(c.seed),x=W-330,y=H-300;g.save();g.translate(x,y);g.rotate(-.12+r()*.1);g.globalCompositeOperation=sheet===3&&!photo?"source-over":"multiply";const col=sheet===3&&!photo?"#f6f1e4":"#1f3fae";g.strokeStyle=col;g.fillStyle=col;g.globalAlpha=.88;
 g.lineWidth=10;g.beginPath();g.arc(0,0,200,0,7);g.stroke();g.lineWidth=4;g.beginPath();g.arc(0,0,170,0,7);g.stroke();
 g.textAlign="center";g.font='800 30px "Inter Tight",Arial,sans-serif';g.fillText("RECEIVED",0,-96);g.font='italic 600 52px "Bodoni Moda",Georgia,serif';g.fillText(c.name||"a friend",0,-20,285);
 g.font='600 24px "IBM Plex Mono",monospace';let d="";try{d=new Date(c.t*1000).toLocaleString("en-US",{month:"short",day:"numeric",hour:"numeric",minute:"2-digit"}).toUpperCase();}catch(e){}g.fillText(d,0,36);g.fillText("COUNTERSIGNED",0,82);g.font='600 18px "IBM Plex Mono",monospace';g.fillText("No. "+String(serial).padStart(6,"0"),0,124);g.restore();}

const guest=e=>LIB[e.k]?.stop?.artist;
function credits(){
  return [...new Set(page.log.filter(guest).map(e=>LIB[e.k].stop.credit))];
}
function imprint(){
  if(page.photo)return;
  const by=credits(), route=page.sheet===4;
  const text=by.length?"AFTER "+by.join("  /  "):route?"VISITOR COPY  /  NO CASH VALUE":"NO CASH VALUE · STAMPED BY HAND";
  g.save();
  g.fillStyle=page.sheet===3?"#f6f1e4":route?"#265066":"#312c27";
  g.font='500 22px "IBM Plex Mono",monospace';
  g.fillText(text,route?62:90,cv.height-(route?53:64),cv.width-(page.counter?650:route?446:180));
  g.restore();
}
function redraw(){
  g.clearRect(0,0,cv.width,cv.height);
  g.drawImage(base,0,0);
  imprint();
  page.log.forEach(e=>put(e));
  if(page.counter) drawCounter();
  status();
}
function status(){
  const n=page.log.length;
  $("count").textContent=n+(n===1?" stamp":" stamps")+" · "+number(page.serial);
  $("empty").hidden=!!(n||page.photo||page.counter||table);
  $("undo").disabled=table ? !roomState.canUndo : !(n||past);
  $("redo").disabled=!undone.length;
  $("reink").disabled=!n||!!table;
  if($("signself"))$("signself").disabled=!n||!!table||!!page.photo||!!page.counter;
  $("nextspread").hidden=!!table || !page.example || page.tour==null;
  $("desk").inert=$("together").disabled=!ready||loading;
  $("desk").setAttribute("aria-busy",String(!ready||loading));
  cv.setAttribute("aria-disabled",String(!canPress()));
}
function replace(next,canRestore=true){
  ++viewRequest;loading=false;
  past=canRestore ? {page,at:next.log.length,hash:location.hash} : null;
  page=next;
  undone=[];
  $("letter").hidden=true;
  if(canRestore&&location.hash) history.replaceState(null,"",location.pathname+location.search);
  note(); showBase();
}
function undo(){
  if(table) {table.undo();return}
  if(past && page.log.length===past.at){
    const before=past;
    page=before.page;past=null;undone=[];
    if(before.hash) history.replaceState(null,"",before.hash);
    if(before.hash.startsWith("#v2.")) showLetter();
    showBase();say("Your sheet is back.");note();return;
  }
  if(page.log.length) {
    page.example=false;undone.push(page.log.pop());redraw();say("Undone.");note();
  }
}
function redo(){
  if(table || !undone.length) return;
  page.log.push(undone.pop());redraw();say("Back in ink.");note();
}
$("undo").onclick=undo;
$("redo").onclick=redo;
$("fresh").onclick=()=>{
  if(table || !ready || loading) return;
  if(!page.log.length&&!page.photo&&!page.counter && past)return;
  SFX.rustle();
  replace({...blank(),sheet:page.sheet,shape:page.shape});
  say("Fresh sheet.","Undo brings the last one back.");
};
function generator(){
  if(selected().gen==="Word"){
    const text=$("wtxt").value.toUpperCase().replace(/[^A-Z0-9 .,!?&#@'\-]/g,"").slice(0,24).trim()||"HELLO";
    return pick.style+"~"+text;
  }
  return selected().gen ? seed : undefined;
}
function tint(canvas,mask,ink){
  const x=canvas.getContext("2d");
  x.clearRect(0,0,canvas.width,canvas.height);
  x.drawImage(mask,0,0,canvas.width,canvas.height);
  x.globalCompositeOperation="source-in";
  x.fillStyle=INKS[ink][1];x.fillRect(0,0,canvas.width,canvas.height);
  x.globalCompositeOperation="source-over";
}
function preview(){
  const s=selected(), gen=s.gen;
  const next=face(pick.kind,today(),generator(),pick.reverse);
  tint(ghost,next,colour());
  $("chosen").textContent=s.n.replace("∞ ","");
  $("inkname").textContent=pick.ink===INKS.length ? "Shuffle ink" : INKS[pick.ink][0]+" ink";
  $("make").hidden=!gen;
  $("stop").hidden=!s.stop;
  if(s.stop){
    $("pair").textContent=s.picture?"Add date":"Picture only";
    $("visit").textContent=s.stop.credit+" ↗";
    $("visit").href=s.stop.link;
    $("visit").setAttribute("aria-label",s.stop.credit+" (opens in a new tab)");
  }
  toggle($("reverse"),pick.reverse);
  if(gen){
    const words=gen==="Word";
    $("wbox").hidden=!words;
    $("vary").hidden=words;
    $("shuf").textContent=words?"Next frame":"Shuffle";
    $("pv").style.backgroundColor=colour()===7?"#242320":"";
    tint($("pv"),next,colour());
    $("gname").textContent=words?"":(gen==="Noun"?nounName(seed):gen)+" · "+seed.toString(36);
  }
}
function showSelection(){
  for(const tile of $("kinds").children){
    const k=Number(tile.dataset.kind);
    if(!LIB[k])continue;
    const active=k===pick.kind;
    toggle(tile,active);
    const s=LIB[k];
    const mask=face(k,today(),s.gen==="Word"?"4~ON":s.gen?7:undefined,active && pick.reverse);
    tint(tile.firstChild,mask,active?colour():+tile.dataset.ink);
    tile.style.backgroundColor=active && colour()===7?"#242320":"";
  }
  preview();
}
function trayState(){
  $("trays").value=pick.tray;
  toggle($("maker"),pick.tray==="Make");
  for(const b of $("quick").children) toggle(b,b.textContent===pick.tray);
}
// Delay selection until every visible tile is drawable. An earlier slow response
// cannot replace the result of a newer search, or turn a solo tray into a live one.
async function choose(tray,query="",retain=false,want=null){
  clearTimeout(searchTimer);
  const request=++trayRequest;
  const box=$("kinds");
  const words=query.toLowerCase().split(/\s+/);
  const ids=query ? LIB.flatMap((s,i)=>{
    const label=[s.n,s.tray,s.stop?.name,s.stop?.credit,s.stop?.cut,s.stop&&"passport"].join(" ").toLowerCase();
    return (!table||!s.gen) && words.every(word=>label.includes(word)) ? [i] : [];
  }).slice(0,36) : drawer(tray);
  box.setAttribute("aria-busy","true");
  try {await prepare(ids)}
  catch {
    if(request!==trayRequest)return;
    box.removeAttribute("aria-busy");
    failure();trayState();return false;
  }
  if(request!==trayRequest)return;
  box.removeAttribute("aria-busy");
  if(!query) $("search").value="";
  $("matches").textContent=query ? (ids.length===36?"First 36":ids.length)+(ids.length===1?" match":" matches") : "";
  pick.tray=query?"":tray;
  if(want!==null && ids.includes(want))pick.kind=want;
  else if(ids.length && (!retain || !ids.includes(pick.kind)))pick.kind=ids[0];
  trayState();
  box.replaceChildren();
  box.classList.toggle("making",tray==="Make"&&!query);
  if(!ids.length) box.append(element("p","line","No match. Try a name like “wave” or clear the search."));
  ids.forEach((k,j)=>{
    const s=LIB[k];
    const tile=button("","tile",()=>{
      pick.kind=k;SFX.click(0,1.1);showSelection();
    });
    tile.dataset.kind=k;tile.dataset.ink=inkOrder[j%inkOrder.length];
    tile.title=s.n.replace("∞ ","").replace(/ post$/," postmark");
    tile.setAttribute("aria-label",tile.title+" · "+s.tray);
    tile.style.setProperty("--slant",[-5,3,-2,5,0,-4,3,-3][j%8]+"deg");
    const c=element("canvas");c.width=c.height=178;
    tile.append(c);box.append(tile);
  });
  box.scrollTop=0;
  if(ids.length){
    showSelection();
    const active=box.children[ids.indexOf(pick.kind)];
    if(active)box.scrollTop=Math.max(0,active.offsetTop-(box.clientHeight-active.offsetHeight)/2);
  }else $("stop").hidden=$("make").hidden=true;
  return true;
}
const results=new Option("Results","");
results.disabled=results.hidden=true;
$("trays").add(results);
TRAYS.forEach(name=>$("trays").add(new Option(name,name)));
$("trays").onchange=ev=>choose(ev.target.value);
$("maker").onclick=()=>choose("Make");
for(const tray of ["Mix","Froggos","Tezzardz","Buildings","Visitors"]){
  $("quick").append(button(tray,"",()=>choose(tray)));
}
let searchTimer;
$("search").oninput=()=>{
  clearTimeout(searchTimer);++trayRequest;
  const value=$("search").value.trim();
  searchTimer=setTimeout(()=>choose("Mix",value),130);
};
for(const [i,[name,col]] of [...INKS,["Shuffle ink"]].entries()){
  const b=button("","inkpad",()=>{
    pick.ink=i;
    if(i===INKS.length)inkNext=freshSeed()%7;
    only($("inks"),b);SFX.click(0,.8+i*.06);showSelection();
  });
  b.title=name; b.setAttribute("aria-label",name);
  if(col)b.style.setProperty("--c",col);
  toggle(b,i===0);$("inks").append(b);
}
$("reverse").onclick=()=>{pick.reverse=!pick.reverse;showSelection()};
function setStyle(i){
  pick.style=i;
  only($("wstyles"),$("wstyles").children[i]);preview();
}
["Box","Oval","Seal","Slant","Burst","Script"].forEach((name,i)=>{
  const b=button(name,"tool",()=>setStyle(i));
  toggle(b,i===pick.style);$("wstyles").append(b);
});
$("wtxt").oninput=preview;
$("shuf").onclick=()=>{
  wake();seed=freshSeed();
  if(selected().gen==="Word")setStyle((pick.style+1)%6);
  else preview();
  SFX.ratchet(4);
};
function retarget(W,H){
  return page.log.map(e=>({...e,x:Math.round(e.x*W/cv.width),y:Math.round(e.y*H/cv.height)}));
}
for(const [items,key,box] of [[SHEETS,"sheet","sheets"],[SHAPES,"shape","shapes"]]){
  items.forEach(([name],i)=>{
    $(box).append(button(name,"tool",()=>{
      if(table||!ready)return;
      const shape=key==="shape"?i:page.shape;
      const [,w,h]=SHAPES[shape];
      const next={...page,[key]:i,photo:null,log:retarget(w,h)};
      if(page.photo)replace(next);
      else {
        if(key==="shape"){
          undone=undone.map(e=>({...e,x:Math.round(e.x*w/cv.width),y:Math.round(e.y*h/cv.height)}));
        }
        page=next;showBase();note();
      }
      say(name+".",page.sheet===3?"Try white ink on dark paper.":"");
    }));
  });
}
const welcomedKey="on-stamp-welcomed";
function hideWelcome(persist=true){
  const bar=$("welcome-bar");
  if(bar)bar.hidden=true;
  if(persist){try{localStorage.setItem(welcomedKey,"1")}catch{}}
}
if($("hide-welcome"))$("hide-welcome").onclick=()=>hideWelcome(true);
if($("try-welcome"))$("try-welcome").onclick=()=>hideWelcome(true);
if($("signself"))$("signself").onclick=()=>{
  if(table||page.photo||!page.log.length||page.counter)return;
  showLetter("Sign & date this sheet. ","Add a circular received seal with your name and time.",true);
  $("who")?.focus();
  $("letter").scrollIntoView({block:"nearest",behavior:FX.calm?"auto":"smooth"});
};
$("reink").onclick=()=>{
  if(!ready||loading||table||!page.log.length)return;
  const delta=1+freshSeed()%6;
  // A single rotation keeps an intentional two-ink print in two inks.
  const log=page.log.map(e=>({...e,i:e.i===7?7:(e.i+delta)%7}));
  if(log.every(e=>e.i===7))return say("Only white ink.","Add a colour before shuffling.");
  replace({...page,serial:freshSeed()%1000000,log});
  SFX.rustle();say("New inks.","Undo brings the colours back.");
};
$("photo").onchange=async ev=>{
  const f=ev.target.files?.[0];
  if(!f||table||!ready)return;
  const request=++viewRequest;
  loading=true;status();
  const im=new Image(),url=URL.createObjectURL(f);
  try{
    im.src=url;await im.decode();
    if(request!==viewRequest||table)return;
    const scale=2400/Math.max(im.width,im.height);
    const log=page.example ? [] : retarget(Math.max(1,Math.round(im.width*scale)),Math.max(1,Math.round(im.height*scale)));
    replace({...blank(),photo:im,log});
    say("Your photo.","Save image keeps the full print. Undo returns to paper.");
  }catch{if(request===viewRequest)say("Couldn’t open that photo.","Try a JPG or PNG.")}
  finally{URL.revokeObjectURL(url);if(request===viewRequest){loading=false;status()}}
};
function pos(ev){
  const r=cv.getBoundingClientRect();
  return {x:clamp(Math.round((ev.clientX-r.left)*cv.width/r.width),0,cv.width),
    y:clamp(Math.round((ev.clientY-r.top)*cv.height/r.height),0,cv.height)};
}
function hover({x,y}){
  ghost.style.left=x*100/cv.width+"%";ghost.style.top=y*100/cv.height+"%";
  ghost.style.width=+$("size").value*220/cv.width+"%";
  ghost.hidden=false;
}
function press(p,ev,angle){
  if(!canPress())return;
  if($("welcome-bar")&&!$("welcome-bar").hidden)hideWelcome(true);
  const trail=angle!=null;
  if(page.log.length>=MAX){say("Sheet full.","Keep it and start a new one.");return}
  const e={k:pick.kind,d:today(),g:generator(),i:colour(),...p,reverse:pick.reverse,
    s:Math.round(+$("size").value*(trail ? .6+Math.random()*.5 : 1)),
    r:Math.round((angle??((Math.random()-.5)*.6))*100)/100,seed:freshSeed()};
  if(table){
    if(!table.press(e)){say("Let the ink catch up.","Try again in a moment.");return}
  }else{
    undone.length=0;
    page.example=false;
    page.log.push(e);
    if(page.counter || (guest(e) && !page.log.slice(0,-1).some(v=>LIB[v.k].stop===selected().stop)))redraw();
    else{put(e);status()}
  }
  note();
  if(e.g!=null && selected().gen!=="Word" && $("every").checked) seed=freshSeed();
  if(pick.ink===INKS.length)inkNext=freshSeed()%7;
  if(pick.ink===INKS.length||e.g!=null)preview();
  if(!trail||Math.random()<.35){SFX.thunk(0,trail ? .35 : .9);SFX.click(0,.7)}
  if(!table){
    if(e.perfect)say("Perfect impression.","Every line came through.");
    else if(e.dbl)say("Double strike.","A little bounce left a ghost.");
    else if(e.split)say("Split fountain.",INKS[e.i][0]+" into "+INKS[(e.i+3)%INKS.length][0].toLowerCase()+".");
    else say(selected().n.replace("∞ ","")+".",INKS[e.i][0]+" ink"+(e.reverse?", reversed.":"."));
  }
  if(!trail){
    FX.buzz(12);
    if(ev)FX.burst(...FX.at(cv,ev),e.perfect?"PERFECT":e.split?"BLOOM":null,INKS[e.i][1],e.perfect||e.split);
    if(e.perfect)SFX.chime(.1);
  }
}
cv.addEventListener("pointerdown",ev=>{
  if(!ev.isPrimary||ev.button!==0||!canPress())return;
  wake();cv.setPointerCapture(ev.pointerId);
  keyboard=null;ghost.hidden=true;
  const p=pos(ev);drag={...p,id:ev.pointerId};
  press(p,ev);
  table?.cursor(p);
});
cv.addEventListener("pointermove",ev=>{
  if(!canPress()||!ev.isPrimary)return;
  const p=pos(ev);
  table?.cursor(p);
  if(!drag){if(ev.pointerType==="mouse")hover(p);return}
  if(ev.pointerId!==drag.id)return;
  const dx=p.x-drag.x,dy=p.y-drag.y;
  if(Math.hypot(dx,dy)>+$("size").value*1.4){
    press(p,ev,Math.atan2(dy,dx)+Math.PI/2);
    drag.x=p.x;drag.y=p.y;
  }
});
for(const type of ["pointerup","pointercancel","lostpointercapture"])cv.addEventListener(type,ev=>{
  if(drag?.id===ev.pointerId)drag=null;
});
cv.onpointerleave=cv.onblur=()=>{ghost.hidden=true};
cv.addEventListener("keydown",ev=>{
  if(!canPress()||!["Enter"," ","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(ev.key))return;
  ev.preventDefault();
  keyboard??={x:Math.round(cv.width/2),y:Math.round(cv.height/2)};
  const step=ev.shiftKey?100:30;
  if(ev.key==="Enter"||ev.key===" "){wake();press(keyboard)}
  else{
    keyboard.x=clamp(keyboard.x+step*((ev.key==="ArrowRight")-(ev.key==="ArrowLeft")),0,cv.width);
    keyboard.y=clamp(keyboard.y+step*((ev.key==="ArrowDown")-(ev.key==="ArrowUp")),0,cv.height);
    table?.cursor(keyboard);
  }
  hover(keyboard);
});
document.addEventListener("keydown",ev=>{
  if(ev.target.matches("input,select,textarea")||$("tablebox").open)return;
  if((ev.ctrlKey||ev.metaKey)&&ev.key.toLowerCase()==="z"){
    ev.preventDefault();ev.shiftKey?redo():undo();
  }
});


// Coordinates are those of a full-size sheet. These are real, editable impressions.
const prints=[
  ["Wish you were here",[
    ["Sun",2,1107,483,248,.12],["Swallow",4,753,510,310,-.16],
    ["El Segundo",0,1695,578,348,.15],["Wave",4,1401,1022,300,-.26],
    ["EL SEGUNDO CA post",6,1947,1010,222,.13],["Hello",1,774,947,355,-.19],
    ["Cherries",3,421,1069,190,.18],["Heart",0,1125,1162,109,-.21],
    ["Star",2,2028,433,87,.22]
  ],0],
  ["The night shift",[
    ["Desk lamp",2,570,821,385,-0.19],["Night watch",7,1080,564,307,0.15],
    ["Crown",1,1147,1051,270,0.08],["Star",1,766,391,112,0.17],
    ["Star",7,1884,1159,124,0.12],["After Hours",7,1762,711,347,0.21],
    ["Moon",2,1463,468,178,0.22],["Star",0,777,1022,94,0.06]
  ],3],
  ["Cut flowers",[
    ["Peony",1,746,834,385,-0.3],["Four leaves",3,1241,1051,291,0.15],
    ["Hummingbird",5,1316,590,336,-0.23],["Hibiscus",0,1778,815,370,0.17],
    ["Star",2,1530,381,127,0.19],["Bee",6,467,461,130,0.23],
    ["Ginkgo",3,425,935,225,0.18],["Daisy",2,1950,1144,152,0.21]
  ],2]
];
const proofLog=marks=>marks.map(([name,i,x,y,s,r],j)=>({k:index(name),i,x,y,s,r,seed:[987,682,497,2198,4201,545,349,123,8][j],d:today()}));
function startPrint(j,first=false){
  if(table)return;
  replace({...blank(),example:first,sheet:prints[j][2],log:proofLog(prints[j][1])},!first);
  say("Your turn.",first?"Add a stamp, drag a trail or start fresh.":"Add to the print or undo to go back.");
  if(!first)$("desk").scrollIntoView({block:"start"});
}
function proofButtons(){
  const area=$("prints");
  if(area.childElementCount)return;
  prints.forEach(([title,marks,sheet],j)=>{
    const b=button("","",()=>startPrint(j));
    const c=element("canvas");c.width=600;c.height=400;
    const x=c.getContext("2d");x.fillStyle=SHEETS[sheet][1];x.fillRect(0,0,600,400);x.scale(.25,.25);
    proofLog(marks).forEach(e=>put(e,x,sheet,null));
    const image=element("img");image.alt="";image.src=c.toDataURL("image/jpeg",.86);
    b.append(image,element("span","",title));area.append(b);
  });
  $("samples").hidden=!!table;
}

// The tour displays large impressions from the same masks as the tray. Page
// turns never mark the paper. Only a kept paper link adds a stop to the count.
const {stops,spreads,spread,welcome}=StampVisits;
const chapters=[
  ["Studio",0,5],
  ["Froggos",6,7],
  ["Tezzardz",8,9],
  ["Buildings",10,11],
  ["Full pond",12,13]
];
let leaf=0,leafRequest=0,kept=new Set();
function rankFor(n,total){
  if(n===0)return "Fresh book";
  if(n>=total)return "Complete passport";
  if(n>=60)return "Seasoned traveler";
  if(n>=30)return "Collector";
  if(n>=12)return "Regular";
  return "First steps";
}
if($("chapters")){
  chapters.forEach(([label,start])=>{
    $("chapters").append(button(label,"",()=>turn(start)));
  });
}
function syncChapters(){
  const box=$("chapters");
  if(!box)return;
  chapters.forEach(([,start,end],i)=>{
    if(box.children[i])toggle(box.children[i],leaf>=start&&leaf<=end);
  });
}
function countStops(){
  $("collected").textContent=kept.size+" / "+stops.length+" kept · "+rankFor(kept.size,stops.length);
  if($("progfill"))$("progfill").style.width=Math.round(kept.size*100/stops.length)+"%";
  for(const b of $("stops").children){
    const saved=kept.has(b.dataset.stop);
    b.classList.toggle("collected",saved);
    b.setAttribute("aria-label","Use "+b.dataset.name+(saved?" (kept)":""));
  }
}
function comeBack(){
  $("bed").focus({preventScroll:true});
  $("desk").scrollIntoView({block:"start",behavior:FX.calm?"auto":"smooth"});
}
async function turn(n){
  const request=++leafRequest;
  const next=(n+spreads.length)%spreads.length;
  const group=stops.slice(next*6,next*6+6);
  const ids=group.map(s=>index(s.name));
  const grid=$("stops");
  $("tourbook").hidden=!!table;
  grid.setAttribute("aria-busy","true");
  try{
    await prepare(ids);
  }catch{
    if(request===leafRequest){
      grid.removeAttribute("aria-busy");
      $("tourline").textContent="That page couldn’t load. Turn the page to try again.";
    }
    return;
  }
  if(request!==leafRequest)return;
  leaf=next;
  syncChapters();
  grid.removeAttribute("aria-busy");
  $("folio").textContent=(leaf+1)+" / "+spreads.length;
  $("tourline").textContent=spreads[leaf]+" · Pick a stamp or use all six.";
  const marks=spread(leaf,today(),index);
  grid.replaceChildren();
  group.forEach((s,j)=>{
    const card=element("div","souvenir");
    const b=button("","",async()=>{
      if(table||loading||!ready)return;
      if(await choose(s.tray,"",false,ids[j])){
        say(s.name+".","Press it anywhere on the paper.");
        comeBack();
      }
    });
    b.dataset.stop=s.id;b.dataset.name=s.name;
    const c=element("canvas");
    c.width=c.height=400;
    put({...marks[j],x:200,y:200,s:165,r:[-.09,.04,-.025,.07,-.04,.1][j]},c.getContext("2d"),0,null);
    b.append(c);
    const link=element("a","",s.credit+" ↗");
    link.href=s.link;link.target="_blank";link.rel="noopener noreferrer";
    card.append(b,link);grid.append(card);
  });
  countStops();
}
async function openSpread(n,fromAddress=false,single=null) {
  if(table||loading||!ready)return;
  const marks=spread(n,today(),index);
  // A stamp link gives the visitor the left page and room to reply on the right.
  const log=single ? [{...marks[single.position%6],k:single.kind,x:594,y:771,s:395,r:-.14}] : marks;
  const request=++viewRequest;
  loading=true;status();
  try {
    await prepare(log.map(e=>e.k));
    if(request!==viewRequest||table)return;
    const kind=LIB[log[0].k];
    if(!await choose(kind.tray,"",false,log[0].k) || request!==viewRequest || table)return;
    replace({...blank(),sheet:4,log,example:true,tour:single ? null : n},!fromAddress);
    if(single)say(kind.n+".","Add a stamp on the other page.");
    else say(spreads[n]+".","Tap to stamp.");
    if(leaf!==n)turn(n);
    if(fromAddress)window.scrollTo({top:0});
    else comeBack();
  } catch {
    if(request===viewRequest)failure();
  } finally {
    if(request===viewRequest){loading=false;status()}
  }
}
async function openWelcome(theme="office",fromAddress=false){
  if(table||loading||!ready)return;
  const pack=welcome(theme,today(),index);
  if(!pack)return;
  const want=index(pack.pick);
  const request=++viewRequest;
  loading=true;status();
  try{
    await prepare([...pack.marks.map(e=>e.k),want].filter(k=>k>=0));
    if(request!==viewRequest||table)return;
    const chosen=want>=0?want:pack.marks[0].k;
    const kind=LIB[chosen];
    if(!await choose(kind.tray,"",false,chosen) || request!==viewRequest || table)return;
    replace({...blank(),sheet:4,log:pack.marks,example:true},!fromAddress);
    hideWelcome(true);
    showLetter("Office Noun started the left page for you. ","Stamp the right side, add your seal, then keep it or send the link to a friend.");
    say(pack.title+".","Your side is on the right. Tap anywhere to stamp.");
    if(fromAddress)window.scrollTo({top:0});
    else comeBack();
  }catch{
    if(request===viewRequest)failure();
  }finally{
    if(request===viewRequest){loading=false;status()}
  }
}
$("nextspread").onclick=()=>{if(page.tour!=null)openSpread((page.tour+1)%spreads.length)};
$("prevpage").onclick=()=>turn(leaf-1);
$("nextpage").onclick=()=>turn(leaf+1);
$("openpage").onclick=()=>openSpread(leaf);
if($("nextunkept"))$("nextunkept").onclick=async()=>{
  if(table||loading||!ready)return;
  const pool=stops.filter(s=>!kept.has(s.id));
  const list=pool.length?pool:stops;
  const pickStop=list[freshSeed()%list.length];
  const k=index(pickStop.name);
  if(await choose(pickStop.tray,"",false,k)){
    say(pickStop.name+".",pool.length?"Uncollected stop. Press it and choose Keep it to log it in your passport.":"All "+stops.length+" stops collected. Press another impression.");
    comeBack();
  }
};
$("tourstart").onclick=()=>{
  if($("tourbook").hidden)turn(leaf);
  $("tourtitle").focus({preventScroll:true});
  $("tourbook").scrollIntoView({block:"start",behavior:FX.calm?"auto":"smooth"});
};
$("pair").onclick=()=>{
  const other=selected().pair;
  if(other==null)return;
  choose(LIB[other].tray,"",false,other);
};


// The passport is on this device. No caller-provided markup or arbitrary links.
const passport=portable?"on-stamp-file-passport":"on-stamp-passport";
function entries(){
  try{
    const a=JSON.parse(localStorage.getItem(passport));
    return Array.isArray(a)?a.slice(-40).filter(p=>p && /^\d{6}$/.test(p.serial) &&
      typeof p.thumb==="string" && /^data:image\/jpeg;base64,/.test(p.thumb) && Number.isInteger(p.n) && typeof p.link==="string"):[];
  }catch{return []}
}
function book(){
  const box=$("book");box.replaceChildren();
  const all=entries();
  kept.clear();
  $("pline").textContent=all.length?"Saved on this device. Open a paper sheet to stamp it again.":"Keep a sheet and it’ll show up here on this device.";
  for(const p of all.reverse()){
    const hash=p.link.slice(p.link.indexOf("#"));
    const open=hash.startsWith("#v2.")&&decode(hash.slice(1),LIB);
    if(open)for(const mark of open.log){
      const s=LIB[mark.k].stop;
      if(s)kept.add(s.id);
    }
    const a=element(open?"a":"div","visa");
    if(open){
      a.href=hash;
      a.onclick=ev=>{
        if(location.hash===hash){ev.preventDefault();readAddress()}
      };
    }
    const im=element("img");im.alt="Stamp sheet "+p.serial;im.src=p.thumb;
    a.append(im,element("span","","No. "+p.serial+" · "+(open?p.n+(p.n===1?" stamp":" stamps")+(p.counter?" · signed":""):"preview only")));
    const card=element("div","saved");
    const remove=button("Remove","forget",()=>{
      if(!confirm("Remove sheet "+p.serial+" from this browser’s passport?"))return;
      try{localStorage.setItem(passport,JSON.stringify(entries().filter(x=>x.serial!==p.serial)))}
      catch{return note("This browser couldn’t remove that sheet.")}
      book();$("ph").focus({preventScroll:true});
    });
    remove.setAttribute("aria-label","Remove sheet "+p.serial+" from this browser");
    card.append(a,remove);box.append(card);
  }
  countStops();
}
addEventListener("storage",ev=>{if(ev.key===passport||ev.key===null)book()});
$("keep").onclick=()=>{
  if(!page.log.length)return note("Stamp something first.");
  const scale=360/Math.max(cv.width,cv.height);
  const t=element("canvas");
  t.width=Math.max(1,Math.round(cv.width*scale));t.height=Math.max(1,Math.round(cv.height*scale));
  t.getContext("2d").drawImage(cv,0,0,t.width,t.height);
  const serial=number(page.serial),all=entries().filter(p=>p.serial!==serial);
  all.push({serial,n:page.log.length,link:page.photo?"#":link(),thumb:t.toDataURL("image/jpeg",.75),counter:!!page.counter,at:Date.now()});
  try{localStorage.setItem(passport,JSON.stringify(all.slice(-40)))}
  catch{return note("Couldn’t save to this browser. Use Save image for a copy.")}
  book();SFX.thunk(0,1.2);SFX.bell(.15);FX.buzz([20,40,30]);
  note(page.photo?"Photo preview filed. Save image to keep the full print.":"Sheet "+serial+" saved to your passport on this device.");
};
const filename=()=>"office-noun-stamps-"+number(page.serial)+".png";
$("save").onclick=()=>savePNG(cv,filename());
$("share").onclick=()=>{
  if(!page.log.length && !page.photo)return note("Stamp something first.");
  const name=filename();
  cv.toBlob(async b=>{
    if(!b)return note("Couldn’t prepare an image. Try Save image.");
    const file=new File([b],name,{type:"image/png"});
    try{
      if(navigator.canShare?.({files:[file]})){
        await navigator.share({files:[file],title:"Stamp Everything"});note("Shared.");return;
      }
    }catch(e){if(e.name==="AbortError")return}
    savePNG(cv,name);note("This browser downloads the image for you to share.");
  },"image/png");
};
async function copy(text,success){
  try{await navigator.clipboard.writeText(text);note(success)}
  catch{note("Select and copy the text below.");$("ticket").textContent=text;$("ticket").hidden=false}
}
$("send").onclick=async()=>{
  if(!page.log.length)return note("Stamp something first.");
  if(page.photo)return note("Use Share image for photos.");
  const url=link(),text=(page.counter?"Countersigned and sent back.":"I stamped you something. Add your mark and countersign it.")+" No. "+number(page.serial);
  SFX.rustle();
  try{
    if(navigator.share){
      await navigator.share({title:"Stamp · Office Noun",text,url});note("Shared a copy of the sheet.");return;
    }
  }catch(e){if(e.name==="AbortError")return}
  await copy(url,url.length>2000?"Long link copied. If it gets cut off, use Share image.":"Paper link copied. Anyone with the link can add to a copy.");
};
$("mint").onclick=async()=>{
  if(!page.log.length || page.photo)return note("Start with a stamp on paper.");
  const address=prompt("Your Tezos address, or leave blank to hold the print at the office.");
  if(address==null)return;
  const tz=address.trim();
  if(tz&&!/^tz[1-4][1-9A-HJ-NP-Za-km-z]{33}$/.test(tz))return note("Check that address before making a ticket.");
  const text="#mint-queue ticket · Stamp sheet No. "+number(page.serial)+"\n"+page.log.length+" stamps"+(page.counter?" · countersigned by "+page.counter.name:"")+(credits().length?" · tributes after "+credits().join(", "):" · CC0")+" · free edition\nto: "+(tz||"hold at the office")+"\npiece: "+link();
  await copy(text,"Ticket copied. Post to #mint-queue on the Loom if you want to request an edition.");
  $("ticket").textContent=text;$("ticket").hidden=false;SFX.ratchet(8);
};
function showLetter(heading="Someone stamped you something. ",body="Add a stamp or two, then sign and send it back.",allowPortable=false){
  if(portable&&!allowPortable)return;
  const box=$("letter");
  box.hidden=false;box.replaceChildren();
  if(page.counter){
    box.append(element("b","","Countersigned by "+page.counter.name+". "),portable?"Save an image or keep a copy.":"Keep this sheet or send it back.");
    return;
  }
  box.append(element("b","",heading),body);
  const row=element("form","row"),who=element("input","field");
  who.id="who";who.placeholder="Your name";who.maxLength=24;who.setAttribute("aria-label","Your name");
  try{who.value=(localStorage.getItem("on-visitor-name")||"").slice(0,24)}catch{}
  const sign=element("button","go","Countersign");sign.id="sign";sign.type="submit";
  row.append(who,sign);box.append(row);
  row.onsubmit=ev=>{
    ev.preventDefault();
    if(page.photo||table)return;
    const raw=who.value.slice(0,24).replace(/[\u0000-\u001f\ud800-\udfff]/gu," ").trim();
    const name=raw||"a friend";
    if(raw){try{localStorage.setItem("on-visitor-name",raw)}catch{}}
    wake();page.counter={name,t:Math.floor(Date.now()/1000),seed:freshSeed()};
    drawCounter();if(!portable)history.replaceState(null,"","#"+encode(page));
    SFX.creak();SFX.crunch(.15);SFX.thunk(.18,1.3);SFX.bell(.4);
    status();showLetter(heading,body,allowPortable);
    say("Countersigned.",portable?"Save an image or keep it in your passport.":"Tap Send to a friend to pass it on.");
  };
}
async function readAddress(){
  const hash=location.hash.slice(1);
  if(table)stopTable(false);
  const request=++viewRequest;
  loading=false;status();
  if($("tablebox").open) $("tablebox").close();
  if(!hash){$("letter").hidden=true;return false}
  if(StampTable.valid(hash)){
    openTable(hash);
    return true;
  }
  const route=StampVisits.route(hash,index);
  if(route){
    if(route.welcome)await openWelcome(route.welcome,true);
    else await openSpread(route.n,true,route.single);
    return true;
  }
  const sheet=decode(hash,LIB);
  if(!sheet){say("Couldn’t read that sheet.","Check the whole link came through.");return false}
  loading=true;status();
  try{await prepare(sheet.log.map(e=>e.k))}
  catch{if(request===viewRequest)failure();return false}
  finally{if(request===viewRequest){loading=false;status()}}
  if(request!==viewRequest)return false;
  page=sheet;past=null;undone=[];note();showBase();showLetter();
  if(portable)say("From your passport.","Add a mark or save an image.");
  else say("Pass it on.","Add your own impression.");
  window.scrollTo({top:0,behavior:FX.calm?"auto":"smooth"});return true;
}


// A table is a new sheet. Its invitation never contains the current solo work.
const hands=new Map();
function cursors(peers){
  for(const [id,h] of hands){
    if(!peers.some(p=>p.sessionId===id)){h.remove();hands.delete(id)}
  }
  for(const p of peers){
    let h=hands.get(p.sessionId);
    if(!h){
      h=element("i","hand");
      h.style.setProperty("--pen",INKS[parseInt(p.sessionId,16)%7][1]);
      hands.set(p.sessionId,h);
      $("hands").append(h);
    }
    h.style.left=p.x/100+"%";h.style.top=p.y/100+"%";
  }
}
function tableStatus(state){
  roomState=state;
  $("live").dataset.ready=state.ready;
  $("empty").hidden=true;
  $("invite").disabled=!state.ready;
  const count=state.humans===1?"Just you so far":state.humans+" at the table";
  $("room").textContent=state.ended?"The host left":!state.connected?"Connecting…":!state.ready?"Waiting for the host…":count;
  $("roomhint").textContent=state.ended?"Keep your copy before you leave.":
    !state.connected?"Ink pauses while the connection comes back.":
    !state.ready?"The original tab needs to stay open. You can keep the ink already here.":
    !state.left?"Full sheet. Save a copy before you leave.":
    state.waiting?"Sending ink…":state.host?"Share the invite and keep this tab open.":"You’re sharing this paper. Undo lifts only your ink.";
  $("keep").disabled=$("send").disabled=!!(state.ready&&state.waiting);
  status();
}
function tablePrint(marks){
  const previous=page.log;
  page.log=marks;
  const tail=marks.length>previous.length && previous.every((e,i)=>e===marks[i] ||
    (e.seed===marks[i].seed && e.k===marks[i].k && e.x===marks[i].x && e.y===marks[i].y &&
      e.i===marks[i].i && e.s===marks[i].s && e.reverse===marks[i].reverse));
  if(tail&&!marks.slice(previous.length).some(guest)){marks.slice(previous.length).forEach(e=>put(e));status()}
  else redraw();
  if(marks.length>previous.length)SFX.thunk(0,.6);
  say("Shared paper.",marks.length+(marks.length===1?" impression":" impressions")+" so far.");
}
function openTable(key){
  inviteKey=key||null;
  $("bycode").hidden=!!key;
  $("bycode").open=false;
  $("tablecode").value="";
  $("intro").textContent=(key?"You’ve been invited to a shared print. ":portable?
    "Give a friend this HTML file and send them your table code. Both of you need to be online. ":
    "Start a fresh sheet and send a friend the link. ")+
    "There’s room for 72 presses, including undos. The host’s tab keeps the sheet open.";
  $("join").textContent=key?"Join table":"Start a table";
  $("joinstatus").textContent="";
  $("join").disabled=false;
  if(!$("tablebox").open)$("tablebox").showModal();
}
function tableMode(on){
  document.body.classList.toggle("at-table",on);
  if(on)hideWelcome(false);
  for(const id of ["together","redo","fresh","stock","maker","passport","samples","tourbook"])$(id).hidden=on;
  $("mint").hidden=on||portable;
  $("trays").querySelector('option[value="Make"]').disabled=on;
  $("localnote").hidden=$("live").hidden=!on;
  $("address").hidden=true;
  $("undo").textContent=on?"Undo mine":"Undo";
  $("keep").disabled=false;
  $("send").textContent=on?"Send a copy":"Send to a friend";
  $("letter").hidden=true;
  note();
}
function stopTable(restore=true){
  if(!table)return;
  const old=table;table=null;old.close();
  const {work,prior,redoStack,hash,selection}=solo;
  solo=null;roomState={};page=work;past=prior;undone=redoStack;
  Object.assign(pick,selection);
  ++viewRequest;++trayRequest;clearTimeout(searchTimer);
  tableMode(false);
  if(restore){
    history.replaceState(null,"",location.pathname+location.search+hash);
    if(hash.startsWith("#v2."))showLetter();
  }
  showBase();choose(pick.tray||selected().tray,"",true);
  only($("inks"),$("inks").children[pick.ink]);
  say("Back to your sheet.","The table is closed on this device.");
}
$("together").onclick=()=>openTable();
$("cancel").onclick=()=>$("tablebox").close();
if($("passhalf"))$("passhalf").onclick=()=>{
  $("tablebox").close();
  openWelcome("office");
};
$("tablebox").onclose=()=>{
  if($("tablebox").open)return;
  ++joinRequest;
  if(!table&&StampTable.valid(location.hash.slice(1)))history.replaceState(null,"",location.pathname+location.search);
};
$("bycode").ontoggle=()=>{
  if(!$("tablebox").open||inviteKey)return;
  $("join").textContent=$("bycode").open?"Join table":"Start a table";
  $("joinstatus").textContent="";
  if($("bycode").open)$("tablecode").focus();
};
$("tablecode").onkeydown=ev=>{
  if(ev.key==="Enter"){ev.preventDefault();$("join").click()}
};
$("join").onclick=async()=>{
  let invitation=inviteKey;
  if(!invitation&&$("bycode").open){
    invitation=StampTable.invitation($("tablecode").value);
    if(!invitation){
      $("joinstatus").textContent="Paste the full table code or Office Noun invitation.";
      $("tablecode").focus();return;
    }
  }
  const request=++joinRequest;
  $("join").disabled=true;
  $("joinstatus").textContent="Opening the shared trays…";
  try{
    if(!window.WebSocket||!window.crypto?.getRandomValues)throw new Error("No live connection");
    await prepare(LIB.flatMap((s,k)=>s.gen?[]:[k]));
    if(request!==joinRequest||!$("tablebox").open)return;
    const host=!invitation;
    const key=invitation||StampTable.create(today());
    solo={work:page,prior:past,redoStack:undone,hash:StampTable.valid(location.hash.slice(1))?"":location.hash,selection:{...pick}};
    ++viewRequest;++trayRequest;clearTimeout(searchTimer);
    loading=false;
    page={...blank(),serial:parseInt(key.split("-")[2].slice(0,8),16)%1000000};
    past=null;undone=[];drag=null;
    tableMode(true);
    showBase();
    pick.kind=index("El Segundo");pick.tray="Mix";
    await choose("Mix");
    $("address").value=portable?key:location.origin+location.pathname+"#"+key;
    table=StampTable.connect(key,host,LIB,{status:tableStatus,render:tablePrint,cursors});
    tableStatus({connected:false,ready:false,canUndo:false,host});
    // The address bar and Copy invite must identify the same table, even
    // when the host arrived via a personal paper link.
    history.replaceState(null,"","#"+key);
    $("joinstatus").textContent="";
    $("tablebox").close();
    $("tablecode").value="";
    say("A fresh sheet.",host?(portable?"Copy the code to bring a friend.":"Copy the invite to bring a friend."):"Your host is at the other end.");
    $("live").scrollIntoView({block:"nearest"});
  }catch{
    if(request!==joinRequest)return;
    if(table)stopTable();
    $("join").disabled=false;
    $("joinstatus").textContent="Couldn’t open a table. Check your connection or stay solo.";
  }
};
$("invite").onclick=async()=>{
  const link=$("address").value;
  try{await navigator.clipboard.writeText(link);$("roomhint").textContent="Invitation copied. Anyone with it can stamp while the host is here."}
  catch{$("address").hidden=false;$("address").select();$("roomhint").textContent=portable?"Copy this code for your friend.":"Copy this link to invite someone."}
};
$("leave").onclick=()=>{
  if(!table)return;
  if((page.log.length||roomState.waiting) && !confirm(roomState.host?"Close the table for everyone and return to your solo sheet? Keep it first if you want a copy.":"Leave this table and return to your solo sheet? Keep it first if you want a copy."))return;
  stopTable();
};
addEventListener("pagehide",e=>{if(!e.persisted)table?.close()});

let install;
addEventListener("beforeinstallprompt",ev=>{
  ev.preventDefault();install=ev;
  $("install").replaceChildren(button("Install the stamp app","ghost",()=>{
    install?.prompt();install=null;$("install").replaceChildren();
  }));
});
if(/iPhone|iPad/.test(navigator.userAgent)&&!navigator.standalone)$("install").textContent="On iPhone, choose Share, then Add to Home Screen.";
async function installOffline(){
  try{
    if(!navigator.serviceWorker?.register)throw new Error("No offline support");
    await navigator.serviceWorker.register("./sw.js");
  }catch{
    $("download").hidden=true;
    $("offline").textContent="Offline saving isn’t available in this browser.";
  }
}
if(portable){
  // Open this file directly in a browser. It needs no asset host or worker.
  for(const id of ["paper-guide","ticket-guide","mint","send","download","install","welcome-bar","passalong"])if($(id))$(id).hidden=true;
  $("offline").textContent="This file holds all the trays. Print solo offline, or go online to stamp together. The links below open websites.";
  $("invite").textContent="Copy code";
  $("address").setAttribute("aria-label","Table code");
}else installOffline();
$("download").onclick=async()=>{
  const b=$("download");
  b.disabled=true;
  try{
    if(!navigator.serviceWorker?.controller)throw new Error("No cache");
    $("offline").textContent="Putting away the trays…";
    const worker=navigator.serviceWorker.controller;
    const packs=[...new Set(LIB.map(s=>s.pack).filter(Boolean))].map(packURL);
    await new Promise((resolve,reject)=>{
      const pair=new MessageChannel();
      const timer=setTimeout(()=>reject(new Error("Cache timeout")),30000);
      pair.port1.onmessage=ev=>{clearTimeout(timer);pair.port1.close();ev.data===true?resolve():reject(new Error("Cache failure"))};
      worker.postMessage({type:"save-trays",packs},[pair.port2]);
    });
    $("offline").textContent="All trays saved on this device. Live tables need a connection.";
  }catch{$("offline").textContent="Couldn’t save every tray. Reopen the app online and try again."}
  finally{b.disabled=false}
};
async function boot(){
  $("desk").inert=true;
  $("together").disabled=true;
  // Start the first block request while fonts and the original Noun art decode.
  await Promise.all([fontsReady(),allLoaded(),prepare(drawer("Mix")).catch(()=>{})]);
  const mix=await choose("Mix");
  if(!mix)await choose("Flowers");
  ready=true;book();
  if(mix)turn(0);
  if(mix){startPrint(0,true);proofButtons()}
  else{$("samples").hidden=true;showBase();failure()}
  status();
  addEventListener("hashchange",readAddress);
  if(location.hash)await readAddress();
  else if(!portable){
    let seen=false;
    try{seen=localStorage.getItem(welcomedKey)==="1"}catch{}
    if(!seen&&$("welcome-bar"))$("welcome-bar").hidden=false;
  }
}
window.__stamp={LIB,face,prepare};
boot();
})();
