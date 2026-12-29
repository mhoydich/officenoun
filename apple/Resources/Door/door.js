// The page: a lamp in your hand, and your part in whatever the television's up to.
import * as Q from './part.js'

const { min, max, abs, floor, round, exp } = Math, find = name => document.querySelector(name), all = name => [...scene.querySelectorAll(name)], make = (kind, set) => Object.assign(document.createElement(kind), set), clock = () => performance.now() / 1000
const brush = it => it.getContext('2d', { willReadFrequently: true }), stage = find('main'), light = find('canvas'), lamp = brush(light), ruler = brush(make('canvas'))
const calm = matchMedia('(prefers-reduced-motion)'), mouse = matchMedia('(pointer: fine)').matches, TINTS = [0xff704e, 0xffc446, 0x81ddc7, 0xb8b8ef, 0xff9fb0, 0x9de07c]

// people is everybody you might be, and the first one's you.
let page = 'you', scene = make('section'), part = {}, game, world, players = [], people = [], me = { colorHex: 0xffecb4 }, watch, drum
let seated, choosing, chosen, swapped, bill, swiping, stride = 0, pull = 0, far = 0, now = 0
const you = { id: Q.somebody() }, line = { tries: 0 }, since = {}, fingers = new Map(), shine = new Q.Shine(), strum = new Q.Strum(), nudge = new Q.Nudge()
const called = () => Q.tidy(you.typed) ?? people[0].name

const $ = (kind, set = {}, ...inside) => ({ kind, set, inside })
/** Whatever's there already stays. Only what's different changes. */
function fill(box, inside) {
	inside = inside.flat(9).filter(Boolean)
	const [first = ''] = inside
	if (!first.kind) { if (box.textContent !== first) box.textContent = first; return }
	inside.forEach(({ kind, set, inside }, i) => {
		const [tag, ...names] = kind.split('.'), old = box.children[i], it = old?.localName === tag && old.key === set.key ? old : make(tag)
		if (old !== it) old ? old.replaceWith(it) : box.append(it)
		set.className = names.join(' ')
		for (const name in set) if (it[name] !== set[name]) {
			it[name] = set[name]
			if (name[0] === '-') it.style.setProperty(name, set[name])
		}
		set.innerHTML || fill(it, inside)
	})
	while (box.children.length > inside.length) box.lastChild.remove()
}

function big(...lines) {
	let tall = -13, wide = 0, text = ''
	ruler.font = '700 100px Jost'
	for (const line of lines) {
		const { width, actualBoundingBoxAscent: up, actualBoundingBoxDescent: down } = ruler.measureText(line)
		text += `<text y="${tall + 13 + up}">${line}</text>`
		tall += 13 + up + down
		wide = max(wide, width)
	}
	return $('h1.big', { key: text, ariaLabel: lines.join(' '), innerHTML: `<svg viewBox="${-wide / 2} 0 ${wide} ${tall}">${text}</svg>` })
}

/** Drawings come in whole dots, so the squares stay square. */
function settle() {
	for (const it of all('.room')) it.style.setProperty('--sq', (floor(min(it.clientWidth / it.room[0], it.clientHeight / it.room[1]) * devicePixelRatio) || 1) / devicePixelRatio + 'px')
	for (const it of all('.fit, .under')) for (let much = 1; much > 0.5; much -= 0.05) {
		it.style.setProperty('--fit', much)
		if (it.scrollWidth <= it.clientWidth + 1 && it.scrollHeight <= it.clientHeight + 1) break
	}
}

