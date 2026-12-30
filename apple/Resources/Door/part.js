// The app's rules, for a phone without the app. Tests/door.test.mjs holds them to it.
const { min, max, exp } = Math, NOTHING = { is: 'nothing' }, clamp = (low, x, high) => min(high, max(low, x))

/** Swift writes a dictionary as a list. */
const pairs = (list = []) => new Map(list.flatMap((one, i) => i % 2 ? [[list[i - 1], one]] : []))
export function unpack(world) {
	world.derby.picks = pairs(world.derby.picks)
	for (const key of ['answers', 'scores', 'streaks']) world.quiz[key] = pairs(world.quiz[key])
	return world
}

const HOW = { idle: 'quiet', listening: 'listen', playing: 'ring', celebrating: 'lovely', missed: 'oops' }
export function part({ room: { activeGame: game, players }, derby: race, bells, quiz }, you) {
	if (game === 'derby') return derby(race, players, you)
	if (game === 'jam') return { is: 'glass' }
	const { phase, question, answers, scores } = quiz, yours = game === 'bells' && bellsFor(you, players)
	if (yours.length) return { is: 'bells', yours, how: HOW[bells.phase] }
	if (game !== 'quiz') return NOTHING
	if (phase === 'lobby') return { is: 'quiz' }
	if (phase === 'podium') {
		const all = playing(quiz, players)
		return { is: 'podium', place: all.filter(one => one.points > (scores.get(you) ?? 0)).length + 1, of: all.length || 1 }
	}
	return question?.options.length ? { is: 'plates', round: quiz.roundIndex, answers: question.options.slice(0, 4), yours: answers.get(you) ?? null, right: phase === 'reveal' ? question.correctIndex : null } : NOTHING
}

/** The television only counts if somebody's been answering for it. */
const playing = ({ scores, streaks }, players) => players.filter(one => !one.isBot && (!one.isHost || streaks.has(one.id))).map(one => ({ ...one, points: scores.get(one.id) ?? 0 }))

export function derby({ phase, runners, picks, countdown, standings, winnerHorseID }, players, you) {
	const stalls = runners.map(({ id }) => ({ horse: id, others: players.filter(one => one.id !== you && picks.get(one.id) === id).map(one => one.colorHex) })), stall = stalls.find(one => one.horse === picks.get(you))
	const count = phase === 'countdown' ? clamp(1, countdown, 3) : null, over = phase === 'finished', mine = runners.find(one => one.id === stall?.horse), horse = mine?.id
	if (count || phase === 'paddock') return mine ? count ? { is: 'gate', horse, count } : { is: 'paddock', stall } : stalls.length ? { is: 'stable', stalls, count } : NOTHING
	if (!mine) return { is: 'rail', winner: winnerHorseID ?? null, over }
	if (!over && mine.finishSeconds == null) return { is: 'race', horse }
	return { is: 'home', horse, place: standings.indexOf(horse) + 1 || runners.filter(one => one.progress > mine.progress).length + 1, over }
}

export const button = ({ is, over, how }) => is === 'paddock' ? ['they’re off', 'derbyStartRace'] : over ? ['again', 'derbyReset'] : how === 'quiet' ? ['play us a tune', 'bellStart'] : is === 'quiz' ? ['ask us something', 'quizStart'] : is === 'podium' ? ['again', 'quizStart'] : []
export const busy = ({ is }) => is === 'gate' || is === 'race'

export function rests({ is, place, how, right, yours }, loud = 0) {
	const won = place === 1 ? 0.88 : 0.32
	return { stable: 0.2, quiz: 0.2, paddock: 0.4, gate: 0.1, race: 0.2 + 0.74 * loud, home: won, podium: won, glass: 0.24, bells: { quiet: 0.26, listen: 0.08, ring: 0.5, lovely: 0.75, oops: 0.04 }[how], plates: right != null && right === yours ? 0.7 : 0.12 }[is] ?? 0.3
}
export const bright = part => rests(part) > 0.6

export const patience = ({ room, derby, jam, bells, quiz }) => ({ derby: ['countdown', 'racing'].includes(derby.phase) && 2.5, jam: jam.isPlaying && 3, bells: !['idle', 'playing'].includes(bells.phase) && 3, quiz: ['question', 'reveal'].includes(quiz.phase) && 4 })[room.activeGame] || null

