// The rules, with no page in them. They're the app's own, out of Core/, said again for a phone that hasn't got the app.
// Tests/door.test.mjs plays the television's real games and holds the two of them to the same answers.

const NOTHING = { is: 'nothing' }
const clamp = (low, x, high) => Math.min(high, Math.max(low, x))
const pick = (some, i) => some[Math.abs(i) % some.length]

// ---- What the television says

/** Swift writes a dictionary that's kept by people as a list: person, thing, person, thing. */
function pairs(list) {
  const map = new Map()
  for (let i = 1; i < (list?.length ?? 0); i += 2) map.set(list[i - 1], list[i])
  return map
}

/** A world that's just come in, made ready to ask about. */
export function unpack(world) {
  world.derby.picks = pairs(world.derby.picks)
  for (const key of ['answers', 'scores', 'streaks']) world.quiz[key] = pairs(world.quiz[key])
  return world
}

// ---- Part: what your part in it is, this minute. It's worked out from the television's world and who you are, and nothing else

export function part(world, you) {
  const { activeGame, players } = world.room
  switch (activeGame) {
    case 'derby': return derby(world.derby, players, you)
    case 'jam': return { is: 'glass' }
    case 'bells': return bells(world.bells, players, you)
    case 'quiz': return quiz(world.quiz, players, you)
    default: return NOTHING
  }
}

export function derby(race, players, you) {
  const stalls = race.runners.map(({ id }) => ({ horse: id, others: players.filter(one => one.id !== you && race.picks.get(one.id) === id).map(one => one.colorHex) }))
  const mine = stalls.find(stall => stall.horse === race.picks.get(you)), stable = count => stalls.length ? { is: 'stable', stalls, count } : NOTHING
  if (race.phase === 'paddock') return mine ? { is: 'paddock', stall: mine } : stable(null)
  if (race.phase === 'countdown') {
    const count = clamp(1, race.countdown, 3)
    return mine ? { is: 'gate', horse: mine.horse, count } : stable(count)
  }
  const over = race.phase === 'finished', runner = mine && race.runners.find(one => one.id === mine.horse)
  if (!runner) return { is: 'rail', winner: race.winnerHorseID ?? null, over }
  if (!over && runner.finishSeconds == null) return { is: 'race', horse: runner.id }
  // If the list's got lost on the way, it's by who's furthest along.
  const place = race.standings.indexOf(runner.id) + 1 || race.runners.filter(one => one.id !== runner.id && one.progress > runner.progress).length + 1
  return { is: 'home', horse: runner.id, place, over }
}

const HOW = { idle: 'quiet', listening: 'listen', playing: 'ring', celebrating: 'lovely', missed: 'oops' }
function bells(choir, players, you) {
  const yours = bellsFor(you, players)
  return yours.length ? { is: 'bells', yours, how: HOW[choir.phase] } : NOTHING
}

function quiz(quiz, players, you) {
  if (quiz.phase === 'lobby') return { is: 'quiz' }
  if (quiz.phase === 'podium') {
    // The television's down as playing, but it only counts if somebody's been answering for it.
    const everybody = players.filter(one => !one.isBot && (!one.isHost || quiz.streaks.has(one.id))), points = quiz.scores.get(you) ?? 0
    return { is: 'podium', place: everybody.filter(one => one.id !== you && (quiz.scores.get(one.id) ?? 0) > points).length + 1, of: Math.max(1, everybody.length) }
  }
  if (!quiz.question?.options.length) return NOTHING
  // The television sends the answer along with the question. It stays in here until everybody can see it.
  return { is: 'plates', round: quiz.roundIndex, answers: quiz.question.options.slice(0, 4), yours: quiz.answers.get(you) ?? null, right: quiz.phase === 'reveal' ? quiz.question.correctIndex : null }
}

/** What the button would say, and what it would do. There isn't always one. */
export function button(part) {
  if (part.is === 'paddock') return { says: 'they’re off', does: { derbyStartRace: {} } }
  if (part.over && (part.is === 'home' || part.is === 'rail')) return { says: 'again', does: { derbyReset: {} } }
  if (part.how === 'quiet') return { says: 'play us a tune', does: { bellStart: {} } }
  if (part.is === 'quiz') return { says: 'ask us something', does: { quizStart: {} } }
  if (part.is === 'podium') return { says: 'again', does: { quizStart: {} } }
  return null
}

/** Both hands are busy, so there's nothing on the phone to press by accident. */
export const busy = part => part.is === 'gate' || part.is === 'race'