const parts = color => [color >> 16, color >> 8 & 255, color & 255], ink = (color, much = 1) => `rgba(${color.map ? color : parts(color)}, ${much})`
const WHITE = [255, 250, 240], mix = (a, b, much) => a.map((one, i) => round(one + (b[i] - one) * much))
/** It's painted small and made big, so it's cheap. */
function shines({ much, hot, color }) {
	const { width: w, height: h } = light, tint = parts(color ?? me.colorHex), top = max(...tint), dark = tint.map(one => max(0, top - (top - one) * 1.6) * 0.86), race = part.is === 'race' && !calm.matches && drum.loud
	const fall = lamp.createRadialGradient(w / 2, h * 0.4, 0, w / 2, h * 0.4, max(h, w * 0.7) * (0.5 + 0.42 * much)), paint = (style, ...box) => { lamp.fillStyle = style; lamp.fillRect(...box) }
	for (let i = 0; i < 13; i++) {
		const out = i / 12
		fall.addColorStop(out, ink(out < 0.35 ? mix(tint, WHITE, min(1, 0.12 + 0.88 * hot) * (1 - out / 0.35)) : mix(tint, dark, min(1, out * 2.5 - 0.875)), min(1, 1.55 * much) * exp(-3.5 * out * out) * (i < 12)))
	}
	for (const style of ['#05060c', ink(mix(tint, WHITE, 0.7 * hot * hot), much ** 2.4), fall]) paint(style, 0, 0, w, h)
	for (let i = 0; i < 18 && race; i++) {
		const seed = i * 0.618, near = 0.45 + 0.55 * (seed * 7.13 % 1), long = w * (0.15 + 0.45 * near * race), x = w * 1.6 - (seed * 977 + far * near * 0.3) % (w * 2.2), tail = lamp.createLinearGradient(x, 0, x + long, 0)
		tail.addColorStop(0, ink(WHITE, 0.8 * near * race))
		tail.addColorStop(1, '#fff0')
		paint(tail, x, h * (0.05 + 0.55 * (seed % 1)), long, 0.5 + 0.6 * near)
	}
}

const dim = dot => dot >>> 1 & 0x7f7f7f | 0xff000000, pictures = {}, picture = src => pictures[src] ??= make('img', { src, onload: turn, onerror: () => setTimeout(() => delete pictures[src], 700) })
function draw(it, path, eyes = '', { heads = [[0, 0]], left = 0, top = 0, pose = '', change } = {}) {
	const { width: w, height: h } = it, image = picture(path), next = path + eyes + pose
	if (it.shown === next || !image.naturalWidth) return
	it.shown = next
	const on = brush(it)
	on.clearRect(0, 0, w, h)
	on.drawImage(image, -left, -top)
	const squares = on.getImageData(0, 0, w, h), dots = new Uint32Array(squares.data.buffer)
	// Everybody's eyes are in the same place, except for a few drawn by hand.
	if (eyes) for (const [x, y] of heads) for (const eye of [11, 18]) {
		const at = (y + 12) * w + x + eye, white = dots[at], black = dots[at + 3], rim = dots[at + 1 - w]
		if (white !== black && white === dots[at + 1 + w]) for (let i = 0; i < 16; i++) dots[at + (i >> 2) * w + i % 4] = eyes === 'up' ? i < 8 ? black : white : i >> 2 === 2 ? dim(rim) : rim
	}
	change?.(dots)
	on.putImageData(squares, 0, 0)
}
/** The empty squares on top. Some of them have ears. */
function over(day) {
	ruler.clearRect(0, 0, 32, 32)
	ruler.drawImage(picture(`/face/${day}.png`), 0, 0)
	return new Uint32Array(ruler.getImageData(0, 0, 32, 32).data.buffer).findIndex(Boolean) >> 5
}
const blinks = (t, who = 0) => !calm.matches && [4.1, 6.7].some(often => (t + who * 1.7) % often < 0.13) ? 'shut' : ''

const WON = [45, 50, 45, 380, 60], NO = [14, 110, 18], FEEL = { hoof: 11, key: 9, bar: 7, bell: 16, step: 6, knock: 14, gate: 32, surge: 24, front: 24, yours: 9, question: 9, hurry: 6, lovely: WON, right: WON, first: WON, oops: NO, wrong: NO }
let warm, saying
const feel = what => { if (warm && FEEL[what]) navigator.vibrate?.(FEEL[what]) }
function announce(words) {
	clearTimeout(saying)
	saying = setTimeout(() => { find('#aloud').textContent = words }, 400)
}

