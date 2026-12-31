import { Chess } from '../rules.js'
import { boardFor, puzzles } from './puzzles.js'

const $ = id => document.getElementById(id)
const names = {k:'king',q:'queen',r:'rook',b:'bishop',n:'knight',p:'pawn'}
const symbols = {k:'♚',q:'♛',r:'♜',b:'♝',n:'♞',p:'♟'}
const colors = {w:'Gold', b:'Gray'}
const count = puzzles.length
const solved = new Set()
const cells = [], dots = []
const number = i => String(i+1).padStart(2,'0')
let game, puzzle, index, selected, options, outcome, last, focusSquare, shownDay

const board = $('board')
for (let k=0; k<64; k++) {
  const cell = document.createElement('button')
  cell.type = 'button'
  cell.onclick = () => {
    setFocus(cell.dataset.square)
    play(cell.dataset.square)
  }
  board.append(cell)
  cells.push(cell)
}
puzzles.forEach((p,i) => {
  $('jump').add(new Option(number(i)+' · '+p.title, String(i)))
  const dot = document.createElement('i')
  dots.push(dot)
  $('progress').append(dot)
})

function setFocus(square) {
  focusSquare = square
  for(const c of cells) c.tabIndex = c.dataset.square===square ? 0 : -1
}

board.addEventListener('keydown', e => {
  const i = cells.indexOf(e.target)
  if(i<0) return
  const col = i%8
  const moves = {
    ArrowUp: i>=8 ? i-8 : i, ArrowDown: i<56 ? i+8 : i,
    ArrowLeft: col ? i-1 : i, ArrowRight: col<7 ? i+1 : i,
    Home:i-col, End:i-col+7
  }
  if(e.key==='Escape' && !outcome) {
    e.preventDefault()
    unselect()
    say('Selection cleared. Choose another '+puzzle.color.toLowerCase()+' piece.')
    render()
  } else if(Object.hasOwn(moves,e.key)) {
    e.preventDefault()
    const next = cells[moves[e.key]]
    setFocus(next.dataset.square)
    next.focus()
  }
})
function render() {
  for(const [i,c] of cells.entries()) {
    const square = c.dataset.square
    const piece = game.get(square)
    const legal = options.some(m => m.to===square)
    const classes = ['cell']
    if((i%8 + Math.floor(i/8))%2) classes.push('dark')
    let desc = square+', '
    c.dataset.symbol = piece ? symbols[piece.type]+'\uFE0E' : ''
    if(piece) {
      classes.push(piece.color)
      classes.push('piece')
      c.style.setProperty('--x', ('kqrbnp'.indexOf(piece.type)*20)+'%')
      c.style.setProperty('--y', piece.color==='w' ? '0%' : '100%')
      desc += colors[piece.color]+' '+names[piece.type]
    } else desc += 'empty'
    if(square===selected) classes.push('choice')
    if(legal) {
      classes.push('legal')
      desc += piece ? ', capture' : ', legal destination'
    }
    if(last && square===last.from) {
      classes.push('marked')
      desc += ', moved from here'
    }
    if(last && square===last.to) {
      classes.push('finish')
      desc += ', moved here'
    }
    c.className = classes.join(' ')
    c.setAttribute('aria-label',desc)
    if(piece?.color===puzzle.side && !outcome) c.setAttribute('aria-pressed', String(square===selected))
    else c.removeAttribute('aria-pressed')
    c.setAttribute('aria-disabled',String(!!outcome))
  }
  setFocus(focusSquare)
  dots.forEach((dot,i) => dot.className = (solved.has(i) ? 'done ' : '') + (index===i ? 'here' : ''))
  $('tally').textContent = solved.size+' of '+count+' solved'
  $('side').textContent = puzzle.color+(outcome ? ' mates' : ' to move')
  $('next').textContent = index===count-1 ? 'First ↺' : 'Next →'
  $('solve').textContent = outcome ? 'Replay' : 'Solution'
  $('hint').disabled = !!outcome
  $('hint').style.opacity = outcome ? '.65' : '1'
}
function say(text,state='',heading='') {
  const el = $('status')
  el.dataset.state = state
  el.replaceChildren()
  if(heading) {
    const head = document.createElement('span')
    head.className = 'bold'
    head.textContent = heading
    el.append(head)
  }
  el.append(document.createTextNode(text))
}
function clue(show) {
  $('clue').hidden = !show
  $('hint').setAttribute('aria-expanded',String(show))
  $('hint').textContent = show ? 'Hide hint' : 'Hint'
}
function unselect() { selected = null; options = [] }
function play(square) {
  if(outcome) return
  const piece = game.get(square)
  if(square===selected) {
    unselect()
    say('Select a '+puzzle.color.toLowerCase()+' piece, then its destination.')
  } else if(piece?.color===puzzle.side) {
    const moves = game.moves({square,verbose:true})
    selected = moves.length ? square : null
    options = moves
    const label = puzzle.color+' '+names[piece.type]+' on '+square
    if(!selected) say(label+' has no legal moves. Try another piece.')
    else say(label+' can move to '+moves.map(m=>m.to).join(', ')+'.')
  } else if(!selected) {
    say('Start with a '+puzzle.color.toLowerCase()+' piece. Your side is at the bottom.')
  } else {
    const chosen = options.find(m => m.to===square)
    if(!chosen) say('That piece can’t go to '+square+'. Pick a marked square or a different piece.', 'wrong')
    else {
      const move = game.move(chosen)
      unselect()
      if(game.isCheckmate()) {
        solved.add(index)
        finish(move,'won')
        return
      }
      const reply = game.moves()[0]
      const feedback = reply ? move.san+' lets '+colors[game.turn()]+' play '+reply+'.' : move.san+' is stalemate.'
      game.undo()
      say(feedback+' The board is reset. Try again.','wrong')
    }
  }
  render()
}
function finish(move,mode) {
  unselect()
  outcome = mode
  last = move
  clue(false)
  const heading = mode==='won' ? 'Checkmate' : 'Solution'
  say(puzzle.why,mode,heading+' · '+move.san+'  ('+move.from+' → '+move.to+')')
  render()
}

