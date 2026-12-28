import { readFileSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import { paperDeck } from "../scripts/museum-cards.mjs";
import { museumGames } from "../public/shelf/editions.js";
import { circuits, loopKey, nextStop } from "../public/shelf/circuits.js";

const read = file => readFileSync(new URL("../public/shelf/"+file,import.meta.url));
const catalog = JSON.parse(read("catalog.json"));
const html = paperDeck(catalog,"https://officenoun.xyz");
const cards = [...html.matchAll(/<article class="paper-card" data-letter="([A-P])">([\s\S]*?)<\/article>/g)];
const links = Object.fromEntries(cards.map(([,id,body]) =>
  [id,Array.from(body.matchAll(/data-to="([A-P])"/g),m => m[1])]));
const routes = circuits(links);

test("two cut sheets include the four games, the 16 makers and both halves of all 24 matches", () => {
  const sheets = html.split('<section class="sheet">').slice(1);
  assert.equal(sheets.length,2);
  for (const sheet of sheets) {
    assert.equal(sheet.match(/class="paper-card"/g).length,8);
    assert.equal(sheet.match(/class="directions"/g).length,1);
    assert.equal(sheet.match(/class="rule"/g).length,2);
    assert.equal(sheet.match(/class="qr"/g).length,1);
  }
  assert.equal(Object.keys(links).join(""),"ABCDEFGHIJKLMNOP");
  assert.equal(museumGames[0].art,"socks");
  const id = tag => museumGames[tag.charCodeAt(0)-65].art;
  for (const [,tag,body] of cards) {
    const card = catalog.cards.find(card => card.id === id(tag));
    assert.ok(body.includes('href="' + card.href.replaceAll("&","&amp;") + '"'));
    assert.ok(body.includes('src="' + new URL(card.image,"https://officenoun.xyz/shelf/").pathname + '"'));
    assert.equal(new Set(links[tag]).size,3);
    for (const neighbor of links[tag]) {
      assert.ok(links[neighbor].includes(tag));
      const n = catalog.files.findIndex(f => f.pair.includes(id(tag)) && f.pair.includes(id(neighbor)));
      assert.notEqual(n,-1);
      assert.ok(body.includes('data-to="' + neighbor + '"><b>' + String(n+1).padStart(2,"0") + '</b><span>' + catalog.files[n].title + '</span>'));
    }
  }
  assert.match(html,/href="https:\/\/officenoun.xyz\/shelf\/games\/cards\/"/);
  assert.doesNotMatch(html,/<(?:img|script)[^>]*src="https?:|<style|onload=|onclick=/i);
});

test("closing the loop needs 16 different prints and an actual final link to Socks", () => {
  assert.equal(routes.length,26);
  assert.equal(new Set(routes.map(loopKey)).size,13);
  for (const path of routes) {
    assert.equal(path[0],"A");
    assert.equal([...path].sort().join(""),"ABCDEFGHIJKLMNOP");
    for (let i=0;i<16;i++) assert.ok(links[path[i]].includes(path[(i+1)%16]));
    const reverse = "A" + [...path.slice(1)].reverse().join("");
    assert.ok(routes.includes(reverse));
    assert.equal(loopKey(reverse),loopKey(path));
  }
  assert.ok(!routes.includes("ABDFNJKHMOPEICGL")); // 16 prints but L cannot reach A
});

test("a hint can rescue every wrong turn, including a full row that ends at the wrong print", () => {
  const found = new Set();
  function play(walk) {
    if (routes.includes(walk)) return;
    const {undo,next} = nextStop(walk,routes,found);
    const prefix = walk.slice(0,walk.length-undo);
    assert.ok(prefix && next && routes.some(p => p.startsWith(prefix+next)));
    if (undo) assert.ok(!routes.some(p => p.startsWith(walk.slice(0,prefix.length+1))));
    for (const key of links[walk.at(-1)]) if (!walk.includes(key)) play(walk+key);
  }
  play("A");
});

test("following a fresh hint every turn discovers all 13 loops without repeats", () => {
  const found = new Set();
  for (let i=0;i<13;i++) {
    let walk = "A";
    while (walk.length<16) {
      const {undo,next} = nextStop(walk,routes,found);
      assert.equal(undo,0);
      assert.ok(links[walk.at(-1)].includes(next));
      walk += next;
    }
    assert.ok(routes.includes(walk));
    found.add(loopKey(walk));
    assert.equal(found.size,i+1);
  }
  assert.ok(links.A.includes(nextStop("A",routes,found).next));
});

test("the game has a printable copy and no scripted storage or third-party calls", () => {
  const pdf = read("museum-cards.pdf");
  assert.equal(pdf.subarray(0,5).toString(),"%PDF-");
  assert.ok(pdf.length < 4_000_000);
  const bytes = pdf.toString("latin1");
  assert.equal((bytes.match(/\/Type\s*\/Page\b/g)||[]).length,2);
  assert.doesNotMatch(bytes,/file:\/\/|office\.test|\/Users\//);
  assert.ok(html.includes('href="/shelf/museum-cards.pdf"'));
  assert.ok(read("games.js").toString().includes('"/shelf/games/cards/"'));
  assert.doesNotMatch(read("cards.js").toString(),/innerHTML|\.write\(|fetch\(|localStorage|sessionStorage|sendBeacon|XMLHttpRequest/);
});
