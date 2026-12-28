// Each tile is real vector artwork. Keep the bloom upright as the stems underneath turn.
import {leaf, movable} from './model.js';

function svg(tag, attrs = {}) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  return node;
}

const ends = ['50 0','100 50','50 100','0 50'];
const bends = {3:'M50 0V26Q50 50 74 50H100',6:'M100 50H74Q50 50 50 74V100',
  12:'M50 100V74Q50 50 26 50H0',9:'M0 50H26Q50 50 50 26V0'};
function vine(mask) {
  if (bends[mask]) return bends[mask];
  return ends.map((end, d) => mask & (1 << d) ? 'M50 50L' + end : '').join('');
}

function daisy(index) {
  const group = svg('g', {class:'bloom'});
  const variant = index % 3;
  const count = [10,5,7][variant];
  const color = ['#ffefa9','#ff8575','#bcacff'][variant];
  const light = ['#fffde0','#ffb193','#efcbff'][variant];
  const petal = [
    'M50 51C19 23 55 2 60 23Q62 38 50 51Z',
    'M50 54C20 45 19 13 39 13Q47 12 50 19Q57 9 67 17C82 30 69 47 50 54Z',
    'M50 53Q24 42 50 10Q76 42 50 53Z'
  ][variant];
  for (let i = 0; i < count; i++) {
    const g = svg('g', {transform:'rotate(' + (i * 360 / count + 10) + ' 50 50)'});
    g.append(svg('path', {d:petal, fill:i%2 ? light : color}));
    g.append(svg('path', {d:'M50 50Q44 44 50 25Q54 34 50 50',fill:'#ffb323',opacity:.48}));
    group.append(g);
  }
  group.append(svg('circle', {cx:50,cy:50,r:11,fill:'#f39722'}));
  group.append(svg('circle', {cx:49,cy:48,r:8.5,fill:'#ffd356'}));
  for (let a = 0; a < 6; a++) group.append(svg('circle', {cx:50,cy:44,r:1.35,
    fill:'#fff3b5',transform:'rotate(' + a * 60 + ' 50 50)'}));
  return group;
}

function crescent() {
  const g = svg('g', {class:'moon'});
  g.append(svg('circle', {cx:50,cy:50,r:39,fill:'#151c4c',stroke:'#f8cb68','stroke-width':1.5}));
  g.append(svg('path', {d:'M59 22A29 29 0 1 0 78 57A26 26 0 0 1 59 22',fill:'#ffda78'}));
  g.append(svg('path', {d:'M61 31Q62 41 71 42Q62 43 61 53Q60 43 51 42Q60 41 61 31',fill:'#fffacb'}));
  return g;
}

function bud(index, mask) {
  const g = svg('g', {class:'bud', style:'transform:rotate(' + (Math.log2(mask)*90+180) + 'deg)'});
  const color = ['#ffde88','#ff836f','#b9a2ff'][index % 3];
  g.append(svg('path', {d:'M50 73C46 54 23 54 23 34Q38 27 50 43Q62 27 77 34C77 54 54 54 50 73', fill:'#466e92'}));
  g.append(svg('path', {d:'M50 61Q17 46 35 27L43 31L50 20L57 31L65 27Q83 46 50 61',fill:color}));
  g.append(svg('path', {d:'M50 61Q39 43 50 22Q60 43 50 61',fill:'#fffbe8',opacity:.54}));
  g.append(svg('path', {d:'M50 76Q48 51 24 44Q25 65 50 68Q72 66 77 44Q55 49 50 76',fill:'#68a7aa'}));
  return g;
}

export function tileArt(board, index) {
  const art = svg('svg', {viewBox:'0 0 100 100', 'aria-hidden':true, focusable:false});
  const mask = board.initial[index];
  const stem = svg('g',{class:'stem'});
  const d = vine(mask);
  for (const name of ['edge','vine','shine']) {
    stem.append(svg('path', {d, class:name, fill:'none','stroke-linecap':'butt'}));
  }
  if (movable(board, index)) {
    const turn = ends.findIndex((_, i) => mask & (1 << i) && !(mask & (1 << ((i+1)%4))));
    const twig = svg('g',{transform:'rotate(' + (90 * turn) + ' 50 50)',class:'twig'});
    twig.append(svg('path', {d:'M52 40Q53 17 78 16Q80 38 52 40'}));
    twig.append(svg('path', {d:'M53 39 70 24 57 40',fill:'#133d56',opacity:.5}));
    stem.append(twig);
  }
  art.append(stem);
  if (index === board.root) art.append(crescent());
  else if (leaf(mask)) art.append(bud(index, mask), daisy(index));
  return art;
}