const send = message => { if (line.socket?.readyState === 1) line.socket.send(JSON.stringify(message)) }
function tell(what, how) {
	if (!line.token) return
	send({ action: { token: line.token, action: Q.say(what, how) } })
	since.asked ||= clock()
}
function hangUp() {
	clearTimeout(line.next)
	if (line.socket) { line.socket.onclose = line.socket.onmessage = null; line.socket.close() }
	line.socket = line.token = line.latest = line.pinged = null
}
function join() {
	hangUp()
	const it = line.socket = new WebSocket(`ws://${location.host}/room`)
	// Some phones never say it didn't work.
	line.next = setTimeout(dropped, 8000)
	it.onclose = dropped
	it.onmessage = ({ data }) => {
		line.heard = clock()
		line.pinged = 0
		// There are thirty a second, and only the last one matters.
		if (data.startsWith('{"world')) return line.latest = data
		const { challenge, authAccepted, authRejected, ping } = JSON.parse(data), why = authRejected && Q.snag(authRejected.reason)
		if (ping) send({ pong: ping })
		if (challenge) {
			const { nonce, roomCode: code } = challenge, { number } = line, old = line.code && line.code !== code
			line.code = code
			// It's a new number every time the room's opened.
			if (old || !number) return ask(old && 'old')
			send(Q.hello({ code, number, nonce, id: you.id, name: called(), day: people[0].day }))
		}
		if (authAccepted) arrived(authAccepted)
		if (why === 'number') return ask('wrong')
		if (why === 'full') { hangUp(); return go(why) }
		// There's another one of you in there, so be somebody else.
		if (why === 'twice') you.id = Q.somebody()
		if (why) dropped()
	}
}
function arrived({ sessionToken: token, player, snapshot }) {
	clearTimeout(line.next)
	Object.assign(line, { token, tries: 0, asking: bill = false, now: '' })
	since.away = 0
	me = player
	watch = new Q.Watch()
	feel('gate')
	shine.flare({ much: 1, lasts: 1.2 }, clock())
	if (page !== 'up') page = seated ? 'seat' : 'you'
	hear(snapshot)
	remember()
}
function dropped() {
	hangUp()
	if (document.hidden) return
	since.away ||= clock()
	line.next = setTimeout(join, min(4000, 80 * 3 ** line.tries++))
}
function ask(why) {
	hangUp()
	since.away = 0
	Object.assign(line, { why, number: '', asking: false })
	if (why === 'wrong') { feel(why); find('.tag')?.animate([0, -11, 9, -9, 6, 0].map(x => ({ transform: `translateX(${calm.matches ? 0 : x}px)` })), 430) }
	go('number')
	if (mouse) all('.tag')[0].focus()
}
/** So a reload doesn't cost you your seat. */
function remember() { try { sessionStorage.you = JSON.stringify([line.code, line.number, you, people[0], seated]) } catch {} }

function hear(next) {
	const t = clock(), was = part.is
	world = Q.unpack(next)
	line.told = t
	since.asked = 0
	players = world.room.players
	me = players.find(one => one.id === me.id) ?? me
	if (game !== world.room.activeGame) bill = false
	game = world.room.activeGame
	part = Q.part(world, you.id)
	if (part.is === 'race' && was !== 'race') { drum = new Q.Drum(); stride = 0; since.touched = t }
	if (part.is !== 'paddock') choosing = false
	if (part.round !== chosen?.round) chosen = null
	for (const spark of watch.see(world, you.id)) happened(spark, t)
	if (page === 'stopped') page = 'seat'
	const said = JSON.stringify([part, page, game, players, world.jam.scaleIndex, [...world.derby.picks]])
	if (said !== line.now) { line.now = said; turn() }
}
function happened({ is, bell, place, by, high, count }, t) {
	let lit = Q.flare({ is, place, count })
	if (is === 'bell') {
		// Only whoever's got the bell lights up, so the tune goes round the room.
		const mine = part.yours?.indexOf?.(bell), listen = part.how === 'listen'
		lit = mine >= 0 === listen && { much: listen ? 0.75 : 0.62, lasts: 0.5, color: TINTS[bell] }
		if (listen) flash(mine)
	}
	if (is === 'note') {
		const rods = all('.rod')
		passing(rods[round(high * (rods.length - 1))], 'drift', 'color: ' + ink(players.find(one => one.id === by)?.colorHex ?? 0))
	}
	if (page !== 'seat' && page !== 'up') return
	if (lit) shine.flare(lit, t)
	feel(place ? place === 1 ? 'first' : 'knock' : is === 'bell' || is)
	if (is === 'gate') announce('they’re off')
}

