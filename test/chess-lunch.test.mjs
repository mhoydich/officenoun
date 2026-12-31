import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { Chess } from '../public/chess/rules.js'
import { boardFor, puzzles } from '../public/chess/lunch/puzzles.js'

const read = path => readFileSync(new URL('../'+path, import.meta.url),'utf8')
const lunch = 'public/chess/lunch/'

test('the lunch break has fifteen different boards, each with just one mate', () => {
  assert.equal(puzzles.length,15)
  assert.equal(new Set(puzzles.map(p=>p.fen.split(' ')[0])).size,15)
  for (const p of puzzles) {
    const game = new Chess(p.fen)
    assert.equal(game.turn(),p.side)
    assert.ok(p.copy,p.title+' needs a line')
    assert.equal(p.color, p.side==='w' ? 'Gold' : 'Gray')
    const moves = game.moves({verbose:true})
    assert.ok(!moves.some(m=>m.promotion),'a promotion needs an additional choice')
    const mates = moves.filter(m=>{
      game.move(m)
      const mate = game.isCheckmate()
      game.undo()
      return mate
    })
    assert.deepEqual(mates.map(m=>[m.san,m.lan]),[[p.san,p.uci]],p.title)
  }
})

test('each picture card goes back to the same playable position on the full board', () => {
  const images = []
  puzzles.forEach(({card,fen,side,link},i)=>{
    if (i>=7) return assert.ok(!card && !link)
    assert.equal(card.serial,String(i+1).padStart(2,'0'))
    assert.ok(card.alt && card.key.startsWith(card.serial+'-'))
    for (const view of ['front','back','portrait']) images.push(card.key+'-'+view+'.png')
    assert.match(link,/^https:\/\/officenoun\.xyz\/chess\/#g=(?:[a-h][1-8][a-h][1-8])+&v=office&me=[wb]$/)
    const params = new URLSearchParams(new URL(link).hash.slice(1))
    assert.equal(params.get('me'),side)
    const game = new Chess()
    for (const move of params.get('g').match(/.{4}/g)) game.move(move)
    assert.equal(game.fen(),fen)
  })
  const files = readdirSync(new URL('../'+lunch+'cards/',import.meta.url))
  assert.deepEqual(files.filter(f=>f.endsWith('.png')).sort(),images.sort())
})

test('both games have invitations on the home page and permanent links', () => {
  const home = read('src/index.template.html'), links = read('public/links/index.html')
  for (const path of ['chess/lunch/','pickle/']) {
    assert.ok(home.includes('href="{{ASSET_PREFIX}}/'+path+'"'))
    assert.ok(links.includes('href="../'+path+'"'))
  }
  assert.ok(read('public/chess/index.html').includes('href="lunch/"'))
  for (const path of ['', 'cards/']) {
    const page = read(lunch+path+'index.html')
    assert.ok(page.includes('rel="canonical" href="https://officenoun.xyz/chess/lunch/'+path+'"'))
    assert.ok(page.includes("default-src 'none'"))
    const code = read(lunch+path+(path?'cards':'lunch')+'.js')
    assert.doesNotMatch(page+code,/innerHTML|fetch\(|localStorage|XMLHttpRequest|cookie|<iframe|<script[^>]+src="https?:/i)
  }
})

test('there is one board a day from December 31, and then they go round again', () => {
  assert.equal(boardFor(new Date(2026,11,31,0,1)),0)
  assert.equal(boardFor(new Date(2026,11,31,23,59)),0)
  for (let i=0;i<400;i++) assert.equal(boardFor(new Date(2026,11,31+i,12)),i%15)
  assert.equal(boardFor(new Date(2026,11,30,12)),14)
})
