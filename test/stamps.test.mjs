import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import vm from "node:vm";
import { webcrypto } from "node:crypto";

const app = new URL("../public/stamps/", import.meta.url);
const read = path => readFileSync(new URL(path, app), "utf8");
const ctx = vm.createContext({ Image: class {}, crypto: webcrypto });
for (const file of ["carvings.js", "editions.js", "visits.js", "faces.js", "sheets.js", "table.js"]) {
  vm.runInContext(read(file), ctx, { filename: file });
}
const { StampFaces: faces, StampSheets: sheets, StampTable: tables } = ctx;
const { LIB, drawer, TRAYS, packURL } = faces;
const oldAlphabet = [
  "Daisy|Rose|Tulip|Sunflower|Poppy|Blossom|Fern|Lavender|Lily|Sprig|Forget-me-not",
  "APPROVED|PAID|RECEIVED|FILED|URGENT|VOID|COPY|CONFIDENTIAL|OUT TO LUNCH|GM|CC0|FRAGILE|AIR MAIL|FIRST CLASS|LOVE|THANK YOU|DONE|GOOD VIBES",
  "EL SEGUNDO|HOBOKEN|NEW YORK|TOKYO|SANTA BARBARA|THE LOOM|THE OFFICE|TEZOS|NEW JERSEY|EL SEGUNDO CA post|OFFICE NOUN post",
  "Frog|Owl|Racehorse|Cat|Bird|Fish|Bee|Snail|Butterfly|Skull|Mushroom|Dog",
  "Crown|Snowman|Flower|Ring|Skateboard|Mailbox|Volcano|Noodles|Plane",
  "Star|Heart|Check|Sun|Moon|Bolt|Smile|Arrow|Thumbprint",
  "∞ Word|∞ Bloom|∞ Rosette|∞ Critter|∞ Noun|∞ Monogram",
].join("|").split("|");

test("the first 76 IDs are frozen and each design has a home tray", () => {
  assert.deepEqual(Array.from(LIB.slice(0, oldAlphabet.length), s => s.n), oldAlphabet);
  assert.equal(LIB.length, 403);
  assert.equal(new Set(LIB.map(s => s.n)).size, LIB.length);
  const fixed = LIB.filter(s => !s.gen).length;
  assert.equal(fixed, 396);
  assert.equal(drawer("Make").length, 7);
  assert.match(read("index.html"), new RegExp('aria-label="' + fixed + ' stamps"'));
  assert.match(read("manifest.webmanifest"), new RegExp(fixed + " designs"));
  const trays = Array.from(TRAYS).filter(t => t !== "Mix");
  const all = trays.flatMap(t => Array.from(drawer(t)));
  assert.deepEqual(all.sort((a, b) => a - b), Array.from(LIB.keys()));
  assert.equal(drawer("Mix").length, 12);
  for (const id of drawer("Mix")) assert.ok(!LIB[id].pack || LIB[id].pack === "first");
});

test("all 218 cuts share their paths with any paired stamps and a failed tray can be retried", async () => {
  const blocks = new Map();
  for (const file of readdirSync(new URL("blocks/", app))) {
    const pack = "./blocks/" + file;
    for (const [name, path] of Object.entries(JSON.parse(read(pack)))) {
      assert.equal(blocks.has(name), false, name);
      blocks.set(name, pack);
      assert.match(path, /^M[\d.,a-zA-Z \n-]+[zZ]$/, name);
    }
  }
  assert.equal(blocks.size, 218);
  const drawn = LIB.filter(s => s.pack && !s.gen);
  assert.equal(new Set(drawn.map(s=>s.block||s.n)).size, blocks.size);
  for (const s of drawn) assert.equal(blocks.get(s.block||s.n), packURL(s.pack), s.n);
  const calls = [];
  ctx.Path2D = class {};
  ctx.fetch = async url => {
    calls.push(url);
    return { ok: calls.length !== 1, json: () => JSON.parse(read(url)) };
  };
  await assert.rejects(faces.prepare(drawer("Mix")), /Missing drawer/);
  await Promise.all([faces.prepare(drawer("Mix")), faces.prepare(drawer("Mix"))]);
  assert.deepEqual(calls, ["./blocks/first.json", "./blocks/first.json"]);
  await faces.prepare(LIB.flatMap((s, k) => s.gen ? [] : [k]));
  assert.equal(new Set(calls).size, 19);
  assert.equal(calls.length, 20);
});