/** Swift puts words in order by their letters, however they're typed. */
const spelt = ({ name, id }) => [...name.normalize()].map(letter => letter.codePointAt(0).toString(16).padStart(6, 0)).join('') + ' ' + id

export const phones = players => players.filter(one => !one.isHost && !one.isBot).map(one => one.id)

/** The television keeps some bells for itself. They're dealt again, or nobody could finish a tune. */
export function bellsFor(you, players) {
	const dealt = new Map(players.filter(one => !one.isBot).sort((a, b) => spelt(a) < spelt(b) ? -1 : 1).map(one => [one.id, []])), all = [...dealt.values()], hands = phones(players)
	if (!hands.includes(you)) return []
	for (let i = 0; i < 6 || i < all.length; i++) all[i % all.length].push(i % 6)
	const held = hands.sort().map(id => dealt.get(id))
	for (let bell = 0; bell < 6; bell++) if (!held.some(one => one.includes(bell))) held.reduce((least, one) => one.length < least.length ? one : least).push(bell)
	return dealt.get(you).sort()
}

// It's a department, not a thing.
export const spoken = name => name.toLowerCase().replace(/^it$/, 'i.t.')

export const LETTERS = [...'CDEGA', 'C′'], INSTRUMENTS = ['marimba', 'bass', 'drums', 'bells', 'lead']
export const instrument = (you, players) => max(0, phones(players).indexOf(you)) % 5

const SCALES = [[60, 62, 64, 67, 69, 72, 74, 76], [60, 62, 64, 65, 67, 69, 71, 72], [57, 60, 62, 64, 67, 69, 72, 74]]
const midi = (note, scale) => note > 15 ? clamp(24, note, 108) : SCALES[scale][max(0, note) % 8] + 12 * (max(0, note) >> 3)

export function bars(one, scale) {
	if (one === 2) return ['kick', 'tom', 'snare', 'snap', 'hi-hat'].map((name, i) => ({ voice: [4, 7, 5, 8, 6][i], note: 0, name }))
	const pitches = new Map(), bass = one === 1 && 12
	for (let note = 15; note >= 0; note--) pitches.set(midi(note, scale) - bass, note)
	const all = [...pitches].sort((a, b) => a[0] - b[0])
	return (one > 2 ? all.slice(-10) : all.slice(0, 10)).map(([pitch, note]) => ({ voice: [3, 2, 4, 0, 1][one], note: bass ? pitch : note, name: 'C C# D D# E F F# G G# A A# B'.split(' ')[pitch % 12] + ((pitch / 12 | 0) - 1) }))
}

/** He listens to two beats at a time, because a gallop's long and short. */
export class Drum {
	given = 0; beats = 0; steady = 0; pace = 0; last = -9; sent = -9
	get loud() { return (1 - exp(-((this.beats / 2.2) ** 1.6))) * (0.8 + 0.2 * this.steady) }
	touch(time) {
		this.pass(time)
		const { gap, pace } = this, gone = time - this.last, two = gap && gap + gone
		if (gone <= 0.035) return
		this.last = time
		this.beats += 1 / 0.9
		this.gap = gone
		if (gone > 1.2) { this.gap = this.pace = 0; this.off = 1 }
		else if (two && pace) {
			this.off += (min(1, Math.abs(two / pace - 1)) - this.off) * 0.28
			this.steady = clamp(0, (0.16 - this.off) / 0.11, 1)
			this.pace += (two - pace) * 0.35
		} else if (two) this.pace = two
	}
	cheer(time) {
		this.pass(time)
		const short = this.loud - this.given, much = min(1, short / 0.16)
		if (short <= 0.1 || time - this.sent < 0.2) return null
		this.sent = time
		this.given += much * 0.16
		return much
	}
	pass(time) {
		const gone = max(0, time - (this.clock ?? time))
		this.clock = max(this.clock ?? time, time)
		this.beats *= exp(-gone / 0.9)
		this.given = max(0, this.given - gone * 0.32)
		if (time - this.last > 1.2) this.steady = 0
	}
}

export class Strum {
	left = 5; last = {}
	lets(bar, time) {
		this.left = min(5, this.left + 10 * max(0, time - (this.clock ?? time)))
		this.clock = time
		if (this.left < 1 || time - this.last[bar] < 0.07) return false
		this.left--
		this.last[bar] = time
		return true
	}
}

