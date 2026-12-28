import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import test from "node:test";
import { route } from "../public/shelf/model.js";
import { dateBands, deskMove, gameAddress, gameRandom, hangShow, mix, museumDay, museumGames, museumTour, pairLabels, takePrints, typeCases, typeDeal, vaultClue, vaultOptions } from "../public/shelf/editions.js";
import { connectedPaint, lampDeal, lampLit, landFile, letterArc, mailRoom, mailRoute, memoryPath, neighbors, oneSwap, paintDeal, paintRegion, paintTip, pondTip, ponds, printTiles, slideMail, squares, trayPosition, turnWire } from "../public/shelf/boards.js";
import { galleryTables } from "../public/shelf/gallery.js";
import { actionTables } from "../public/shelf/action.js";
import { puzzleTables } from "../public/shelf/puzzles.js";

const read = name => readFileSync(new URL("../public/" + name,import.meta.url),"utf8");
const catalog = JSON.parse(read("shelf/catalog.json"));
const ids = catalog.cards.map(c => c.id);
const samples = Array.from({length:96},(_,i) => 12007+i*12347);

test("every game has a different credited plate, entry point, rules and working controller", () => {
  assert.equal(museumGames.length,16);
  for (const key of ["art","id","title","rules","number"]) {
    assert.equal(new Set(museumGames.map(g => g[key])).size,16);
  }
  assert.deepEqual(new Set(museumGames.map(g => g.art)),new Set(ids));
  assert.equal(museumGames.filter(g => g.duet).length,2);
  const handlers = {...galleryTables,...puzzleTables,...actionTables};
  assert.equal(new Set(Object.values(handlers)).size,15);
  for (const game of museumGames) {
    assert.deepEqual(route("#games/" + game.id), {mode:"games", key:game.id});
    if (game.id === "misfiled") continue;
    assert.equal(typeof handlers[game.id],"function",game.id);
    const key = game.id + "/79237";
    assert.deepEqual(route("#games/" + key),{mode:"games",key});
    assert.deepEqual(gameAddress(key),{game,seed:79237});
  }
  assert.deepEqual(route("#games"),{mode:"games",key:""});
  for (const tail of ["not-a-game","__proto__","/today","vault/0","vault/-3","vault/","double-take/01","in-tray/1234567890",
    "cat-nap/2/more","misfiled/7","keyhole/2e5","night-mail/%2F","https://are.na/","vault/\u202e0"]) {
    assert.throws(() => route("#games/"+tail),/game ticket/);
  }
  assert.match(read("arcade/index.html"),/href="\/shelf\/games\/"/);
  assert.match(read("links/index.html"),/href="\.\.\/shelf\/games\/"/);
});

test("UTC tours have three different untimed stops and shared deals never depend on the viewer's clock", () => {
  const yesterday = museumDay(Date.parse("2026-12-28T23:59:59Z"));
  assert.equal(museumDay(Date.parse("2026-12-29T00:00:00Z")),yesterday+1);
  const visited = new Set();
  for (let day = yesterday; day < yesterday+40; day++) {
    const tour = museumTour(day);
    assert.equal(tour.length,3);
    assert.deepEqual(tour,museumTour(day));
    assert.equal(new Set(tour.map(g => g.group)).size,3);
    for (const g of tour) {
      assert.notEqual(g.group,"Action");
      assert.equal(gameAddress(g.id,day).seed,day);
      assert.equal(gameAddress(g.id+"/"+day,day+1).seed,day);
      visited.add(g.id);
    }
  }
  assert.equal(visited.size,12);
  assert.deepEqual(mix(ids,gameRandom("vault",261)),mix(ids,gameRandom("vault",261)));
  assert.notDeepEqual(mix(ids,gameRandom("vault",261)),mix(ids,gameRandom("vault",262)));
});

test("pinboard deals omit pictures and private note metadata, and ambiguous label duplicates collapse", () => {
  const labels = pairLabels([
    {title:"  The   Cats   ",image:"https://example.org/never.jpg",href:"https://example.org/"},
    {title:"the cats"}, {title:"  "}, {title:"Café"}, {title:"Cafe\u0301"},
    {title:"1234567890123456789"}, {title:"12345678901234567zzzz"}
  ]);
  assert.deepEqual(labels,[{title:"The Cats"},{title:"Café"},{title:"12345678901234567…"}]);
});