function passing(box, className, style) {
	const it = make('i', { className, style, onanimationend: () => it.remove() })
	box?.append(it)
}
function flash(i) {
	const it = all('.rod, .bell')[i]
	// It takes its time to start going, or bashing it would make it flash.
	it?.querySelector('.lit').animate([{ opacity: 1, offset: 0 }, { opacity: 0.9, offset: 0.34, easing: 'cubic-bezier(0, .7, .4, 1)' }], 1000)
	it?.querySelector('span')?.animate([0, 2.1, -1.5, 1, -0.7, 0.4, 0].map(turn => ({ transform: `rotate(${calm.matches ? 0 : turn}deg)`, filter: 'none' })), 740)
}
function touched(what, lit) {
	since.touched = clock()
	feel(what)
	if (lit) shine.flare({ much: 0.5, lasts: 0.5, ...lit }, since.touched)
}
function drummed(x = innerWidth * (stride % 2 ? 0.7 : 0.3), y = innerHeight * 0.84) {
	passing(stage, 'wave', `left: ${x}px; top: ${y}px`)
	touched('hoof')
	if (part.is !== 'race') return
	drum.touch(since.touched)
	stride++ || turn()
}
function pick(id) {
	if (part.count == null) tell('selectGame', game)
	tell('derbyPickHorse', id)
	choosing = false
	feel('key')
}
function strike(i, { voice, note }) {
	const t = clock()
	if (!(t - since.touched < 20)) tell('selectGame', game)
	if (!strum.lets(i, t)) return
	tell('jamPlayNote', { voice, note, velocity: 0.85 })
	flash(i)
	touched('bar', {})
}
function ring(i) {
	const bell = part.yours[i]
	if (part.how !== 'ring') return feel('step')
	tell('bellRing', bell)
	flash(i)
	touched('bell', { much: 0.85, lasts: 0.6, color: TINTS[bell] })
}
function choose(plate) {
	if (part.yours != null || part.right != null || chosen) return
	chosen = { round: part.round, plate }
	tell('quizAnswer', plate)
	touched('key', { much: 0.6, lasts: 0.6, color: TINTS[plate] })
	turn()
}
function swipe(way) {
	if (way > 0) people.push(people.shift()); else people.unshift(people.pop())
	pull += way * innerWidth
	since.changed = clock()
	feel('step')
	turn()
	announce(called())
}
function sit() {
	const who = find('.who'), foot = () => who.offsetTop + who.offsetHeight, from = foot()
	seated = true
	since.up = clock()
	feel('gate')
	remember()
	go('up')
	who.animate([{ transform: `translateY(${from - foot()}px)`, offset: 0 }], { duration: calm.matches ? 0 : 350, easing: 'ease-in-out' })
}
/** It doesn't say if it's gone back to its own front page, so ask for the game too. */
function start() {
	tell('selectGame', game)
	tell(Q.button(part)[1])
	feel('gate')
}
function retry() {
	line.tries = 0
	since.away = clock()
	join()
}
const again = () => { retry(); go(seated ? 'back' : 'you') }
const press = (says, onclick) => $('button.press', { onclick, keys: ['Enter'] }, says), begins = ([says] = Q.button(part)) => says && press(says, start), lights = colors => colors.map(color => $('i.dot', { '--tint': ink(color) }))
const room = (name, room, ...inside) => $('div.room.' + name, { room, '--wide': room[0] }, ...inside), sprite = (step, width = 32, height = 32) => $('canvas', { width, height, step })
const TORCH = '00111110022222002222200033300004440550444055554400555540000444000044400003330', SHADES = [, 0xffb4ecff, 0xff6eb0d4, 0xff346a8a, 0xff37292c, 0xff2383db], looks = () => page === 'back' || page === 'number'
const torch = dots => [...TORCH].forEach((one, i) => { if (+one) dots[598 + (i / 7 | 0) * 32 + i % 7] = looks() ? SHADES[one] : dim(SHADES[one]) })
function speak(lines, thing) {
	let i = 0
	return [lines.map(text => $('p', { key: text }, text.split(' ').map(word => $('span', { '--i': i++ }, word + ' ')))),
		$('div.row', {}, room('owl', [32, 32], sprite((it, t) => draw(it, blinks(t) ? '/owl-blink.png' : '/owl.png', '', { pose: looks(), change: torch }))), thing)]
}