const mark = (k = 196, seed = 100) => ({ k, seed, d: 20815, i: 3, x: 853, y: 805, s: 183, r: -.09 });
const paper = log => ({ serial: 83091, sheet: 0, shape: 0, log });
const decode = input => sheets.decode(input, LIB);

test("v2 sheets survive old links, off-edge trails, typography, reversed ink and oversized proofs", () => {
  const legacy = "v2.2n9c.0.0-g1y-0-ci-dw-50-rs-7ps_1y-g1y-4-181-6r-62-rs-3d-1%7EHI%20THERE";
  assert.equal(sheets.encode(decode(legacy)), legacy);
  assert.equal(decode(legacy + ".c-M.A.-Lee-s0f200-29").counter.name, "M.A.-Lee");
  assert.equal(decode("v2.1.0.0-1-2--z--6-30-rs-0").log[0].x, -35);
  const hits = LIB.map((s, k) => ({
    ...mark(k), reverse: true, s: k === 172 ? 382 : 310,
    g: s.gen === "Word" ? "4~HELLO-ME. #1" : s.gen ? 0xffffffff : undefined,
  }));
  for (const sheet of [0, 1, 2, 3, 4]) for (const shape of [0, 1, 2]) {
    const original = { ...paper(hits), sheet, shape, counter: { name: "J._-李 & Co", t: 1800000000, seed: 17 } };
    const encoded = sheets.encode(original);
    const copy = decode(encoded);
    assert.ok(copy);
    assert.equal(copy.counter.name, original.counter.name);
    assert.equal(copy.log.length, LIB.length);
    assert.equal(copy.log[70].g, "4~HELLO-ME. #1");
    assert.equal(sheets.encode(copy), encoded);
  }
});

test("a broken link never opens a partial sheet and a photo cannot become a URL", () => {
  const first = "0-g1y-0-ci-dw-50-rs-7ps";
  for (const bad of [
    "", "v2.xyz.44.", "v2.1.5.", "v2.1.15.", "v2.1.25.", "v2.1.0.zz-1-2-1-1-30-rs-0", "v2.1.0." + first + "_bogus",
    "v2.1.0." + first + "-unexpected", "v2.1.0." + first + "--2", "v2.1.0." + first + ".c-%xy-2-3",
    "v2.1.0." + first.replace("-0-", "-9-"), "v2.1.0." + first.replace("-50-", "-ghi-"),
    "v2.1.0.1y-1-3-0-0-3r-rs-1", "v2.1.0.1y-1-3-0-0-3r-rs-1-4%7E%3CIMG%3E",
    "v2.1.0." + Array(sheets.MAX + 1).fill(first).join("_"),
  ]) assert.equal(decode(bad), null, bad.slice(0, 64));
  assert.throws(() => sheets.encode({ ...paper([mark()]), photo: {} }), /photograph/);
});

test("live signals have a fixed width, bounded coordinates and no maker data", () => {
  assert.ok(tables.valid(tables.create(20815)));
  assert.ok(!tables.valid("table-g1y-anybody"));
  for (const [k, s] of LIB.entries()) {
    const e = { ...mark(k), reverse: true };
    const raw = tables.pack(e, LIB);
    if (s.gen) { assert.equal(raw, null); continue }
    assert.match(raw, /^[a-z0-9]{15}$/);
    const copy = tables.unpack(raw, LIB, 20815);
    assert.equal(copy.k, k);
    assert.equal(copy.reverse, true);
    assert.equal(tables.pack(copy, LIB), raw);
  }
  for (const bad of [{ x: -1 }, { y: 1601 }, { seed: 1.5 }, { i: 8 }, { g: "4~WORD" }, { k: 999 }, { s: 0 }]) {
    assert.equal(tables.pack({ ...mark(), ...bad }, LIB), null);
  }
  for (const raw of ["", "zz0000000000000", "00g0000003r0001", "070000zzz3r0001"]) {
    assert.equal(tables.unpack(raw, LIB, 20815), null);
  }
});