/** When every phone's answered, the first tells the television to get on with it. Twice would skip the answer. */
export class Nudge {
	due({ room: { activeGame, players }, quiz: { phase, question, roundIndex, answers, streaks, secondsRemaining } }, you, time) {
		const now = activeGame === 'quiz' && phase === 'question' && question && roundIndex + question.id, all = phones(players), host = players.find(one => one.isHost)?.id
		const waits = now && this.asked !== now && all[0] === you && secondsRemaining > 1 && all.every(id => answers.has(id)) && host && !answers.has(host) && !streaks.has(host)
		this.since = waits ? this.since ?? time : null
		if (!now) this.asked = null
		if (!waits || time - this.since < (roundIndex ? 1 : 4)) return false
		this.asked = now
		this.since = null
		return true
	}
}

export class Watch {
	pull = 1
	clear() { this.pull = 1; this.surge = this.front = false }
	see(now, you) {
		const { before, heard } = this, news = [], tell = (is, more) => { news.push({ is, ...more }) }, { recentNotes: notes, currentStep: step } = now.jam, game = now.room.activeGame
		this.before = now
		this.heard = new Set(notes.map(one => one.id))
		if (!before) return news
		if (before.room.activeGame !== game) { this.clear(); tell('game') }
		else if (game !== 'jam') this[game](before[game], now[game], you, tell, now)
		else {
			if (now.jam.isPlaying && step % 4 === 0 && before.jam.currentStep !== step) tell('beat')
			for (const { id, playerID: by, voice, note } of notes) if (!heard.has(id) && by !== you) tell('note', { by, high: voice > 3 ? (voice - 4) / 4 : clamp(0, (midi(note, 0) - 48) / 40, 1) })
		}
		return news
	}

	derby(before, now, you, tell) {
		const { phase, runners, countdown, elapsed } = now, ran = race => race.runners.find(one => one.id === now.picks.get(you)), mine = ran(now), fresh = before.phase !== phase
		if (phase === 'countdown') return (fresh || before.countdown !== countdown) && tell('knock', { count: clamp(1, countdown, 3) })
		if (phase === 'racing' && fresh) { this.clear(); tell('gate') }
		if (!mine || phase === 'paddock') return
		if (mine.finishSeconds != null) return ran(before)?.finishSeconds == null && tell('home', { place: derby(now, [], you).place })
		const others = runners.filter(one => one !== mine && one.finishSeconds == null), turns = (is, up, down) => { if (!this[is] && up) tell(is); this[is] = this[is] ? !down : up }
		if (phase !== 'racing' || elapsed <= 0.6 || !others.length) return
		const pace = others.reduce((sum, one) => sum + one.speed, 0) / others.length, ahead = mine.progress - max(...others.map(one => one.progress))
		if (pace > 0) this.pull += (mine.speed / pace - this.pull) * (1 - exp(-clamp(0, elapsed - before.elapsed, 0.25) / 0.25))
		turns('surge', this.pull > 1.05, this.pull < 1.01)
		turns('front', ahead > 0.008, ahead < -0.008)
	}

	bells(before, { highlightedBell: bell, entered, phase }, you, tell) {
		if (bell != null && (before.highlightedBell !== bell || entered.length > before.entered.length)) tell('bell', { bell })
		const is = before.phase !== phase && { playing: 'yours', celebrating: 'lovely', missed: 'oops' }[phase]
		if (is) tell(is)
	}

	quiz(before, { phase, roundIndex, answers, question, secondsRemaining: left }, you, tell, now) {
		const yours = answers.get(you), fresh = before.phase !== phase
		if (phase === 'question') { if (fresh || before.roundIndex !== roundIndex) tell(phase); else if (left !== before.secondsRemaining && left >= 1 && left <= 3 && yours == null) tell('hurry', { left }) }
		else if (fresh && phase !== 'lobby') tell(phase === 'podium' ? phase : yours != null && yours === question?.correctIndex ? 'right' : 'wrong', phase === 'podium' && { place: part(now, you).place })
	}
}