function mirror() {
	const up = page === 'up', name = called().toLowerCase()
	return [up ? big('look', 'up') : $('i.lamp'), room('who', [32, up ? 32 : 30], [0, 1, -1].map(way => sprite((it, t) => {
		const { day } = people[(way + people.length) % people.length], walks = abs(pull) > 9 && !calm.matches, foot = walks ? floor(t * 5) & 1 : ''
		it.style.transform = `translate(${way * innerWidth + pull}px, calc(var(--sq) * ${walks && floor(t * 10) & 1 ? -1 : 0}))`
		draw(it, `/${up ? 'up' : 'face'}/${day}.png`, up || walks || way ? '' : blinks(t), { pose: foot, change: dots => { for (let i = 928; i < 1024 && walks; i++) if (i % 32 < 16 === !foot) dots[i] = 0 } })
	}))), !up && $('div.under', {},
		$('input.tag', { value: you.typed ?? '', placeholder: people[0].name, ariaLabel: 'your name', maxLength: 18, autocomplete: 'off', spellcheck: false, enterKeyHint: 'done', oninput() { you.typed = this.value; since.changed = clock(); turn() }, onkeydown({ key }) { if (key === 'Enter') this.blur() } }),
		$('div.row', {}, $('div', {}, $('p', {}, players.some(one => one.id !== me.id && one.name.toLowerCase() === name) ? `there’s another ${name} in here.` : (mouse ? 'press' : 'swipe') + ' to be somebody else.'),
			/iPhone/.test(navigator.userAgent) && $('a', { href: `officenoun://join/${line.code}/${line.number}`, onclick() { leave(); setTimeout(wake, 2500) } }, 'got the app? play in that instead.')), press('that’s me', sit)))]
}

const foyer = () => [looks() && $('i.beam'), $('div.under', {}, speak(...{
	back: [[since.late ? 'it was here a minute ago.' : 'where were we?']],
	stopped: [['the television’s stopped.', 'somebody might have the remote.'], press('carry on', () => tell('selectGame', game))],
	full: [['the room’s full.', 'eight’s as many as it holds, and the television’s one of them.'], press('try again', again)],
	lost: [['i’ve lost the television.', 'it’s probably only the wi-fi.'], press('look again', again)],
	number: [[line.asking ? 'one moment.' : { old: 'that’s an old number. look at the television again.', wrong: 'not that one. have another look.' }[line.why] ?? 'what’s the number on the television?'],
		$('input.tag', { value: line.number, placeholder: '······', inputMode: 'numeric', maxLength: 6, ariaLabel: 'the number', oninput() {
			line.number = this.value = this.value.replace(/\D/g, '')
			feel('key')
			if (line.number.length === 6) { line.asking = true; join(); turn() }
		} })]
}[page]))]

const stable = () => [$('h1.heading.fit', {}, part.count == null ? 'pick a horse.' : 'quick. they’re going.'), $('div.yard', {}, Q.derby(world.derby, players).stalls.map(({ horse: id, others }, i) =>
	$('button.stall', { onclick: () => pick(id), keys: [i + 1 + ''], ariaLabel: Q.horse(id).join(', ') + (others.length ? ` ${others.length} behind this one.` : '') },
		room('head', [28, 16], sprite((it, t) => draw(it, `/horse/${id}/still/0.png`, blinks(t, i), { left: 14, top: 10, change: dots => { dots[595] = 0 } }), 28, 22)), $('i.lamp'),
		$('div.door.fit', {}, $('b', {}, Q.horse(id)[0]), $('i.ledge', {}, lights(others))))))]