test("exhibitions avoid overlapping dates, and every typesetter’s tray can spell its label including repeats", () => {
  assert.deepEqual(new Set(dateBands.flat()),new Set(catalog.cards.filter(c => c.date !== "Undated").map(c => c.id)));
  assert.deepEqual(new Set(typeCases.map(([id]) => id)),new Set(ids));
  const bands = new Map(dateBands.flatMap((band,i) => band.map(id => [id,i])));
  assert.equal(bands.get("lamp"),bands.get("pond"));
  assert.equal(bands.get("lamp"),bands.get("pens"));
  assert.equal(bands.get("after"),bands.get("neon"));
  for (const seed of samples) {
    const {wall,order} = hangShow(gameRandom("time-machine",seed));
    assert.deepEqual([...wall].sort(),[...order].sort());
    assert.notDeepEqual(wall,order);
    assert.equal(order.length,5);
    for (const [i,id] of order.entries()) if (i) assert.ok(bands.get(order[i-1]) < bands.get(id));
    for (const {word,tiles} of typeDeal(gameRandom("lost-type",seed))) {
      assert.match(word,/^[A-Z]{4,8}$/);
      assert.notEqual(word,tiles.join(""));
      assert.deepEqual([...word].sort(),[...tiles].sort());
    }
  }
});

test("print swaps converge and each memory route is a simple path on the page", () => {
  for (const seed of samples) {
    const tiles = printTiles(gameRandom("cut-room",seed));
    assert.equal(tiles.some((value,i) => value === i),false);
    for (let n=0; n<8 && oneSwap(tiles); n++) {
      const [a,b] = oneSwap(tiles);
      [tiles[a],tiles[b]] = [tiles[b],tiles[a]];
    }
    assert.deepEqual(tiles,squares(3));
    assert.equal(oneSwap(tiles),null);
    for (const length of [4,6,8]) {
      const path = memoryPath(length,gameRandom("carbon-copy",seed));
      assert.equal(new Set(path).size,length);
      for (let i=1;i<length;i++) assert.ok(neighbors(path[i-1],4).includes(path[i]));
    }
  }
});

test("Wet Paint never offers a target the player cannot reach", () => {
  for (const seed of samples) {
    const {board,par} = paintDeal(gameRandom("wet-paint",seed));
    assert.equal(new Set(board).size,4);
    assert.ok(par>0 && par<=35);
    let painting = board;
    for (let i=0; i<par; i++) {
      const next = paintRegion(painting,paintTip(painting));
      assert.ok(connectedPaint(next).size > connectedPaint(painting).size);
      painting = next;
    }
    assert.equal(connectedPaint(painting).size,36);
    assert.equal(paintTip(painting),undefined);
  }
});

test("a courier collects in transit and can deliver on the same move, even on the fallback floor", () => {
  const open = {start:0,walls:[],letter:2,slot:4};
  assert.deepEqual(slideMail(open,{at:0,loaded:false},1),{at:4,loaded:true});
  assert.deepEqual(slideMail({...open,letter:4,slot:2},{at:0,loaded:false},1),{at:5,loaded:true});
  assert.deepEqual(slideMail({...open,walls:[1]},{at:0,loaded:false},1),{at:0,loaded:false});
  for (const room of [mailRoom(() => 0),...samples.map(seed => mailRoom(gameRandom("night-mail",seed)))]) {
    assert.equal(new Set([room.start,room.slot,room.letter,...room.walls]).size,11);
    const steps = mailRoute(room);
    assert.ok(steps.length >= 4 && steps.length <= 9);
    let state = {at:room.start,loaded:false};
    for (const [i,dir] of steps.entries()) {
      const next = slideMail(room,state,dir);
      assert.notEqual(next.at,state.at);
      assert.ok(!room.walls.includes(next.at));
      assert.equal(mailRoute(room,next).length,steps.length-i-1);
      state = next;
    }
    assert.deepEqual(state,{at:room.slot,loaded:true});
  }
});

test("every Switchboard starts cold and can light the lamp with only clockwise rotations", () => {
  for (const seed of samples) {
    const {tiles,solution} = lampDeal(gameRandom("switchboard",seed));
    assert.equal(lampLit(tiles),false);
    for (const i of squares(4)) {
      let turns = 0;
      while (tiles[i] !== solution[i] && turns++ < 3) tiles[i] = turnWire(tiles[i]);
      assert.equal(tiles[i],solution[i]);
    }
    assert.equal(lampLit(tiles),true);
    tiles[0] = turnWire(tiles[0]);
    assert.equal(lampLit(tiles),false);
  }
});

