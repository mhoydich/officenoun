import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { cp, mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import vm from "node:vm";
import { rules } from "../scripts/form-book.mjs";
import { buildHorsePages, register } from "../scripts/horse-pages.mjs";

const track = new URL("../public/track/",import.meta.url);
const w = await rules(), H = w.HORSES, R = w.RACE;
const src = name => readFile(new URL(name,track),"utf8");
const storage = new Map();
const localStorage = { getItem: key=>storage.get(key) ?? null, setItem: (key,data)=>storage.set(key,data) };
const box = vm.createContext({window:w,localStorage,URLSearchParams,Intl,TextEncoder});
for (const file of ["tickets","bring/choices","horse/practice"]) vm.runInContext(await src(file+".js"),box);
const P = w.PRACTICE, choice = w.CHOICES;
const plain = a => JSON.parse(JSON.stringify(a));
const seed = n => createHash("sha256").update("paddock"+n).digest("hex");

test("the full January card keeps the old entries, tickets and race number intact",()=>{
  const cards = w.TICKETS, race = cards.current(Date.parse("2026-12-28T12:00Z"));
  assert.equal(race.n,2893);
  assert.equal(new Date(race.off).toISOString(),"2027-01-03T23:01:55.000Z");
  assert.equal(race.free,0);
  assert.deepEqual([...R.field(877).runs],[12,13,14,2,4,6,8,9]);
  assert.deepEqual([...R.field(2893).runs],[12,13,14,15,16,17,18,19]);
  for (const [i,name] of ["back in five","nearly friday","stewball","refinery blues"].entries()) {
    const g = cards.read("#2893-"+(i+16),race.start).guest;
    assert.equal(g.horse.name,name); assert.equal(g.stall,5+i);
    assert.equal(cards.read("#877-"+(i+16),race.start).guest,undefined);
  }
  // Whizkinator and animal fries came after the first race filled up. The second goes in straight behind it.
  const second = cards.read("#2894-20",race.start).race;
  assert.equal(new Date(second.off).toISOString(),"2027-01-03T23:06:55.000Z");
  assert.equal(second.start,race.end); assert.equal(second.cutoff,race.cutoff);
  assert.deepEqual(plain(second.guests.map(g=>g.horse.name)).slice(0,2),["whizkinator","animal fries"]);
  // The rest are ours, named after the neighborhood. They step out for anybody who brings a horse, so their stalls still count as free.
  // Borrowed ladder was the first to go, for a horse from Greece.
  assert.deepEqual(plain(second.guests.slice(2).map(g=>[g.horse.from,g.horse.yields])),[...Array(3).fill(["the neighborhood",true]),["paraxenod",null],...Array(2).fill(["the neighborhood",true])]);
  assert.equal(second.guests[5].horse.name,"floga"); assert.equal(cards.read("#2894-28",race.start).guest.stall,6); assert.equal(cards.read("#2894-25",race.start).guest,undefined);
  assert.equal(second.guests.length,8); assert.equal(second.free,5);
  const stew = H[18];
  for (const pose of Object.values(w.HORSE_MAPS).flat()) {
    const colors = pose.map.split("\n").slice(1).flatMap((row,y) => Array.from(row,(k,x) => stew.markings(pose,x,y,k)));
    assert.ok(colors.filter(c => c==="#fbf8f0").length > 50);
  }
  // Floga's blanket stays on at every pace, and it's never on her head, her mane or her hooves.
  for (const pose of Object.values(w.HORSE_MAPS).flat()) {
    const worn = pose.map.split("\n").slice(1).flatMap((row,y) => Array.from(row,(k,x) => [k,x,H[28].markings(pose,x,y,k)])).filter(([,,c]) => c);
    assert.ok(worn.length > 100 && worn.every(([k,x]) => "bs".includes(k) && x < 34));
    assert.deepEqual([...new Set(worn.map(([,,c]) => c))].sort(),["#1f3f9a","#fbf8f0","#ffc02e"]);
  }
});

test("each number has a permanent page, picture, record and neighbors, with links across both ends",async t=>{
  const dir = await mkdtemp(join(tmpdir(),"horse-pages-"));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const folder=join(dir,"track","horse");
  await cp(new URL("horse/portraits",track),join(folder,"portraits"),{recursive:true});
  await buildHorsePages(dir,"https://officenoun.xyz");
  const page = path => readFile(join(folder,path,"index.html"),"utf8");
  const catalog = await page(""), canonical = n => "/track/horse/"+n+"/";
  assert.deepEqual([...catalog.matchAll(/<li><a href="([^"]+)"/g)].map(m=>m[1]),Array.from(H,(_,i)=>canonical(H.length-i)));
  const chain = JSON.parse(await readFile(join(folder,"chain.json"),"utf8"));
  assert.deepEqual(chain,register(H));
  const seen = new Set();
  for (let i=0;i<H.length;i++) {
    const n=i+1, html = await page(String(n)), h=H[i];
    assert.ok(html.includes('data-id="'+i+'"'));
    assert.ok(html.includes('id="name" dir="auto">'+h.name+'</h1>'));
    assert.ok(html.includes('id="prev" href="'+canonical(i||H.length)+'"'));
    assert.ok(html.includes('id="next" href="'+canonical(n%H.length+1)+'"'));
    assert.ok(html.includes('/track/book/'+(h.guest?"guests/":"")+'#horse-'+i+'"'));
    assert.ok(html.includes('property="og:image" content="https://officenoun.xyz/track/horse/portraits/'+n+'.png"'));
    const png = await readFile(join(folder,"portraits",n+".png"));
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[1000,800]);
    seen.add(createHash("sha256").update(png).digest("hex"));
    assert.ok(html.includes("id=\"still\""));
    assert.doesNotMatch(html, /noindex|undefined|NaN/);
    assert.equal(chain[i].previous,chain[i-1]?.hash??null);
    const {hash,...entry}=chain[i];
    assert.equal(hash,createHash("sha256").update(JSON.stringify(entry)).digest("hex"));
    assert.ok(html.includes(hash.slice(0,12)));
  }
  assert.equal(seen.size,H.length);
  const own = await page("yours");
  assert.match(own,/content="noindex"/);
  assert.doesNotMatch(own,/id="ticket"|id="still"|#horse-|id="parade"/);
  const later = register([...Array.from(H,h=>({...h,line:"other words",wins:1})),{...H[0],name:"new arrival"}]);
  assert.deepEqual(later.slice(0,-1),chain);
});

test("an existing maker link reaches the right numbered horse only when all its traits match",()=>{
  for (const [hash,n] of [["#n=nearly+friday&c=midnight&r=4&b=kristen",18],["#n=back+in+five&c=slime&r=41&b=kristen",17]]) {
    const h = choice.read(hash,true);
    assert.equal(choice.path(h),"/track/horse/"+n+"/");
    assert.equal(choice.path(h,true),"/track/horse/"+n+"/#race");
    for (const change of [{name:"Other horse"},{rider:5},{coat:3},{by:"somebody"}]) {
      const visitor = {...h,...change}, route = choice.path(visitor,true);
      assert.match(route,/^\/track\/horse\/yours\/#n=[^#]+&race=1$/);
      assert.deepEqual(plain(choice.read(route.slice(route.indexOf("#")),true)),visitor);
    }
  }
  for (const bad of ["","#n=fake&c=slime&r=100","#n=ok&c=no&r=1","#n=ok&c=slime","#n=ok&c=slime&r=2.5","#n=www.x&c=slime&r=0"]) {
    assert.equal(choice.read(bad,true),null);
  }
});

test("practice draw, optional starts, sprint, photo and ranking all agree and leave Sunday alone",()=>{
  const schedule = plain(w.GUEST_RACES), official = plain(R.run(2893,seed(0)).T);
  for (let k=0;k<68;k++) {
    const id=k%H.length, game=P.practice(id,seed(k)), base=Array.from(game.times());
    assert.equal(game.runs[game.you],id); assert.equal(new Set(game.runs).size,8);
    const card = Object.values(w.GUEST_RACES).reverse().find(r => r.runs.includes(id));
    assert.ok(card || !H[id].guest || H[id].yields || Object.values(w.DAY_RACES).some(r => r.runs.includes(id))); // one of ours that has given up its stall has no race on Sunday, and neither has one that only came for New Year's Day
    if (card) assert.deepEqual([...game.runs].sort((a,b)=>a-b),[...card.runs].sort((a,b)=>a-b));
    assert.deepEqual(Array.from(P.practice(id,seed(k)).times()),base);
    game.leave(-1);game.leave(P.gateWindow+1);game.sprint(P.stretch-1);game.sprint(P.close);
    assert.deepEqual(Array.from(game.times()),base);
    const atGate = game.positions(game.clock(275));
    game.leave(275);game.leave(1);
    assert.deepEqual(game.positions(game.clock(275)),atGate);
    const atTurn = game.positions(P.stretch);
    game.sprint(P.stretch);game.sprint(P.stretch);
    assert.deepEqual(game.positions(P.stretch),atTurn);
    const times = game.times();
    for (let i=0;i<8;i++) {
      const gain = i===game.you ? .46-.00036*275+.42 : 0;
      assert.ok(Math.abs(times[i]-(base[i]-gain)) < 1e-6);
      assert.ok(Math.abs(game.positions(times[i])[i]-R.DIST)<1e-6);
    }
    const final = game.order(), finish = Math.max(...times);
    assert.deepEqual(game.order(finish),final);
    assert.deepEqual(Array.from(final,i=>times[i]),Array.from(times).sort((a,b)=>a-b));
    assert.equal(game.order(Math.min(...times))[0],final[0]);
    assert.ok(game.clock(18000)>finish);
  }
  assert.deepEqual(plain(w.GUEST_RACES),schedule);
  assert.deepEqual(plain(R.run(2893,seed(0)).T),official);
});

test("a custom racer has seven real opponents and no official entry or extra network call",async t=>{
  const custom=choice.horse({name:"Not on the card",coat:9,rider:14,by:"me"});
  const id=H.push(custom)-1; t.after(()=>H.pop());
  const heat=P.practice(id,seed(70));
  assert.equal(heat.runs[heat.you],id);assert.equal(new Set(heat.runs).size,8);
  assert.equal(w.TICKETS.current(0,id),undefined);
  assert.ok(!P.practice(1,seed(80)).runs.includes(id));
  for(const file of ["horse/practice","horse/page","horse/scenes","horse/catalog","bring/choices"]) {
    assert.doesNotMatch(await src(file+".js"),/innerHTML|outerHTML|document\.write|fetch\(|sendBeacon|XMLHttpRequest|WebSocket|eval\(|document\.cookie/);
  }
});

test("care belongs to one horse and one browser, even with unusable storage",()=>{
  const key="horse.20", other="horse.19";
  assert.equal(P.record(key).values.feeds,0);
  P.record(key,s=>s.feeds++); P.record(key,s=>s.feeds++);
  assert.equal(P.record(key).values.feeds,2);
  assert.equal(P.record(other).values.feeds,0);
  storage.set(key,'{"races":-12,"wins":"5","pats":0.4,"best":210}');
  const {races,wins,pats,best}=P.record(key).values;
  assert.deepEqual([races,wins,pats,best],[0,0,0,210]);
  storage.set(key,"not json");
  assert.equal(P.record(key).values.races,0);
  box.localStorage={getItem(){throw Error("blocked")},setItem(){throw Error("blocked")}};
  const log=P.record(key,s=>s.brushes++);
  assert.equal(log.saved,false);assert.equal(log.values.brushes,1);
});