// A local echo relay with the same short history as the PointCast room.
// Each step represents one tick. No browser, network, real time or credentials.
function relay() {
  const key = tables.create(20815), sockets = [], signals = [], sent = [];
  const timers = new Map();
  let time = 1000000, seq = 0, nextTimer = 0;
  const delay = (fn, ms, loop) => {
    timers.set(++nextTimer, { fn, due: time + ms, loop });
    return nextTimer;
  };
  const events = { addEventListener() {}, removeEventListener() {} };
  const clock = {
    ...events,
    document: events,
    Date: { now: () => time },
    setInterval: (fn, ms) => delay(fn, ms, ms),
    setTimeout: (fn, ms) => delay(fn, ms),
    clearInterval: id => timers.delete(id),
    clearTimeout: id => timers.delete(id),
    WebSocket: class {
      constructor(url) {
        this.sid = new URL(url).searchParams.get("sid").slice(0, 8);
        this.readyState = 0;
        sockets.push(this);
        delay(() => { this.readyState = 1; this.onopen() }, 1);
      }
      send(data) {
        const { type, event } = JSON.parse(data);
        if (type !== "signal") return;
        assert.match(event, /^[a-z0-9]{1,48}$/);
        assert.ok(sent.filter(s => s.sid === this.sid && s.time > time - 10000).length < 24);
        const entry = { id: String(++seq), time, event, sid: this.sid };
        signals.push(entry);
        sent.push(entry);
      }
      close() { this.readyState = 3 }
    },
  };
  function participant(host) {
    const client = { log: [], state: {} };
    const connection = tables.connect(key, host, LIB, {
      render: marks => { client.log = Array.from(marks) },
      status: state => { client.state = state },
      cursors() {},
    }, clock);
    return Object.assign(client, connection, { socket: sockets.at(-1) });
  }
  function tick(steps = 1) {
    for (let i = 0; i < steps; i++) {
      time += 120;
      for (const [id, t] of [...timers]) if (timers.has(id) && t.due <= time) {
        if (t.loop) t.due = time + t.loop;
        else timers.delete(id);
        t.fn();
      }
      while (signals.length && signals[0].time < time - 5000) signals.shift();
      const open = sockets.filter(s => s.readyState === 1);
      const snapshot = JSON.stringify({ humans: open.length, signals, peers: [] });
      for (const socket of open) if (!socket.muted) socket.onmessage({ data: snapshot });
    }
  }
  return { participant, tick, signals, sockets, timers, sent };
}

test("late join, echoes, simultaneous presses and undo preserve the same printable copy", () => {
  const { participant, tick, signals, timers } = relay();
  const a = participant(true);
  tick();
  assert.ok(a.press(mark()));
  assert.equal(a.press(mark()), false);
  tick(60);
  assert.equal(signals.some(s => s.event.startsWith("a")), false);
  const b = participant(false);
  assert.equal(b.press(mark(100)), false);
  tick(12);
  assert.ok(b.state.ready);
  assert.deepEqual(a.log, b.log);
  assert.ok(b.press(mark(76, 104)));
  assert.ok(a.press(mark(90, 105)));
  assert.equal(b.undo(), false);
  tick(10);
  assert.equal(b.log.length, 3);
  assert.deepEqual(a.log, b.log);
  // A guest cannot replace a host batch or lift somebody else's stamp.
  signals.push({ id: "foreign", sid: b.socket.sid, event: "pzz0000000000000" });
  signals.push({ id: "forged", sid: b.socket.sid, event: "a03" + tables.pack(mark(208), LIB) });
  tick(3);
  assert.equal(a.log.length, 3);
  assert.deepEqual(a.log, b.log);
  assert.ok(b.undo());
  tick(10);
  assert.equal(b.undo(), false);
  assert.equal(a.undo(), true);
  tick(10);
  assert.equal(a.log.length, 1);
  assert.equal(a.log[0].k, 196);
  assert.deepEqual(a.log, b.log);
  a.close();
  tick(2);
  assert.ok(b.state.ended);
  assert.equal(b.press(mark()), false);
  b.close();
  assert.equal(timers.size, 0);
});

test("a lost batch, guest reconnect and a full table respect the signal budget", () => {
  const { participant, tick, sockets, sent } = relay();
  const a = participant(true), b = participant(false);
  tick(8);
  b.socket.muted = true;
  for (let i = 0; i < 12; i++) assert.ok(a.press(mark(180, i)));
  tick(61);
  b.socket.muted = false;
  tick(55);
  assert.deepEqual(b.log, a.log);
  assert.ok(b.press(mark(125, 32)));
  // A socket can linger in CLOSING without firing close. Recover before the idle timeout.
  b.socket.readyState = 2;
  tick(20);
  assert.equal(sockets.length, 3);
  assert.equal(sockets[2].sid, b.socket.sid);
  assert.ok(b.state.ready);
  assert.deepEqual(b.log, a.log);
  assert.equal(b.log.length, 13);
  for (let i = 13; i < tables.LIMIT; i++) assert.ok(a.press(mark(182, i)));
  tick(220);
  assert.equal(a.state.left, 0);
  assert.equal(b.state.left, 0);
  assert.equal(a.press(mark(191, 101)), false);
  assert.equal(b.undo(), false);
  assert.deepEqual(a.log, b.log);
  // No relay history is needed to rebuild a 72-stamp sheet in a third browser.
  const c = participant(false);
  tick(240);
  assert.equal(c.log.length, tables.LIMIT);
  assert.equal(c.state.ready, true);
  assert.deepEqual(c.log, a.log);
  assert.ok(sent.some(s => s.event.length === 48));
  a.close();
  b.close();
  c.close();
});