/** How bright it is to be here, with nothing going on. While you're drumming, that's up to you. */
export function rests(part, loud = 0) {
  switch (part.is) {
    case 'stable': case 'quiz': return 0.2
    case 'paddock': return 0.4
    case 'gate': return 0.1
    case 'race': return 0.2 + 0.74 * loud
    case 'home': case 'podium': return part.place === 1 ? 0.88 : 0.32
    case 'glass': return 0.24
    case 'bells': return { quiet: 0.26, listen: 0.08, ring: 0.5, lovely: 0.75, oops: 0.04 }[part.how]
    case 'plates': return part.right != null && part.right === part.yours ? 0.7 : 0.12
    default: return 0.3
  }
}
/** There's so much light that anything written on it has to be dark. */
export const bright = part => rests(part) > 0.6

/** How long the television can go without saying anything before something's wrong. When nothing's running it's got nothing to say. */
export function patience({ room, derby, jam, bells, quiz }) {
  switch (room.activeGame) {
    case 'derby': return derby.phase === 'countdown' || derby.phase === 'racing' ? 2.5 : null
    case 'jam': return jam.isPlaying ? 3 : null
    case 'bells': return bells.phase === 'idle' || bells.phase === 'playing' ? null : 3
    case 'quiz': return quiz.phase === 'question' || quiz.phase === 'reveal' ? 4 : null
    default: return null
  }
}

// ---- Shares: who's got what. Every phone works it out for itself from the same list, so they all agree and nobody has to ask

/** Swift puts words in order by their letters, however they were typed. */
function order(a, b) {
  const one = [...a.normalize()], two = [...b.normalize()]
  for (let i = 0; i < one.length && i < two.length; i++) if (one[i] !== two[i]) return one[i].codePointAt(0) - two[i].codePointAt(0)
  return one.length - two.length
}

/** Everybody with something in their hand, in the order they came in. */
export const phones = players => players.filter(one => !one.isHost && !one.isBot)

/** Your bells, lowest first. The television keeps some for itself, and those are dealt out as well, or the tune would never be finished. */
export function bellsFor(you, players) {
  const ringers = players.filter(one => !one.isBot).sort((a, b) => order(a.name, b.name) || order(a.id, b.id)), dealt = new Map(ringers.map(one => [one.id, []]))
  for (let slot = 0; ringers.length && slot < Math.max(6, ringers.length); slot++) dealt.get(ringers[slot % ringers.length].id).push(slot % 6)
  const hands = phones(players).map(one => one.id).sort()
  if (!hands.includes(you)) return []
  const given = new Set(hands.flatMap(id => dealt.get(id)))
  for (let bell = 0; bell < 6; bell++) if (!given.has(bell)) dealt.get(hands.reduce((least, id) => dealt.get(id).length < dealt.get(least).length ? id : least)).push(bell)
  return dealt.get(you).sort((a, b) => a - b)
}

/** Whoever's been here longest does the things that only want doing once. */
const first = (you, players) => phones(players)[0]?.id === you

export const LETTERS = ['C', 'D', 'E', 'G', 'A', 'C′']
export const INSTRUMENTS = ['marimba', 'bass', 'drums', 'bells', 'lead']
/** A different one each, until there are more of you than there are instruments. */
export const instrument = (you, players) => Math.max(0, phones(players).findIndex(one => one.id === you)) % 5

const SCALES = [[60, 62, 64, 67, 69, 72, 74, 76], [60, 62, 64, 65, 67, 69, 71, 72], [57, 60, 62, 64, 67, 69, 72, 74]]
const midi = (note, scale) => note >= 16 ? clamp(24, note, 108) : SCALES[scale][Math.max(0, note) % 8] + 12 * (Math.max(0, note) >> 3)
const called = pitch => ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'][pitch % 12] + (Math.floor(pitch / 12) - 1)

/** What's under your fingers, lowest first. The television's second octave starts before its first one's finished, so they're put in order here. */
export function bars(one, scale) {
  if (one === 2) return [[0, 'kick'], [3, 'tom'], [1, 'snare'], [4, 'clap'], [2, 'hi-hat']].map(([drum, name]) => ({ voice: 4 + drum, note: 0, name }))
  const pitches = new Map(), bass = one === 1, voice = [3, 2, 4, 0, 1][one]
  for (let note = 15; note >= 0; note--) pitches.set(midi(note, scale), note)
  const all = [...pitches].sort((a, b) => a[0] - b[0])
  // Anything over sixteen is a note by its number, which is how to get a bass down where a bass goes.
  return (one > 2 ? all.slice(-10) : all.slice(0, 10)).map(([pitch, note]) => ({ voice, note: bass ? pitch - 12 : note, name: called(bass ? pitch - 12 : pitch) }))
}