test("the vault keeps the right code after every legal clue, with no duplicate pictures", () => {
  const set = ids.slice(0,6);
  const all = vaultOptions(set,[]);
  assert.equal(all.length,120);
  for (const answer of all) {
    const history = [];
    let left = all;
    while (left.length>1) {
      const guess = left[0], before = left.length;
      history.push({guess,...vaultClue(answer,guess)});
      left = vaultOptions(set,history);
      assert.ok(left.length < before);
    }
    assert.deepEqual(left[0],answer);
  }
});

test("a two-person Last Call move or a reply from the desk can only take one to three from one row", () => {
  for (const [row,count] of [[2,2],[-1,1],[0,4],[0,-1],[0,1.5],[3,1]]) assert.equal(takePrints([3,4,1],row,count),null);
  for (const seed of samples) {
    let rows = [5,6,7];
    const random = gameRandom("last-call",seed);
    for (let turn = 0; rows.some(Boolean); turn++) {
      assert.ok(turn < 18);
      const {row,many} = deskMove(rows,random);
      const next = takePrints(rows,row,many);
      assert.ok(next && next.filter((v,i) => v !== rows[i]).length === 1);
      rows = next;
    }
  }
});

test("throws reach their pads even against the wind, and every moving file stays inside the tray", () => {
  for (const seed of samples) for (const pond of ponds(gameRandom("pond-post",seed))) {
    const force = pondTip(pond);
    assert.ok(force >= 40 && force <= 100);
    assert.ok(Math.abs(letterArc(45,force,pond.wind).x-pond.x) <= pond.radius);
    assert.equal(letterArc(45,force,pond.wind,0).height,0);
    assert.ok(letterArc(45,force,pond.wind,.5).height > 0);
    for (const t of [0,100,1250,10000]) {
      const left = trayPosition(t,1000,52,seed%100/50);
      assert.ok(left >= 0 && left <= 48);
    }
  }
  const stack = {left:30,width:40};
  assert.equal(landFile(stack,80),null);
  assert.deepEqual(landFile(stack,12),{left:30,width:22});
  assert.deepEqual(landFile(stack,42),{left:42,width:28});
  assert.deepEqual(landFile(stack,30.5),stack);
});

test("the games use local assets, safe DOM operations and transient scores", () => {
  for (const module of ["games","editions","boards","museum-ui","souvenir","action","gallery","puzzles"]) {
    const source = read("shelf/" + module + ".js");
    assert.doesNotMatch(source,/innerHTML|insertAdjacentHTML|document\.write|localStorage|sessionStorage|indexedDB|sendBeacon|\bfetch\(|new WebSocket|XMLHttpRequest|\.eval\(/i);
  }
});

test("the static collection is a real directory with attributed art, local assets and a distinct canonical address", async () => {
  const { museumEntrance } = await import("../scripts/museum.mjs");
  const site = "https://officenoun.xyz";
  const { html,games } = museumEntrance(read("shelf/index.html"),catalog,site);
  assert.equal(games.length,16);
  assert.match(html,/<link rel="canonical" href="https:\/\/officenoun.xyz\/shelf\/games\/">/);
  assert.match(html,/data-entrance="games"/);
  assert.match(html,/<script type="module" src="\/shelf\/room.js"/);
  assert.match(html,/href="\/shelf\/games.css"/);
  assert.ok(html.includes('&lt;script type="module" src="./arena-shelf.js"&gt;'));
  assert.ok(html.includes('href="games.json"'));
  assert.doesNotMatch(html,/\b(?:href|src)="\.\.\//);
  assert.equal(html.match(/class="print-game"/g).length,16);
  const schema = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  assert.equal(schema.mainEntity.numberOfItems,games.length);
  for (const [i,item] of games.entries()) {
    assert.equal(schema.mainEntity.itemListElement[i].url,item.url);
    assert.equal(new URL(item.url).hash,"#games/" + item.id);
    assert.equal(new URL(item.picture.image).origin,site);
    assert.equal(item.picture.source,catalog.cards.find(c => c.id === item.art).href);
    assert.ok(html.includes('href="#games/' + item.id + '"'));
  }
  const cover = readFileSync(new URL("../public/shelf/museum.jpg",import.meta.url));
  assert.equal(cover.readUInt16BE(0),0xffd8);
});