test("offline install, optional drawers and navigation stay inside the stamp pad", async () => {
  const home = "https://officenoun.xyz/stamps/";
  const handlers = {}, removed = [], groups = [], matches = [], answers = [];
  const cache = {
    async addAll(group) { groups.push(Array.from(group)) },
    async match(key) { matches.push(key); return key === home ? "saved pad" : undefined },
  };
  const self = {
    location: { href: home + "sw.js" },
    addEventListener(type, handler) { handlers[type] = handler },
    skipWaiting() {},
    clients: { claim() {} },
  };
  const caches = {
    async keys() { return ["stamp-v2", "office-noun-stamps-v2", "office-noun-stamps-v3", "office-noun-stamps-v4", "office-noun-stamps-v5", "office-noun-stamps-v6", "office-arcade-v1", "other"] },
    async open(name) { assert.equal(name, "office-noun-stamps-v6"); return cache },
    async delete(name) { removed.push(name) },
  };
  const fetch = () => { throw new Error("Offline") };
  vm.runInNewContext(read("sw.js"), { self, caches, fetch, URL, Response }, { filename: "sw.js" });
  const fire = (type, data = {}) => {
    let work;
    const capture = p => { work = p };
    handlers[type]({ waitUntil: capture, respondWith: capture, ...data });
    return work;
  };
  await fire("install");
  await fire("activate");
  assert.deepEqual(removed, ["stamp-v2", "office-noun-stamps-v2", "office-noun-stamps-v3", "office-noun-stamps-v4", "office-noun-stamps-v5"]);
  assert.deepEqual(groups[0].filter(f => f.includes("blocks/")), ["./blocks/first.json"]);
  for (const f of groups[0]) assert.ok(read(f === "./" ? "index.html" : f).length, f);
  const files = Array.from(new Set(LIB.map(s => s.pack).filter(Boolean)), packURL);
  const save = packs => fire("message", {
    data: { type: "save-trays", packs },
    ports: [{ postMessage: result => answers.push(result) }],
  });
  await save(["../arcade/", "./pad.js"]);
  await save(files);
  assert.deepEqual(answers, [true]);
  assert.deepEqual(groups[1], files);
  const open = (url, mode = "navigate", method = "GET") => fire("fetch", { request: { url, method, mode } });
  assert.equal(await open(home + "index.html?from=home"), "saved pad");
  assert.equal(await open(home + "?from=home"), "saved pad");
  assert.equal(open("https://officenoun.xyz/arcade/"), undefined);
  assert.equal(open("https://example.com/stamps/"), undefined);
  assert.equal(open(home + "pad.js", "cors", "POST"), undefined);
  assert.equal(open(home + "not-a-stamp.png"), undefined);
  const file = home + "blocks/animals.json?v=8";
  assert.equal((await open(file, "cors")).type, "error");
  assert.equal(matches.at(-1).url, file);
});

test("only a table code or its Office Noun invitation can open a shared table", () => {
  const key = tables.create(20815), path = "https://officenoun.xyz/stamps/#";
  for (const text of [key, "#" + key, path + key, " " + key + "\n"]) assert.equal(tables.invitation(text), key);
  for (const text of [undefined, "", key.toUpperCase(), key + "&solo", path + "v2.1.0.", "file:///folder/#" + key,
    "https://other.example/#" + key, "https://officenoun.xyz/fake/#" + key]) {
    assert.equal(tables.invitation(text), null);
  }
});