// ---- Drum: two thumbs, and what the horse makes of them. How loud you are is how hard he tries and how bright your phone is

export class Drum {
  constructor() { Object.assign(this, { loud: 0, given: 0, beats: 0, clock: null, last: -Infinity, sent: -Infinity }) }
  /** A thumb's come down. Two that land together are one beat, and so is the flat of your hand. */
  touch(time) {
    this.pass(time)
    if (!(time - this.last > 0.035)) return
    this.last = time
    this.beats += 1 / 0.9
    this.hear()
  }
  /** Ask as often as you like. Now and then there's a cheer to send, and this is how big. */
  cheer(time) {
    this.pass(time)
    const short = this.loud - this.given
    if (!(short > 0.1 && time - this.sent >= 0.2)) return null
    const much = Math.min(1, short / 0.16)
    this.sent = time
    this.given += much * 0.16
    return much
  }
  pass(time) {
    const gone = Math.max(0, time - (this.clock ?? time))
    this.clock = Math.max(this.clock ?? time, time)
    this.beats *= Math.exp(-gone / 0.9)
    this.given = Math.max(0, this.given - gone * 0.32)
    this.hear()
  }
  hear() { this.loud = 1 - Math.exp(-Math.pow(this.beats / 4.2, 1.3)) }
}

// ---- Strum: never more notes than a hand could mean. A handful at once is a chord, and after that it's ten a second

export class Strum {
  constructor() { Object.assign(this, { left: 5, clock: null, last: new Map() }) }
  lets(bar, time) {
    this.left = Math.min(5, this.left + 10 * Math.max(0, time - (this.clock ?? time)))
    this.clock = time
    if (!(this.left >= 1 && time - (this.last.get(bar) ?? -Infinity) >= 0.07)) return false
    this.left -= 1
    this.last.set(bar, time)
    return true
  }
}

// ---- Nudge: once every phone's answered, whoever's been here longest tells the television not to wait for itself. Once, because a second one would skip the answer

export class Nudge {
  constructor() { this.asked = this.since = null }
  due({ room: { activeGame, players }, quiz }, you, time) {
    if (activeGame !== 'quiz' || quiz.phase !== 'question' || !quiz.question) { this.asked = this.since = null; return false }
    const now = quiz.roundIndex + ' ' + quiz.question.id, host = players.find(one => one.isHost)
    // Somebody might be playing with the remote. If they've ever answered, they get as long as anybody.
    if (this.asked === now || !first(you, players) || !(quiz.secondsRemaining > 1) || !phones(players).every(one => quiz.answers.has(one.id)) || !host || quiz.answers.has(host.id) || quiz.streaks.has(host.id)) { this.since = null; return false }
    this.since = this.since ?? time
    if (time - this.since < (quiz.roundIndex === 0 ? 4 : 1)) return false
    this.asked = now
    this.since = null
    return true
  }
}

// ---- Watch: keeps an eye on the television and says what's changed. It only ever hears about how things are, never about what's happened

export class Watch {
  constructor() { Object.assign(this, { before: null, heard: new Set(), pull: 1, surging: false, leading: false }) }
  see(now, you) {
    const { before } = this, played = now.jam.recentNotes.filter(note => !this.heard.has(note.id))
    this.heard = new Set(now.jam.recentNotes.map(note => note.id))
    this.before = now
    // Whatever happened before you came in isn't news.
    if (!before) return []
    const game = now.room.activeGame
    if (before.room.activeGame !== game) { this.fresh(); return [{ is: 'game' }] }
    if (game === 'derby') return this.derby(before.derby, now.derby, you)
    if (game === 'bells') return this.bells(before.bells, now.bells)
    if (game === 'quiz') return this.quiz(before.quiz, now, you)
    const beat = before.jam.currentStep !== now.jam.currentStep && now.jam.currentStep % 4 === 0 && now.jam.isPlaying
    return [...beat ? [{ is: 'beat' }] : [], ...played.filter(note => note.playerID !== you).map(note => ({ is: 'note', by: note.playerID, high: high(note) }))]
  }
  fresh() { Object.assign(this, { pull: 1, surging: false, leading: false }) }

