import { puzzles } from '../puzzles.js'

const cards = puzzles.filter(p => p.card)
const el = selector => document.querySelector(selector)
let index = 0, front = true

for (const [i,{card}] of cards.entries()) {
  const button = document.createElement('button')
  const img = document.createElement('img')
  img.src = card.key+'-portrait.png'
  img.alt = ''
  button.type = 'button'
  button.setAttribute('aria-label','Show '+card.name)
  button.append(img,document.createTextNode(card.serial))
  button.onclick = () => {
    if (index === i) { front = true; show() }
    else location.hash = i+1
  }
  el('nav').append(button)
}

function show() {
  const {card, title, color, copy} = cards[index]
  const side = front ? 'front' : 'back'
  const file = card.key+'-'+side+'.png'
  el('#art').src = file
  el('#art').alt = front ? card.alt : title+'. QR code for the game. '+color+' to play.'
  el('#label').textContent = card.serial+' / 07    ·    '+card.name+'    /    '+side
  el('#name').textContent = title
  el('#move').textContent = color+' to play. Find checkmate in one move.'
  el('#copy').textContent = '“'+copy+'”'
  el('#go').href = '../#'+(index+1)
  el('#save').href = file
  el('#save').download = file
  el('#flip').textContent = front ? 'Turn over' : 'Show front'
  el('#card').setAttribute('aria-label',el('#art').alt+' '+el('#flip').textContent)
  Array.from(el('nav').children).forEach((button,i)=>button.setAttribute('aria-pressed',i===index))
}
function openCard() {
  const n = Number(location.hash.slice(1))
  index = Number.isInteger(n) && n>=1 && n<=cards.length ? n-1 : 0
  front = true
  show()
}
el('#card').onclick = el('#flip').onclick = () => { front = !front; show() }
window.addEventListener('hashchange',openCard)
openCard()