/** Up all at once, down slowly, and never more than three times a second. */
export class Shine {
	rests = 0; rest = 0; since = -9; left = [0, 0]
	flare(flare, time) {
		if (time - this.since < 0.4) { if (flare.much > (this.next?.much ?? 0)) this.next = flare; return }
		this.left = this.glow(time)
		Object.assign(this, { now: flare, since: time, next: null })
	}
	lit(time) {
		const gone = clamp(0, time - (this.clock ?? time), 0.25), { now } = this
		this.clock = max(this.clock ?? time, time)
		this.rest += (this.rests - this.rest) * (1 - exp(-gone / (this.rests > this.rest ? 0.3 : 0.6)))
		if (this.next && time - this.since >= 0.4) this.flare(this.next, time)
		else if (now?.more && time - this.since >= 0.68) this.flare({ ...now, more: now.more - 1 }, time)
		const [much, hot] = this.glow(time)
		return { much: min(1, this.rest + much), hot, color: this.now?.color ?? null }
	}
	glow(time) {
		if (!this.now) return [0, 0]
		const { much, lasts } = this.now, soft = this.calm ? 0.35 : 1, up = this.calm ? 0.3 : 0.04, age = time - this.since
		return [much - this.rest, much].map((to, i) => { const from = this.left[i], top = max(from, to * soft); return age < up ? from + (top - from) * max(0, age) / up : top * exp(-3 * (age - up) / lasts) })
	}
}

const FLARES = { game: [0.55, 0.7], gate: [1, 1.1], lovely: [1, 1.1], right: [1, 1.1], surge: [1, 0.9], front: [0.95, 0.7], bell: [0.5, 0.55], yours: [0.75, 0.8], beat: [0.38, 0.4], note: [0.3, 0.4], question: [0.5, 0.6], hurry: [0.35, 0.4] }
export function flare({ is, count, place }) {
	const [much, lasts, more = 0] = count ? [0.8 - 0.14 * count, 0.6] : place ? place === 1 ? [1, 1.2, 2] : [0.7, 0.8] : FLARES[is] ?? []
	return much ? { much, lasts, more } : null
}

const pick = (some, i) => some[Math.abs(i) % some.length]
const HOME = [
	['he’ll be unbearable.', 'he’d like you to know it was easy.', 'he wants to see that again.'],
	['he held the door for somebody.', 'so close he could smell it.'],
	['there’s a ribbon for that.', 'he thought there were two.'],
	['he had a nice time.', 'he ran his own race.'],
	['he stopped to say hello.', 'he saw a friend.'],
	['nobody told him it was a race.', 'he’s only here for the grass.']
]
export const placed = place => ('first second third fourth fifth sixth seventh eighth'.split(' ')[place - 1] ?? 'home') + '.'
export const homely = (place, race) => pick([...HOME[clamp(1, place, 6) - 1], ...place > 3 ? ['he says he likes a steady beat.'] : []], race)
export function answer(yours, right, round) {
	const it = `it was ${'abcd'[right] ?? 'none of them'}.`
	return yours == null ? it + ' you were thinking.' : yours === right ? pick(['you knew that.', 'look at you.', 'that’s right.', 'you’ve been reading the labels.'], round) : it + pick(['', ' i’d have said that too.', ' nobody saw.', ' it’s a big museum.'], round)
}
export const podium = (place, many) => many < 2 ? 'you’re the best in the room.' : place === 1 ? 'you can hold the torch next time.' : place === 2 ? 'that’s nearly all of them.' : place === many ? 'you were very good company.' : 'that’s better than i did.'