test("the standalone pad embeds both makers and all traced designs before the first print", async () => {
  const { portableStampPad } = await import("../scripts/stamps-portable.mjs");
  const html = portableStampPad();
  assert.doesNotMatch(html, /<link |<script [^>]*src=|href="\.\.\//);
  assert.match(html, /href="https:\/\/officenoun.xyz\/arcade\/"/);
  const scripts = Array.from(html.matchAll(/<script>\s*([\s\S]*?)<\/script>/g), m => new vm.Script(m[1]));
  assert.equal(scripts.length, 11);
  const env = vm.createContext({ Image: class {}, Path2D: class { constructor(d) { this.d = d } } });
  for (const s of scripts.slice(0, 7)) s.runInContext(env);
  assert.ok(env.NOUNS_ALL.bodies.length);
  assert.ok(env.STAMP_MAKERS.Butterfly);
  assert.equal(Object.keys(env.StampArchive).length, 218);
  assert.equal(env.StampFaces.LIB.length, LIB.length);
  // The first proof is followed by two more before their trays have ever been visited.
  for (const [k, design] of env.StampFaces.LIB.entries()) {
    if (!design.pack || design.gen || (k>=233 && !design.picture)) continue;
    let path;
    design.draw({ scale() {}, fill(p) { path = p } });
    assert.equal(path.d, env.StampArchive[design.n]);
    assert.equal(design.n, LIB[k].n);
  }
});

test("the visitor book covers the office register, credits collection pieces, and keeps the original IDs", async () => {
  const { stops, spreads, spread, dateLine } = ctx.StampVisits;
  assert.equal(LIB[232].n, "∞ Butterfly");
  assert.equal(LIB[233].n, "Froggos");
  assert.equal(LIB[305].n, "Arrival by air");
  assert.equal(LIB[306].n, "Departure by sea");
  assert.equal(LIB[307].n, "Frog in a frog");
  assert.equal(LIB[379].n, "Pink angler");
  assert.equal(stops.length, 84);
  assert.equal(new Set(stops.map(s=>s.id)).size, stops.length);
  assert.equal(new Set(stops.map(s=>s.cut)).size, stops.length);
  const register = JSON.parse(read("../../data/block.json"));
  for(const place of register.blocks){
    const stop = stops.find(s=>s.id===place.id);
    assert.equal(stop?.link,place.url,place.name);
  }
  for(const stop of stops){
    assert.equal(new URL(stop.link).protocol, "https:");
    const k=faces.index(stop.name), other=faces.index(stop.cut);
    assert.ok(k>=233);
    assert.equal(LIB[k].pair,other);
    assert.equal(LIB[other].pair,k);
    assert.equal(LIB[other].picture,true);
    assert.equal(LIB[k].pack,LIB[other].pack);
    if(stop.link.startsWith("https://officenoun.xyz/")){
      // CI runs before the build writes the office and Loom pages.
      const path=new URL(stop.link).pathname;
      const source={"/":"../../src/index.template.html","/loom/":"../../src/loom.template.html"};
      const p=read(source[path] ?? (".."+path+"index.html"));
      if(stop.artist)assert.ok(p.includes(stop.credit.split(" by ").pop()),stop.credit);
    }
  }
  assert.equal(stops.filter(s=>s.artist).length,52);
  const { portraitCuts }=await import("../scripts/stamps-nouns.mjs");
  const portraits=portraitCuts();
  for(const [name,cut] of Object.entries(portraits)){
    const pack=LIB[faces.index(name)].pack;
    assert.equal(JSON.parse(read("blocks/"+pack+".json"))[name],cut,name);
  }
  assert.equal(dateLine(0),"01 JAN 1970");
  assert.equal(dateLine(20815),"28 DEC 2026");
  assert.equal(dateLine(Date.UTC(2028,1,29)/86400000),"29 FEB 2028");
  const printed=[];
  for(const n of spreads.keys()){
    const log=spread(n,20815,faces.index);
    assert.equal(log.length,8);
    for(const e of log){
      assert.ok(e.x>0 && e.x<2400 && e.y>0 && e.y<1600 && e.s>0 && e.s<=400);
      assert.equal(e.d,20815);
      assert.ok(LIB[e.k] && !LIB[e.k].gen);
      if(LIB[e.k].stop)printed.push(LIB[e.k].n);
    }
    const encoded=sheets.encode({serial:112233,shape:0,sheet:4,log});
    assert.equal(sheets.encode(sheets.decode(encoded,LIB)),encoded);
  }
  assert.deepEqual(printed,Array.from(stops,s=>s.name));
});

test("all 74 new dies draw after a single preparation, including the two travel marks", async () => {
  const {portableStampPad}=await import("../scripts/stamps-portable.mjs");
  const env=vm.createContext({Image:class {},Path2D:class{constructor(d){assert.ok(d);this.d=d}}});
  for(const [,js] of portableStampPad().matchAll(/<script>\s*([\s\S]*?)<\/script>/g)){
    vm.runInContext(js,env);
    if(env.StampFaces)break;
  }
  const cuts=env.StampArchive;
  const dates=[];
  const drawn=[];
  const brush=new Proxy({
    measureText:()=>({width:20}),
    fillText(text){dates.push(text)},
    fill(path){if(path?.d)drawn.push(path.d)},
  },{get:(target,key)=>target[key]??(()=>{})});
  for(const design of env.StampFaces.LIB.slice(233)){
    drawn.length=dates.length=0;
    design.draw(brush,{d:20815});
    assert.deepEqual(drawn,[cuts[design.block||design.n]],design.n);
    assert.equal(dates.join("").includes("28 DEC 2026"),!design.picture,design.n);
  }
  for(const [w,h] of [[2400,1600],[1600,2200],[2000,2000]]){
    brush.createLinearGradient=()=>({addColorStop(){}});
    env.StampVisits.paper(brush,w,h,"004200");
    assert.ok(dates.join("").includes("004200"));
    dates.length=0;
  }
});

test("the printed album and web gallery lead back to both kinds of stamp", async () => {
  const file=read("passport/index.html");
  const {route,stops,spreads}=ctx.StampVisits;
  const refs=Array.from(file.matchAll(/href="\.\.\/#([^"]+)"/g),m=>m[1]);
  const ids=new Set(refs);
  const a=read("index.html");
  assert.ok(a.includes('href="../stamps/passport/"'));
  assert.ok(file.includes('href="tour.pdf"'));
  assert.ok(file.includes('content="https://officenoun.xyz/stamps/passport/card.jpg"'));
  assert.ok(readFileSync(new URL("passport/tour.pdf",app)).subarray(0,5).toString()==="%PDF-");
  for(const f of ["open.webp","seals.webp","cuts.webp"]){
    assert.equal(readFileSync(new URL("passport/"+f,app)).subarray(8,12).toString(),"WEBP");
  }
  assert.equal(ids.size,spreads.length+1+2*stops.length);
  assert.equal(route("tour",faces.index).n,0);
  for(const n of spreads.keys()){
    assert.ok(ids.has("tour-"+(n+1)));
    assert.equal(route("tour-"+(n+1),faces.index).n,n);
  }
  for(const [position,s] of stops.entries()){
    assert.ok(file.includes('href="'+s.link+'"'),s.credit);
    for(const [prefix,name] of [["stamp-",s.name],["cut-",s.cut]]){
      const id=prefix+s.id;
      assert.ok(ids.has(id),id);
      const {n,single}=route(id,faces.index);
      assert.equal(n,Math.floor(position/6));
      assert.equal(single.position,position);
      assert.equal(LIB[single.kind].n,name);
      assert.ok(drawer(LIB[single.kind].tray).includes(single.kind));
      const e={k:single.kind,x:110,y:610,s:165,i:3,seed:2134,d:20815,r:-.2};
      const network=tables.pack(e,LIB);
      assert.equal(tables.unpack(network,LIB,e.d).k,e.k);
    }
  }
  for(const hash of ["","tour-","tour-0","tour-15","tour-02","welcome-","welcome-nope","cut-","stamp-test","cut-../froggos","stamp-Froggos","stamp-teia?foo","table-123","v2.54.0."]){
    assert.equal(route(hash,faces.index),null,hash);
  }
  for(const [hash, theme] of [["welcome","office"],["welcome-froggos","froggos"],["welcome-tezzardz","tezzardz"],["welcome-buildings","buildings"]]){
    assert.equal(route(hash,faces.index)?.welcome,theme);
    const pack=ctx.StampVisits.welcome(theme,20815,faces.index);
    assert.equal(pack.marks.length,3);
    assert.ok(faces.index(pack.pick)>=0);
    for(const m of pack.marks){
      assert.ok(m.x>0 && m.x<1150, hash+" stays on left page");
      assert.ok(LIB[m.k] && !LIB[m.k].gen);
    }
    const encoded=sheets.encode({serial:223344,shape:0,sheet:4,log:pack.marks});
    assert.equal(sheets.encode(sheets.decode(encoded,LIB)),encoded);
  }
  const {portableStampPad}=await import("../scripts/stamps-portable.mjs");
  assert.ok(portableStampPad().includes('href="https://officenoun.xyz/stamps/passport/"'));
  assert.ok(portableStampPad().includes('href="https://officenoun.xyz/welcome/"'));
});
