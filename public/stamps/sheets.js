/* The paper travels in the fragment. A camera roll image never goes here. */
(function (root) {
  "use strict";
  const MAX = 600;
  const b36 = n => Math.round(n).toString(36);
  const quoted = value => encodeURIComponent(String(value)).replace(/[._~-]/g, c=>"%"+c.charCodeAt(0).toString(16).toUpperCase());
  const number = s => typeof s==="string" && /^[0-9a-z]{1,8}$/.test(s) ? parseInt(s,36) : NaN;
  const coordinate = s => s.startsWith("-") ? -number(s.slice(1)) : number(s);
  const uint = (n,limit) => Number.isInteger(n) && n>=0 && n<=limit;
  const WORD = /^[0-5]~[A-Z0-9 .,!?&#@'\-]{1,24}$/;
  function encode({serial,sheet,shape,log,counter,photo}) {
    if(photo) throw new Error("A photograph is not a paper sheet");
    const hits = log.map(e=>{
      const q=[b36(e.k),b36(e.d),e.i,b36(e.x),b36(e.y),b36(e.s),b36(e.r*100+1000),b36(e.seed)];
      if(e.g!=null || e.reverse) q.push(e.g!=null ? quoted(e.g) : "");
      if(e.reverse) q.push("1");
      return q.join("-");
    });
    return "v2."+b36(serial)+"."+(sheet+shape*10)+"."+hits.join("_")+
      (counter ? ".c-"+quoted(counter.name)+"-"+b36(counter.t)+"-"+b36(counter.seed) : "");
  }

  // Reject a malformed sheet before fetching any art or replacing the current sheet.
  // Old drags occasionally crossed a canvas edge. Keep their overprint allowance.
  function decode(input,lib) {
    if(typeof input!=="string" || input.length>90000) return null;
    const header=/^v2\.([0-9a-z]+)\.([0-2]?[0-3])\.([^.]*)(?:\.c-([\s\S]*)-([0-9a-z]+)-([0-9a-z]+))?$/.exec(input);
    if(!header) return null;
    const [,num,paper,marks,who,time,seed] = header;
    const out={serial:number(num),sheet:+paper%10,shape:Math.floor(+paper/10),log:[],counter:null};
    if(!uint(out.serial,999999)) return null;
    try{
      const list=marks ? marks.split("_") : [];
      if(list.length>MAX) return null;
      for(const part of list) {
        // Captured pointer trails from the original pad can have signed coordinates.
        const match=/^([a-z0-9]+)-([a-z0-9]+)-([0-7])-(-?[a-z0-9]+)-(-?[a-z0-9]+)-([a-z0-9]+)-([a-z0-9]+)-([a-z0-9]+)(?:-([^-]*)(?:-(1))?)?$/.exec(part);
        if(!match) return null;
        const q=match.slice(1), [k,d,,,,s,r,seed]=q.map(number);
        const x=coordinate(q[3]),y=coordinate(q[4]);
        if(!lib[k] || !uint(d,100000) || !uint(Math.abs(x),8000) || !uint(Math.abs(y),8000) ||
           !uint(s,400) || s<1 || !uint(r,1700) || r<300 || !uint(seed,0xffffffff)) return null;
        const e={k,d,i:+q[2],x,y,s,r:(r-1000)/100,seed};
        if(q[9]) e.reverse=true;
        if(lib[k].gen) {
          const raw=decodeURIComponent(q[8]||"");
          if(lib[k].gen==="Word") {
            if(!WORD.test(raw)) return null;
            e.g=raw;
          } else {
            if(!/^\d{1,10}$/.test(raw) || !uint(+raw,0xffffffff)) return null;
            e.g=+raw;
          }
        } else if(q[8] || (q[8]==="" && !q[9])) return null;
        out.log.push(e);
      }
      if(who!=null) {
        const name=decodeURIComponent(who);
        if(name.length>24 || !uint(number(time),0xffffffff) || !uint(number(seed),0xffffffff)) return null;
        out.counter={name,t:number(time),seed:number(seed)};
      }
    }catch{return null}
    return out;
  }
  root.StampSheets={encode,decode,MAX};
})(globalThis);