const called = ({ name, isHost }) => isHost ? 'the remote' : spoken(name).replace(/'/g, '’')
const all = ([one, two, ...more]) => called(one) + (two ? ' and ' + (more[0] ? 'two three four five six'.split(' ')[more.length - 1] + ' others' : called(two)) : '')
const again = them => `${all(them)} want${them[1] ? '' : 's'} another go.`
/** Whoever beat you, or whoever you beat. */
export function rival({ room: { activeGame: game, players }, derby: { phase, picks, standings }, quiz }, you) {
	const others = (game === 'quiz' ? playing(quiz, players) : players).filter(one => one.id !== you && !one.isBot)
	if (game === 'derby') {
		const place = standings.indexOf(picks.get(you)), behind = (...some) => standings.slice(...some).map(horse => others.filter(one => picks.get(one.id) === horse)).find(them => them[0])
		const first = place > 0 && behind(0, place), last = place >= 0 && phase === 'finished' && behind(place + 1)
		return first ? all(first) + ' got there first.' : last && (place ? `you beat ${all(last)}, though.` : again(last))
	}
	if (game === 'quiz' && quiz.phase === 'podium') {
		const best = max(...others.map(one => one.points)), them = others.filter(one => one.points === best), more = best - (quiz.scores.get(you) ?? 0)
		return them[0] && (more < 0 ? again(them) : all(them) + (more ? ' knew more.' : ' knew just as much.'))
	}
}

const HORSES = [
	'true copper: first horse in, first name on the wall. goes a little green in the rain.',
	'second coffee: the first one didn’t take. this one has.',
	'reply all: doesn’t like going anywhere on its own.',
	'casual friday: owns one shirt with a collar and won’t be wearing it.',
	'out of office: limited access to email. shows up anyway.',
	'paper jam: runs fine until somebody’s watching.',
	'per my last email: isn’t upset. it’s said so twice.',
	'lost badge: somebody had to let it in this morning.',
	'fire drill: leaves in a hurry, then stands in the parking lot.',
	'the other monday: no, not that one. the other one.',
	'snack drawer: second one down. everybody knows, nobody says.',
	'quick question: it’s never quick, and there’s usually two.'
]
export const horse = id => HORSES[(id % 12 + 12) % 12].split(': ')

export const say = (what, how = {}) => ({ [what]: typeof how === 'object' ? how : { _0: how } })
export function hello({ code, number, nonce, id, name, day }) {
	const key = sha256(letters(code + ':' + number)), pad = by => Array.from({ length: 64 }, (_, i) => key[i] ^ by), proof = [...sha256([...pad(0x5c), ...sha256([...pad(0x36), ...letters(nonce + ':' + id + ':' + name)])])].map(byte => byte.toString(16).padStart(2, 0)).join('')
	return { authRequest: { player: { id, name, nounDay: day, colorHex: 0, device: 'phone', isHost: false, isBot: false, isVerified: false, isReady: false }, proof } }
}
export const snag = reason => reason.includes('PIN') ? 'number' : reason.includes('full') ? 'full' : reason.includes('already in the room') ? 'twice' : 'lost'
export function tidy(name = '') {
	const trim = (text, spaces) => text.replace(RegExp(`^[${spaces}]+|[${spaces}]+$`, 'gu'), '')
	return trim([...trim(name, '\\p{Z}\\t-\\r\\x85\\u200b').replace(/[\p{Cc}\p{Cf}\p{Cs}]/gu, '')].slice(0, 18).join(''), '\\p{Zs}\\t') || null
}
const letters = text => new TextEncoder().encode(text)
export const somebody = () => '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, one => (one ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> one / 4).toString(16)).toUpperCase()

// Without https a page isn't given one of these, so here's one.
const primes = []
for (let n = 2; primes.length < 64; n++) if (primes.every(one => n % one)) primes.push(n)
const bits = root => root % 1 * 2 ** 32 | 0, ROUND = primes.map(n => bits(Math.cbrt(n))), turn = (x, n) => x >>> n | x << 32 - n
export function sha256(some) {
	const { length } = some, bytes = new Uint8Array((length + 8 >> 6) + 1 << 6), view = new DataView(bytes.buffer), w = []
	let state = primes.slice(0, 8).map(n => bits(n ** 0.5))
	bytes.set(some)
	bytes[length] = 128
	view.setUint32(bytes.length - 4, length * 8)
	for (let block = 0; block < bytes.length; block += 64) {
		let now = state
		for (let i = 0; i < 64; i++) {
			const [a, b, c, d, e, f, g, h] = now, x = w[i - 15], y = w[i - 2]
			w[i] = i < 16 ? view.getInt32(block + i * 4) : w[i - 16] + (turn(x, 7) ^ turn(x, 18) ^ x >>> 3) + w[i - 7] + (turn(y, 17) ^ turn(y, 19) ^ y >>> 10) | 0
			const one = h + (turn(e, 6) ^ turn(e, 11) ^ turn(e, 25)) + (e & f ^ ~e & g) + ROUND[i] + w[i] | 0, two = (turn(a, 2) ^ turn(a, 13) ^ turn(a, 22)) + (a & b ^ a & c ^ b & c)
			now = [one + two | 0, a, b, c, d + one | 0, e, f, g]
		}
		state = state.map((x, i) => x + now[i] | 0)
	}
	state.forEach((x, i) => view.setInt32(i * 4, x))
	return bytes.slice(0, 32)
}