  derby(before, now, you) {
    if (now.phase === 'countdown' && (before.phase !== 'countdown' || before.countdown !== now.countdown)) return [{ is: 'knock', count: clamp(1, now.countdown, 3) }]
    const sparks = [], horse = now.picks.get(you), runner = now.runners.find(one => one.id === horse)
    if (now.phase === 'racing' && before.phase !== 'racing') { this.fresh(); sparks.push({ is: 'gate' }) }
    if (!runner) return sparks
    if (runner.finishSeconds != null && (now.phase === 'racing' || now.phase === 'finished')) {
      if (before.runners.find(one => one.id === horse)?.finishSeconds == null) sparks.push({ is: 'home', place: derby(now, [], you).place })
      return sparks
    }
    const others = now.runners.filter(one => one.id !== horse && one.finishSeconds == null)
    if (now.phase !== 'racing' || !(now.elapsed > 0.6) || !others.length) return sparks
    // How your horse is going, next to everybody else's. It wobbles, so it's smoothed.
    const pace = others.reduce((sum, one) => sum + one.speed, 0) / others.length, gone = clamp(0, now.elapsed - before.elapsed, 0.25)
    if (pace > 0) this.pull += (runner.speed / pace - this.pull) * (1 - Math.exp(-gone / 0.25))
    if (!this.surging && this.pull > 1.05) { this.surging = true; sparks.push({ is: 'surge' }) } else if (this.surging && this.pull < 1.01) this.surging = false
    // By a nose doesn't count until it's a nose and a bit, or they'd be swapping all the way round.
    const ahead = runner.progress - Math.max(...others.map(one => one.progress))
    if (!this.leading && ahead > 0.008) { this.leading = true; sparks.push({ is: 'front' }) } else if (this.leading && ahead < -0.008) this.leading = false
    return sparks
  }

  bells(before, now) {
    const sparks = [], bell = now.highlightedBell
    if (bell != null && (before.highlightedBell !== bell || now.entered.length > before.entered.length)) sparks.push({ is: 'bell', bell })
    const news = { playing: 'yours', celebrating: 'lovely', missed: 'oops' }[now.phase]
    if (before.phase !== now.phase && news) sparks.push({ is: news })
    return sparks
  }

  quiz(was, now, you) {
    const { quiz } = now, yours = quiz.answers.get(you), left = quiz.secondsRemaining
    if (quiz.phase === 'question') {
      if (was.phase !== 'question' || was.roundIndex !== quiz.roundIndex) return [{ is: 'question' }]
      return left !== was.secondsRemaining && left >= 1 && left <= 3 && yours == null ? [{ is: 'hurry', left }] : []
    }
    if (was.phase === quiz.phase) return []
    if (quiz.phase === 'reveal') return [{ is: yours != null && yours === quiz.question?.correctIndex ? 'right' : 'wrong' }]
    return quiz.phase === 'podium' ? [{ is: 'podium', place: part(now, you).place }] : []
  }
}
const high = ({ voice, note }) => voice >= 4 ? (voice - 4) / 4 : clamp(0, (midi(note, 0) - 48) / 40, 1)

// ---- Shine: how bright the light in your hand is. It goes up all at once and comes down slowly, and never up more than three times in a second

export class Shine {
  constructor() { Object.assign(this, { rests: 0, calm: false, rest: 0, clock: null, now: null, since: -Infinity, next: null, left: { much: 0, hot: 0 } }) }
  flare(flare, time) {
    // Too soon after the last one, so the best of them waits its turn.
    if (!(time - this.since >= 0.4)) { if (flare.much > (this.next?.much ?? 0)) this.next = flare; return }
    this.left = this.glow(time)
    Object.assign(this, { now: flare, since: time, next: null })
  }
  lit(time) {
    const gone = clamp(0, time - (this.clock ?? time), 0.25)
    this.clock = Math.max(this.clock ?? time, time)
    this.rest += (this.rests - this.rest) * (1 - Math.exp(-gone / (this.rests > this.rest ? 0.3 : 0.6)))
    if (this.next && time - this.since >= 0.4) this.flare(this.next, time)
    if (this.now?.more > 0 && time - this.since >= 0.68) this.flare({ ...this.now, more: this.now.more - 1 }, time)
    const { much, hot } = this.glow(time)
    return { much: Math.min(1, this.rest + much), hot, color: this.now?.color ?? null }
  }
  glow(time) {
    if (!this.now) return { much: 0, hot: 0 }
    const soft = this.calm ? 0.35 : 1, up = this.calm ? 0.3 : 0.04, age = time - this.since
    // Whatever was left of the last one is where this one starts, so it never dips on the way up.
    const swell = (from, to) => { const top = Math.max(from, to); return age < up ? from + (top - from) * Math.max(0, age) / up : top * Math.exp(-3 * (age - up) / this.now.lasts) }
    return { much: swell(this.left.much, (this.now.much - this.rest) * soft), hot: swell(this.left.hot, this.now.much * soft) }
  }
}

