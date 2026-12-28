/* A short-lived print table on the same PointCast signal relay as /meeting/.
   Only the host numbers operations. A guest asks for the first missing number
   on join or reconnect. The sender's five-second echo is never a second press.
   No storage, chat, photo data, free text, or access to the solo sheet. */
(function (root) {
  "use strict";
  const LIMIT=72, WIDTH=15;
  const id=()=>Array.from(crypto.getRandomValues(new Uint8Array(12)),n=>n.toString(16).padStart(2,"0")).join("");
  const n=s=>parseInt(s,36);
  const digits=(v,len)=>v.toString(36).padStart(len,"0");
  const whole=(v,l,h)=>Number.isInteger(v)&&v>=l&&v<=h;
  const valid=key=>typeof key==="string" && /^table-[a-z0-9]{3,4}-[0-9a-f]{24}$/.test(key) && whole(n(key.split("-")[1]),1,100000);
  // A portable file can share the code across devices without exposing a
  // local file path. Only this exact invitation format reaches the relay.
  function invitation(input){
    if(typeof input!=="string"||input.length>160)return null;
    const key=input.trim().replace(/^(?:https:\/\/officenoun\.xyz\/stamps\/)?#/,"");
    return valid(key)?key:null;
  }
  const create=day=>"table-"+digits(day,3)+"-"+id();
  // One signal holds three presses. Day and serial are shared, tilt and
  // ink wear derive from the mark's random number, not from arrival time.
  function pack(e,lib) {
    if(!e || !whole(e.k,0,lib.length-1) || !lib[e.k] || lib[e.k].gen || e.g!=null ||
       !whole(e.i,0,7) || !whole(e.x,0,2400) || !whole(e.y,0,1600) ||
       !whole(e.s,30,286) || !whole(e.seed,0,0xffffffff)) return null;
    return digits(e.k,2)+digits(e.i+(e.reverse?8:0),1)+digits(e.x,3)+digits(e.y,3)+digits(e.s,2)+digits(e.seed%36**4,4);
  }
  function unpack(raw,lib,day) {
    if(typeof raw!=="string" || !/^[a-z0-9]{15}$/.test(raw)) return null;
    const ink=n(raw[2]),seed=n(raw.slice(11));
    const e={k:n(raw.slice(0,2)),d:day,i:ink%8,reverse:ink>=8,x:n(raw.slice(3,6)),y:n(raw.slice(6,9)),
      s:n(raw.slice(9,11)),seed,r:((seed%61)-30)/100};
    return pack(e,lib)===raw ? e : null;
  }
  const undoCode=at=>"zz"+digits(at,2)+"00000000000";
  function split(batch){
    return typeof batch==="string" && /^(?:[0-9a-z]{15}){1,3}$/.test(batch) ? batch.match(/.{15}/g) : [];
  }

  function connect(key,host,lib,ui,w=root){
    if(!valid(key)) throw new Error("Bad invitation");
    const [,date,room]=key.split("-"), day=n(date), owner=room.slice(0,8);
    const sid=(host?owner:id().slice(0,8))+id().slice(0,8), mine=sid.slice(0,8);
    const url="wss://pointcast.xyz/api/room?url="+encodeURIComponent("/officenoun/stamps/"+room)+"&sid="+sid;
    const rows=[], mineSent=new Set(),seen=new Set(),pending=new Map(),greetings=new Set();
    let ws=null,closed=false,connected=false,failed=0,retry=0,timeout=0,interval=0;
    let received=0,clock=0,next=0,goal=0,humans=0,greeted=false,challenge="",lastState="";
    let sent=[],lastSend=0,lastAsk=0,lastBeat=0,lastMove=0,ended=false;
    const now=()=>w.Date.now();
    const ready=()=>connected && greeted && !ended && (host||rows.length>=goal);
    const ownLast=()=>rows.findLastIndex(r=>r.mine && r.mark && !r.removed);
    const busy=()=>host ? rows.length-next : pending.size;
    function report(){
      const state={connected,host,humans,ended,ready:ready(),waiting:busy(),left:LIMIT-rows.length,
        canUndo:ready() && !pending.size && rows.length<LIMIT && ownLast()!==-1};
      const json=JSON.stringify(state);
      if(json!==lastState){lastState=json;ui.status(state)}
    }
    function draw(){
      const all=rows.filter(r=>r.mark&&!r.removed).map(r=>r.mark);
      // A guest sees their own ink immediately. Replace it in order as the host acknowledges.
      for(const raw of pending.keys()){
        const e=unpack(raw,lib,day);if(e)all.push(e);
      }
      ui.render(all);
      report();
    }
    function accept(code,from){
      if(rows.length>=LIMIT || rows.some(r=>r.code===code))return false;
      const mark=unpack(code,lib,day);
      if(!mark){
        if(!/^zz[0-9a-z]{2}0{11}$/.test(code))return false;
        const prior=rows[n(code.slice(2,4))];
        if(!prior?.mark||prior.removed || (host && prior.from!==from))return false;
        prior.removed=true;
      }
      rows.push({code,mark,from,mine:host?from===mine:mineSent.has(code)});
      pending.delete(code);
      if(rows.length===LIMIT) pending.clear();
      return true;
    }
    function readSignal(s){
      if(!s || typeof s.id!=="string" || s.id.length>80 || seen.has(s.id) ||
        typeof s.sid!=="string" || !/^[0-9a-f]{8}$/.test(s.sid) || s.sid===mine ||
        typeof s.event!=="string" || s.event.length>48)return false;
      seen.add(s.id);if(seen.size>300)seen.delete(seen.values().next().value);
      const cmd=s.event[0],data=s.event.slice(1);
      if(host){
        if(cmd==="q" && /^[0-9a-z]{2}[0-9a-f]{8}$/.test(data)){
          const want=n(data.slice(0,2));
          if(want<=rows.length && greetings.size<12){
            greetings.add(data.slice(2));
            next=Math.min(next,want);
          }
        }
        let changed=false;
        if(cmd==="p")for(const raw of split(data))changed=accept(raw,s.sid)||changed;
        return changed;
      }
      if(s.sid!==owner)return false;
      if(cmd==="h" && /^[0-9a-z]{2}([0-9a-f]{8})?$/.test(data)){
        const count=n(data.slice(0,2));
        if(count>LIMIT)return false;
        if(data.slice(2)===challenge)greeted=true;
        if(greeted){clock=now();goal=Math.max(goal,count)}
      }
      if(cmd==="a" && /^[0-9a-z]{2}/.test(data)){
        const start=n(data.slice(0,2)),chunk=split(data.slice(2));
        if(!chunk.length || start+chunk.length>LIMIT)return false;
        goal=Math.max(goal,start+chunk.length);
        if(greeted)clock=now();
        let changed=false;
        for(let i=0;i<chunk.length;i++){
          if(start+i===rows.length)changed=accept(chunk[i],owner)||changed;
        }
        return changed;
      }
      if(s.event==="end" && greeted){ended=true;pending.clear();return true}
      return false;
    }
    function receive(message){
      if(typeof message!=="string"||message.length>200000)return;
      let data;try{data=JSON.parse(message)}catch{return}
      if(!data||typeof data!=="object")return;
      received=now();
      if(whole(data.humans,1,100000))humans=data.humans;
      let changed=false;
      if(Array.isArray(data.signals)){
        for(const s of data.signals.slice(-80))changed=readSignal(s)||changed;
      }
      if(Array.isArray(data.peers)){
        ui.cursors(data.peers.slice(0,12).filter(p=>p&&typeof p.sessionId==="string" &&
          /^[a-f0-9]{8}$/.test(p.sessionId)&&p.sessionId!==mine&&whole(p.x,0,10000)&&whole(p.y,0,10000)));
      }
      if(changed)draw();
      if(ended){shutdown();return}
      tick();
    }
    function send(data){
      if(!connected || !ws || ws.readyState!==1)return false;
      try{ws.send(JSON.stringify(data));return true}catch{return false}
    }
    // The room allows 24 events per session over ten seconds, including
    // recovery messages. Batch strokes, throttle, and keep one slot for leaving.
    function tick(){
      if(!connected||closed||ended)return;
      const time=now();
      // Some browsers stay in CLOSING while waiting for the relay to return a close frame.
      if(ws?.readyState!==1 || time-received>16000){lost();return}
      if(!host && greeted && time-clock>13000){greeted=false;challenge=id().slice(0,8);lastAsk=0}
      sent=sent.filter(t=>time-t<10100);
      if(sent.length>=23||time-lastSend<120){report();return}
      const signal=event=>{
        if(!send({type:"signal",event}))return false;
        sent.push(time);lastSend=time;return true;
      };
      if(host){
        if(greetings.size || (next>=rows.length && time-lastBeat>3900)){
          const guest=greetings.values().next().value||"";
          if(signal("h"+digits(rows.length,2)+guest)){greetings.delete(guest);lastBeat=time}
        }else if(next<rows.length){
          const part=rows.slice(next,next+3);
          if(signal("a"+digits(next,2)+part.map(r=>r.code).join(""))){next+=part.length;lastBeat=time}
        }
      }else if(!greeted||rows.length<goal){
        if(time-lastAsk>3000 && signal("q"+digits(rows.length,2)+challenge))lastAsk=time;
      }else{
        const out=[...pending].filter(([,t])=>time-t>3000).slice(0,3).map(([c])=>c);
        if(out.length&&signal("p"+out.join("")))out.forEach(c=>pending.set(c,time));
      }
      report();
    }
    function submit(raw){
      if(!ready() || !raw || rows.length+pending.size>=LIMIT || pending.size>=12)return false;
      if(host){if(!accept(raw,mine))return false}
      else{
        if(mineSent.has(raw))return false;
        mineSent.add(raw);pending.set(raw,0);
      }
      draw();tick();return true;
    }
    function hang(){
      const sock=ws;ws=null;connected=false;greeted=false;humans=0;
      w.clearTimeout(timeout);
      if(sock)try{sock.close()}catch{}
      ui.cursors([]);report();
    }
    function lost(){
      if(closed||ended||retry)return;
      hang();
      retry=w.setTimeout(()=>{retry=0;dial()},Math.min(20000,700*2**Math.min(5,failed++)));
    }
    function dial(){
      if(closed||ws||ended)return;
      let socket;
      try{socket=ws=new w.WebSocket(url)}catch{lost();return}
      timeout=w.setTimeout(lost,10000);
      socket.onopen=()=>{
        if(ws!==socket)return;
        w.clearTimeout(timeout);connected=true;received=now();failed=0;
        lastAsk=lastBeat=0;challenge=id().slice(0,8);
        greeted=host;humans=1;tick();
      };
      socket.onmessage=e=>{if(ws===socket)receive(e.data)};
      socket.onerror=socket.onclose=()=>{if(ws===socket)lost()};
    }
    function resume(){if(w.document.hidden)return;if(!ws){w.clearTimeout(retry);retry=0;dial()}else tick()}
    function heartbeat(){send({type:"ping"})}
    function shutdown(){
      closed=true;
      w.clearInterval(interval);w.clearInterval(beat);w.clearTimeout(retry);
      w.document.removeEventListener("visibilitychange",resume);
      w.removeEventListener("online",resume);hang();
    }
    interval=w.setInterval(tick,120);
    const beat=w.setInterval(heartbeat,20000);
    w.document.addEventListener("visibilitychange",resume);
    w.addEventListener("online",resume);
    dial();
    return {
      press:e=>submit(pack(e,lib)),
      undo:()=>{const at=ownLast();return at>=0&&!pending.size&&submit(undoCode(at))},
      cursor:({x,y})=>{
        if(!ready()||now()-lastMove<90)return;
        lastMove=now();
        send({type:"cursor",x:Math.round(x*10000/2400),y:Math.round(y*10000/1600)});
      },
      close(){
        if(closed)return;
        if(host&&connected && sent.length<24)send({type:"signal",event:"end"});
        shutdown();
      }
    };
  }
  root.StampTable={connect,create,valid,invitation,pack,unpack,LIMIT};
})(globalThis);