function stand() {
	const { is, place, stall, count, winner } = part, { day } = people[0], race = Q.busy(part), id = part.horse ?? stall?.horse ?? winner, [name, card] = Q.horse(id ?? 0), ears = over(day), word = count ? [, 'drum', 'up', 'look'][count] : place && Q.placed(place)
	const says = is === 'home' ? [Q.homely(place, world.derby.raceNumber)] : is === 'podium' ? [Q.podium(place, part.of)] : is === 'quiz' ? ['i’ve got eight questions.', 'they’re not all about owls.'] : [winner == null ? 'they’ve gone.' : name + ' got there first.', 'you can have a horse in the next one.']
	if (count) for (const step of [0, 1, 2, 3]) picture(`/horse/${id}/${step}/${day}.png`)
	return [word && big(word), room('who', id == null ? [32, 32 - ears] : [42, winner == null ? 41 - ears : 34], sprite((it, t) => {
		if (id == null) return draw(it, `/face/${day}.png`, blinks(t))
		const step = is === 'race' && stride ? stride & 3 : 'still'
		it.style.transform = `translateY(calc(var(--sq) * ${!race && !calm.matches && t % 5.9 < 0.3 ? 0.5 : 0}))`
		draw(it, `/horse/${id}/${step}/${winner == null ? day : 0}.png`, race ? count === 2 ? 'up' : '' : !calm.matches && t % 7.3 < 1.1 ? 'up' : blinks(t), { heads: [[14, 10], [-2, 5]] })
		if (race) it.parentNode.style.setProperty('--far', -far + 'px')
	}, ...id == null ? [] : [42, 45])), race ? $('button.pad', { land: drummed, tabIndex: -1, ariaLabel: 'drum. the faster you go, the harder your horse tries.' }) : $('div.under', {}, !stall ? speak(says, begins()) : [
		$('h1.name', {}, $('span', {}, name), lights(stall.others)), $('p', {}, card), $('div.row', {}, $('button.link', { onclick() { choosing = true } }, 'another one'), begins())
	]), race && mouse && !stride && $('p.hint', {}, 'any key will do.')]
}

const LEFT = 'asdfghjkl;'
function glass() {
	const one = swapped ?? Q.instrument(me.id, players), name = Q.INSTRUMENTS[one], bars = Q.bars(one, world.jam.scaleIndex)
	return [$('button.heading', { ariaLabel: `you’ve got the ${name}. swap it for something else.`, onclick() { swapped = (one + 1) % 5; feel('step') } }, `‹ ${name} ›`),
		$('div.rack', {}, bars.map((bar, i) => $('button.rod', { '--long': 1 - 0.34 * i / (bars.length - 1), ariaLabel: bar.name, keys: [LEFT[i]], land: () => strike(i, bar) }, $('i.lit'), $('i.edge', {}, mouse && $('b', {}, LEFT[i])))))]
}

const choir = () => [$('div.rack', { '--across': part.yours.length > 2 ? 2 : 1 }, part.yours.map((bell, i) => room('slot', [11.6, 10], $('button.bell', { '--tint': ink(TINTS[bell]), ariaLabel: `the ${Q.LETTERS[bell]} bell`, keys: [i + 1 + '', part.yours.length < 2 && ' '], land: () => ring(i) },
	$('i.lit'), $('i.desk'), $('span', {}, $('i.knob'), $('i.base'), $('i.dome', {}, Q.LETTERS[bell])))))),
	$('div.foot', {}, part.how === 'quiet' ? begins() : $('h1', { key: part.how }, { listen: 'listen.', ring: 'your turn.', lovely: 'lovely.', oops: 'not quite.' }[part.how]))]

function plates() {
	const { round, answers, right } = part, yours = part.yours ?? chosen?.plate, open = right == null
	return [$('h1.heading.fit', { ariaLabel: open ? world.quiz.question.prompt : null }, open ? '' : Q.answer(yours, right, round)), $('div.four', { key: round }, answers.map((text, i) => {
		const on = open ? yours == null ? 0.8 : i === yours ? 1 : 0.1 : i === right ? 1 : i === yours ? 0.3 : 0.06
		return $(on < 0.45 ? 'button.plate.off' : 'button.plate', { '--lit': on, '--tint': ink(TINTS[i]), land: () => choose(i), keys: ['abcd'[i], i + 1 + ''], ariaLabel: `${'abcd'[i]}, ${text}${i === right ? '. that was it.' : i === yours ? '. yours.' : ''}` }, $('b', {}, 'ABCD'[i]), $('span.fit', {}, text))
	}))]
}

const games = () => [[['derby', 'sunset downs', 'six horses. drum for yours.'], ['jam', 'el segundo jam', 'everybody plays something.'], ['bells', 'desk bell choir', 'ring it back, one at a time.'], ['quiz', 'office blitz', 'four plates. one’s right.']].map(([id, name, how]) =>
	$(id === game ? 'button.on' : 'button', { onclick() { bill = false; feel('gate'); tell('selectGame', id) } }, $('b', {}, name), $('span', {}, id === game ? 'it’s on now.' : how))), $('button', { onclick() { bill = !(page = 'you') } }, $('span', {}, `you’re ${called().toLowerCase()}. `), $('u', {}, 'be somebody else'))]