/** What something that's happened does to the light. */
export function flare(spark) {
  const won = { much: 1, lasts: 1.2, more: 2 }, home = { much: 0.7, lasts: 0.8 }
  switch (spark.is) {
    case 'game': return { much: 0.55, lasts: 0.7 }
    case 'knock': return { much: 0.8 - 0.14 * spark.count, lasts: 0.6 }
    case 'gate': case 'lovely': case 'right': return { much: 1, lasts: 1.1 }
    case 'surge': return { much: 1, lasts: 0.9 }
    case 'front': return { much: 0.95, lasts: 0.7 }
    case 'home': case 'podium': return spark.place === 1 ? won : home
    case 'bell': return { much: 0.5, lasts: 0.55 }
    case 'yours': return { much: 0.75, lasts: 0.8 }
    case 'beat': return { much: 0.38, lasts: 0.4 }
    case 'note': return { much: 0.3, lasts: 0.4 }
    case 'question': return { much: 0.5, lasts: 0.6 }
    case 'hurry': return { much: 0.35, lasts: 0.4 }
    default: return null
  }
}

// ---- Remark: what the owl's got to say about it

const PLACES = ['first.', 'second.', 'third.', 'fourth.', 'fifth.', 'sixth.', 'seventh.', 'eighth.']
const HOME = [
  ['he’ll be unbearable.', 'he’d like you to know it was easy.', 'he wants to see that again.'],
  ['he held the door for somebody.', 'so close he could smell it.'],
  ['there’s a ribbon for that.', 'he thought there were two.'],
  ['he had a nice time.', 'he ran his own race.'],
  ['he stopped to say hello.', 'he saw a friend.'],
  ['nobody told him it was a race.', 'he’s only here for the grass.']
]
export const placed = place => PLACES[place - 1] ?? 'home.'
/** About a horse who's come home. `race` is so he doesn't say the same thing twice running. */
export const homely = (place, race) => pick(HOME[clamp(1, place, 6) - 1], race)

export function answer(yours, right, round) {
  const it = 'it was ' + ('abcd'[right] ?? 'none of them') + '.'
  if (yours == null) return it + ' you were thinking.'
  if (yours === right) return pick(['you knew that.', 'look at you.', 'that’s right.', 'you’ve been reading the labels.'], round)
  return it + pick(['', ' i’d have said that too.', ' nobody saw.', ' it’s a big museum.'], round)
}

export function podium(place, many) {
  if (many < 2) return 'you’re the best in the room.'
  return { 1: 'you can hold the torch next time.', 2: 'that’s nearly all of them.' }[place] ?? (place === many ? 'you were very good company.' : 'that’s better than i did.')
}

/** What each of the twelve is called, and what it says on his card. */
export const HORSES = [
  ['true copper', 'first horse in, first name on the wall. goes a little green in the rain.'],
  ['second coffee', 'the first one didn’t take. this one has.'],
  ['reply all', 'doesn’t like going anywhere on its own.'],
  ['casual friday', 'owns one shirt with a collar and won’t be wearing it.'],
  ['out of office', 'limited access to email. shows up anyway.'],
  ['paper jam', 'runs fine until somebody’s watching.'],
  ['per my last email', 'isn’t upset. it’s said so twice.'],
  ['lost badge', 'somebody had to let it in this morning.'],
  ['fire drill', 'leaves in a hurry, then stands in the parking lot.'],
  ['the other monday', 'no, not that one. the other one.'],
  ['snack drawer', 'second one down. everybody knows, nobody says.'],
  ['quick question', 'it’s never quick, and there’s usually two.']
]
export const horse = id => HORSES[((id % 12) + 12) % 12]

// ---- What a phone says back

export const say = {
  game: id => ({ selectGame: { _0: id } }),
  who: (name, nounDay) => ({ updateAvatar: { name, nounDay } }),
  horse: id => ({ derbyPickHorse: { _0: id } }),
  cheer: much => ({ derbyCheer: { _0: much } }),
  note: ({ voice, note }) => ({ jamPlayNote: { voice, note, velocity: 0.85 } }),
  bell: bell => ({ bellRing: { _0: bell } }),
  answer: choice => ({ quizAnswer: { _0: choice } }),
  next: () => ({ quizNext: {} })
}