function reset() {
  game = new Chess(puzzle.fen)
  unselect()
  last = outcome = null
  clue(false)
  focusSquare = cells.find(c=>game.get(c.dataset.square)?.color===puzzle.side).dataset.square
  say('Choose a '+puzzle.color.toLowerCase()+' piece, then a square. Can you checkmate in one move?')
  render()
}

function openPuzzle() {
  const n = Number(location.hash.slice(1))
  const today = boardFor(new Date())
  index = Number.isInteger(n) && n>=1 && n<=count ? n-1 : today
  shownDay = new Date().toDateString()
  $('today').hidden = index!==today
  $('notice').textContent = ''
  $('permalink').hidden = true
  puzzle = puzzles[index]
  const stamp = puzzle.card || puzzles[0].card
  const album = $('album')
  album.href = puzzle.card ? 'cards/#'+(index+1) : 'cards/'
  album.querySelector('img').src = 'cards/'+stamp.key+'-portrait.png'
  album.querySelector('span').textContent = puzzle.card ? 'Turn over the '+stamp.name.toLowerCase()+' card' : 'Seven picture cards'
  $('jump').value = String(index)
  $('jumpText').textContent = 'Puzzle '+number(index)+' / '+count
  $('title').textContent = puzzle.title
  $('side').style.setProperty('--side','var(--'+puzzle.color.toLowerCase()+')')
  $('quip').textContent = puzzle.copy ? '“'+puzzle.copy+'”' : ''
  $('quip').hidden = !puzzle.copy
  $('clue').textContent = puzzle.hint
  $('office').hidden = !puzzle.link
  if(puzzle.link) $('office').href = puzzle.link
  else $('office').removeAttribute('href')
  const files = puzzle.side==='w' ? 'abcdefgh' : 'hgfedcba'
  const ranks = puzzle.side==='w' ? '87654321' : '12345678'
  for(const [id,items] of [['files',files],['ranks',ranks]]) {
    $(id).replaceChildren(...[...items].map(item=> {
      const el = document.createElement('span')
      el.textContent=item
      return el
    }))
  }
  board.setAttribute('aria-label', 'Puzzle '+(index+1)+', '+puzzle.title+'. '+puzzle.color+' at the bottom. Mate in one.')
  for(const [i,cell] of cells.entries()) cell.dataset.square=files[i%8]+ranks[Math.floor(i/8)]
  reset()
}
$('plain').onclick = () => {
  $('plain').setAttribute('aria-pressed', String(board.classList.toggle('plain')))
}
$('copy').onclick = async () => {
  const n = index
  const url = new URL('#'+(n+1),location.href).href
  try {
    await navigator.clipboard.writeText(url)
    if (n===index) {
      $('notice').textContent = 'Puzzle link copied.'
      $('permalink').hidden = true
    }
  } catch {
    if (n!==index) return
    const field = $('permalink')
    field.hidden = false
    field.value = url
    $('notice').textContent = 'Copy the selected link.'
    field.focus()
    field.select()
  }
}
$('jump').onchange = () => {location.hash = Number($('jump').value)+1}
$('hint').onclick = () => clue($('clue').hidden)
$('retry').onclick = reset
$('solve').onclick = () => {
  if(outcome) { reset(); return }
  const uci = puzzle.uci
  finish(game.move({from:uci.slice(0,2),to:uci.slice(2,4)}),'shown')
}
$('next').onclick = () => {location.hash = (index+1)%count+1}
window.addEventListener('hashchange', () => {
  openPuzzle()
  window.scrollTo(0,0)
  $('jump').focus({preventScroll:true})
})
openPuzzle()
// A tab left open overnight moves on to the new day's board, unless it was opened on a particular puzzle.
document.addEventListener('visibilitychange', () => {
  if(!document.hidden && !location.hash && shownDay!==new Date().toDateString()) openPuzzle()
})