const PAGES = { you: mirror, up: mirror, stable, glass, bells: choir, plates, nothing: () => [] }, go = to => { page = to; turn() }
function turn() {
	if (!people[0]) return
	for (const { id } of world?.derby.runners ?? []) picture(`/horse/${id}/still/0.png`)
	const seat = page === 'seat', on = PAGES[page] ?? (!seat ? foyer : bill ? games : choosing ? stable : PAGES[part.is] ?? stand), name = on === stand ? game : on.name
	if (scene.name !== name) {
		const old = scene
		scene = make('section', { name, tabIndex: -1 })
		old.classList.add('gone')
		setTimeout(() => old.remove(), 150)
		stage.append(scene)
		if (old.contains(document.activeElement)) scene.focus({ preventScroll: true })
	}
	scene.className = `page ${on.name} ${page} ${seat && !bill ? part.is + ' ' + part.how : ''} ${(seat ? !bill && Q.bright(part) : page === 'up') && 'dark'}`
	scene.style.setProperty('--tint', ink(me.colorHex))
	fill(scene, [on(), seat && $(bill ? 'button.way.shut' : 'button.way', { onclick() { bill = !bill }, keys: ['Escape'], ariaLabel: bill ? 'close' : 'another game' }, on === stand && $('span', {}, 'another game'), $('i', {}, bill && '×'))])
	settle()
	const words = all('h1, .under p').map(it => it.ariaLabel ?? it.textContent).join(' ')
	if (words !== line.said) announce(line.said = words)
}

let painted, barred = 0
function frame(ms) {
	requestAnimationFrame(frame)
	const t = ms / 1000, gone = min(0.1, max(0, t - now))
	now = t
	if (line.latest) { const { _0 } = JSON.parse(line.latest).worldSnapshot; line.latest = null; hear(_0) }
	mind(t)
	if (!swiping) pull *= exp(-gone * 13)
	if (part.is === 'race' && !calm.matches) far += gone * drum.loud * 1500
	shine.rests = page === 'seat' ? choosing ? 0.2 : Q.rests(part, drum?.loud) : looks() ? 0.16 : { up: 0.92, you: line.token ? 0.4 : 0.06 }[page] ?? 0.05
	shine.calm = calm.matches
	const lit = shine.lit(t), key = [round(lit.much * 400), round(lit.hot * 400), lit.color ?? me.colorHex, far] + ''
	if (key !== painted) {
		painted = key
		shines(lit)
		if (t - barred > 0.15) { barred = t; document.body.style.background = find('[name=theme-color]').content = `rgb(${lamp.getImageData(light.width >> 1, 0, 1, 1).data.slice(0, 3)})` }
	}
	for (const it of all('canvas')) it.step(it, t)
}

function mind(t) {
	const away = since.away ? t - since.away : 0, late = away > 4.6, next = away > 13 ? 'lost' : seated && away > (page === 'up' ? 3 : 0.6) ? 'back' : page
	if (page !== 'lost' && (next !== page || late && !since.late)) { since.late = late; go(next) }
	stage.classList.toggle('hands', page === 'seat' && (part.is === 'gate' || t - since.touched < 2.6))
	if (!line.token) return
	if (page === 'up' && t - since.up > (Q.busy(part) ? 0.8 : 2.3)) go('seat')
	if (since.changed && (page === 'up' || t - since.changed > 0.3)) {
		since.changed = 0
		tell('updateAvatar', { name: called(), nounDay: people[0].day })
		remember()
	}
	const much = part.is === 'race' && drum.cheer(t), waits = Q.patience(world) ?? (since.asked && 3)
	if (much) tell('derbyCheer', much)
	if (nudge.due(world, you.id, t)) tell('quizNext')
	// If nobody answers it's the line, and if they do it's stopped.
	if (!line.pinged && t - line.heard > (waits ? 1.2 : 6)) { line.pinged = t; send({ ping: { _0: 1 } }) }
	if (line.pinged ? t - line.pinged > 2 : page === 'stopped' && since.asked && t - since.asked > 3) return dropped()
	if (page === 'seat' && !line.pinged && waits && t - max(line.told, since.asked || 0) > waits) { since.asked = 0; go('stopped') }
}