// ---- Getting in

/** Who you are, and that you know the number. */
export const hello = ({ code, number, nonce, id, name, day }) => ({ authRequest: {
  player: { id, name, nounDay: day, colorHex: 0, device: 'phone', isHost: false, isBot: false, isVerified: false, isReady: false },
  proof: proof(code, number, nonce, id, name)
} })

/** What went wrong, from what the television said about it. */
export const snag = reason => [['PIN', 'number'], ['full', 'full'], ['already in the room', 'twice']].find(([said]) => reason.includes(said))?.[1] ?? 'lost'

/** A name, the way the television would tidy it up, or nothing if there's nothing left. */
export function tidy(name) {
  const clean = name.replace(/^[\p{Z}\t-\r\x85\u200b]+|[\p{Z}\t-\r\x85\u200b]+$/gu, '').replace(/[\p{Cc}\p{Cf}\p{Cs}]/gu, '')
  return [...clean].slice(0, 18).join('').replace(/^[\p{Zs}\t]+|[\p{Zs}\t]+$/gu, '') || null
}

/** Somebody the television's never met. */
export function somebody() {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = bytes[6] & 15 | 64
  bytes[8] = bytes[8] & 63 | 128
  return hex(bytes).toUpperCase().replace(/^(.{8})(.{4})(.{4})(.{4})/, '$1-$2-$3-$4-')
}

const hex = bytes => [...bytes].map(byte => byte.toString(16).padStart(2, '0')).join('')
const letters = text => new TextEncoder().encode(text)

/** That you know the number, without saying what it is. */
export function proof(code, number, nonce, id, name) {
  const key = sha256(letters(code.toUpperCase() + ':' + number)), pad = by => Uint8Array.from({ length: 64 }, (_, i) => (key[i] ?? 0) ^ by)
  return hex(sha256(pad(0x5c), sha256(pad(0x36), letters(nonce + ':' + id + ':' + name))))
}

// A page that hasn't come over https isn't given one of these, so here's one. The numbers are roots of the first primes, and they're worked out once.
const ROUND = [], START = []
for (let n = 2; ROUND.length < 64; n++) {
  let prime = true
  for (let i = 2; i * i <= n; i++) if (n % i === 0) prime = false
  if (!prime) continue
  const bits = root => (root - Math.floor(root)) * 2 ** 32 | 0
  if (START.length < 8) START.push(bits(Math.sqrt(n)))
  ROUND.push(bits(Math.cbrt(n)))
}
export function sha256(...parts) {
  const size = parts.reduce((sum, some) => sum + some.length, 0), bytes = new Uint8Array((size + 8 >> 6) + 1 << 6), view = new DataView(bytes.buffer)
  let at = 0
  for (const some of parts) { bytes.set(some, at); at += some.length }
  bytes[size] = 128
  view.setUint32(bytes.length - 4, size * 8)
  const state = START.slice(), w = new Int32Array(64), turn = (x, n) => x >>> n | x << 32 - n
  for (let block = 0; block < bytes.length; block += 64) {
    for (let i = 0; i < 64; i++) {
      const a = w[i - 15], b = w[i - 2]
      w[i] = i < 16 ? view.getInt32(block + i * 4) : w[i - 16] + (turn(a, 7) ^ turn(a, 18) ^ a >>> 3) + w[i - 7] + (turn(b, 17) ^ turn(b, 19) ^ b >>> 10)
    }
    let [a, b, c, d, e, f, g, h] = state
    for (let i = 0; i < 64; i++) {
      const one = h + (turn(e, 6) ^ turn(e, 11) ^ turn(e, 25)) + (e & f ^ ~e & g) + ROUND[i] + w[i] | 0, two = (turn(a, 2) ^ turn(a, 13) ^ turn(a, 22)) + (a & b ^ a & c ^ b & c) | 0
      h = g; g = f; f = e; e = d + one | 0; d = c; c = b; b = a; a = one + two | 0
    }
    ;[a, b, c, d, e, f, g, h].forEach((x, i) => { state[i] = state[i] + x | 0 })
  }
  const out = new DataView(new ArrayBuffer(32))
  state.forEach((x, i) => out.setInt32(i * 4, x))
  return new Uint8Array(out.buffer)
}