const under = target => target.closest?.('button, a, input')
function land(finger, it, ...at) {
	fingers.set(finger, it)
	since.land = now
	it.toggleAttribute('down', true)
	it.land(...at)
}
function lifted(finger) {
	const it = fingers.get(finger)
	fingers.delete(finger)
	if (![...fingers.values()].includes(it)) it?.removeAttribute('down')
}
stage.onpointerdown = ({ target, pointerId, clientX: x, clientY: y }) => {
	const it = under(target)
	warm = true
	if (it?.land) land(pointerId, it, x, y)
	if (!it && page === 'you') swiping = { x, pull }
}
onpointermove = ({ pointerId, clientX: x, clientY: y }) => {
	if (swiping) pull = swiping.pull + x - swiping.x
	const it = fingers.get(pointerId), next = it?.matches('.rod') && document.elementFromPoint(x, y)?.closest('.rod')
	if (next && next !== it) { lifted(pointerId); land(pointerId, next) }
}
onpointerup = onpointercancel = ({ pointerId, target, clientX: x }) => {
	lifted(pointerId)
	if (!swiping) return
	const went = x - swiping.x
	swiping = null
	if (abs(went) > 40 || abs(went) < 8 && target.closest?.('.who')) swipe(went > 40 ? -1 : 1)
}
// Or an iPhone gets out its magnifying glass.
stage.addEventListener('touchstart', event => { const it = under(event.target); if (!bill && (!it || it.land)) event.preventDefault() }, { passive: false })
stage.onclick = ({ target, detail }) => { if (!detail && since.land !== now) under(target)?.land?.(); turn() }
oncontextmenu = event => event.preventDefault()
onkeydown = onkeyup = event => {
	const { key, type, repeat, target } = event, down = type === 'keydown', it = all('button').find(one => one.keys?.includes(key)) ?? (key.length === 1 && find('.pad')), way = { ArrowRight: 1, ArrowLeft: -1 }[key]
	if (event.metaKey || event.ctrlKey || event.altKey || target.localName === 'input') return
	if (way && down && page === 'you') swipe(way)
	// Whatever's got the ring round it has the space bar and enter to itself.
	if (!it || repeat || under(target) && [' ', 'Enter'].includes(key)) return
	event.preventDefault()
	if (!down) lifted(key); else if (it.land) land(key, it); else it.click()
}

function leave() { send({ leave: { _0: you.id } }); hangUp() }
let resting
/** A phone that's been asleep doesn't know its line's been cut, so always get a new one. */
function wake() {
	clearTimeout(resting)
	fingers.clear()
	if (document.hidden) resting = setTimeout(leave, 20000); else if (page !== 'number' && page !== 'full') retry()
}
document.onvisibilitychange = wake
onpagehide = leave
onpageshow = event => { if (event.persisted) wake() }
const invited = () => { [, line.code, line.number] = location.hash.toUpperCase().match(/^#([A-Z0-9]{4})(\d{6})$/) ?? [] }
onhashchange = () => { leave(); invited(); again() }
// An iPhone doesn't always put the page back after the keyboard's gone.
addEventListener('focusout', () => scrollTo(0, 0))

async function begin() {
	find('#old').remove()
	const wait = ms => new Promise(done => setTimeout(done, ms))
	invited()
	try {
		const [code, number, was, who, sat] = JSON.parse(sessionStorage.you)
		if (!line.code || code === line.code) {
			Object.assign(line, { code, number })
			Object.assign(you, was)
			people = [who]
			if (seated = sat) { page = 'back'; since.away = clock() }
		}
	} catch {}
	await Promise.race([wait(1500), Promise.all([500, 700].map(font => document.fonts.load(font + ' 20px Jost')))])
	while (people.length < 2) try { people.push(...await (await fetch('/people.json')).json()) } catch { await wait(900) }
	new ResizeObserver(() => {
		light.width = stage.clientWidth / 4
		light.height = stage.clientHeight / 4
		painted = ''
		turn()
	}).observe(stage)
	// He's needed most when there's nobody to ask for him.
	picture('/owl.png')
	picture('/owl-blink.png')
	join()
	requestAnimationFrame(frame)
}
begin()
