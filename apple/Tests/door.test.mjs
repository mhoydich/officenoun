// The page for phones without the app has the app's rules in it, said again in JavaScript. This holds them to what the Swift ones said.
// Tests/DoorMoments.swift plays the evenings and writes them down. Tools/check.sh runs the pair of them.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import * as rules from '../Resources/Door/part.js'

const moments = process.env.OFFICE_MOMENTS, skip = moments ? false : 'Tools/check.sh writes the moments down first'
const close = (a, b) => a === b || Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b))
/** The same thing, give or take a billionth. */
function same(mine, theirs, about) {
  if (typeof theirs === 'number') return assert.ok(typeof mine === 'number' && close(mine, theirs), `${about}: ${mine} isn't ${theirs}`)
  if (theirs === null || typeof theirs !== 'object') return assert.equal(mine, theirs, about)
  assert.ok(mine && typeof mine === 'object', `${about}: ${mine} isn't ${JSON.stringify(theirs)}`)
  assert.deepEqual(Object.keys(mine).sort(), Object.keys(theirs).sort(), about)
  for (const key of Object.keys(theirs)) same(mine[key], theirs[key], `${about}.${key}`)
}

/** What to call it when you're counting them. */
const kind = part => part.is + ({
  stable: part.count == null ? '' : ', and they’re going',
  home: part.over ? ', all of them' : '',
  rail: part.over ? ', all home' : '',
  bells: ', ' + part.how,
  plates: (part.yours == null ? ', not chosen' : ', chosen') + (part.right == null ? '' : ', and that was it')
}[part.is] ?? '')

test('every moment is the same in both', { skip }, () => {
  const count = {}, seen = {}
  let evening = '', watches, nudges
  const check = {
    evening({ called }) { evening = called; watches = new Map(); nudges = new Map() },
    moment({ wire, at, alone, who, patience, phones }) {
      const world = rules.unpack(wire.worldSnapshot._0), { players } = world.room, about = `${evening}, ${at}`
      if (!alone) for (const id of watches.keys()) if (!players.some(one => one.id === id)) { watches.delete(id); nudges.delete(id) }
      assert.equal(rules.patience(world), patience, about)
      same(rules.phones(players), phones, about)
      for (const { id, part, button, busy, bright, rests, bells, instrument, sparks, due, rival } of who) {
        const mine = rules.part(world, id)
        same(mine, part, `${about}, ${id}`)
        same(rules.button(mine), button ? [button.says, Object.keys(button.does)[0]] : [], about)
        assert.equal(rules.busy(mine), busy, about)
        assert.equal(rules.bright(mine), bright, about)
        same([0, 0.3, 1].map(loud => rules.rests(mine, loud)), rests, about)
        same(rules.bellsFor(id, players), bells, about)
        assert.equal(rules.instrument(id, players), instrument, about)
        assert.equal(rules.rival(world, id) || null, rival, `${about}, ${id}`)
        if (rival) seen['* ' + rival.replace(/^(you beat |).*?( got| want| knew|, though)/, '$1somebody$2')] = 1
        seen[kind(part)] = (seen[kind(part)] ?? 0) + 1
        if (alone) continue
        if (!players.some(one => one.id === id)) continue
        if (!watches.has(id)) { watches.set(id, new rules.Watch()); nudges.set(id, new rules.Nudge()) }
        const news = watches.get(id).see(world, id)
        same(news.map(spark => ({ ...spark, flare: rules.flare(spark) && { more: 0, ...rules.flare(spark) } })), sparks, `${about}, ${id}`)
        for (const { is } of news) seen['* ' + is] = (seen['* ' + is] ?? 0) + 1
        assert.equal(nudges.get(id).due(world, id, at), due, `${about}: a nudge`)
        if (due) seen['* nudge'] = (seen['* nudge'] ?? 0) + 1
      }
    },
    drum({ steps }) {
      const drum = new rules.Drum()
      for (const [does, time, loud, given, much] of steps) {
        const said = does === 'touch' ? (drum.touch(time), null) : drum.cheer(time)
        same([drum.loud, drum.given, said], [loud, given, much], `drum at ${time}`)
      }
    },
    strum({ steps }) { const strum = new rules.Strum(); for (const [bar, time, lets] of steps) assert.equal(strum.lets(bar, time), lets, `strum at ${time}`) },
    shine({ calm, steps }) {
      const shine = Object.assign(new rules.Shine(), { calm })
      for (const [time, rests, flare, much, hot, color] of steps) {
        shine.rests = rests
        if (flare) shine.flare(flare, time)
        same(shine.lit(time), { much, hot, color }, `light at ${time}`)
      }
    },
    bars({ one, called, scale, bars }) { assert.equal(rules.INSTRUMENTS[one], called); same(rules.bars(one, scale), bars, `${called}, ${scale}`) },
    horse({ horse, name, card }) { same(rules.horse(horse), [name, card], `horse ${horse}`) },
    place({ place, says, home }) { assert.equal(rules.placed(place), says); for (const [race, says] of home) assert.equal(rules.homely(place, race), says) },
    podium({ place, many, says }) { assert.equal(rules.podium(place, many), says) },
    answer({ yours, right, round, says }) { assert.equal(rules.answer(yours, right, round), says) },
    snag({ reason, snag }) { assert.equal(rules.snag(reason), snag, reason) },
    tidy({ from, to }) { assert.equal(rules.tidy(from), to, JSON.stringify(from)) },
    hello({ wire, ...you }) { same(rules.hello(you), wire, `hello from ${you.name}`) },
    say({ say, wire }) { const [[what, how]] = Object.entries(wire); same(rules.say(what, '_0' in how ? how._0 : how), wire, say) }
  }
  for (const row of readFileSync(moments, 'utf8').split('\n')) {
    const { is, ...fact } = JSON.parse(row)
    check[is](fact)
    count[is] = (count[is] ?? 0) + 1
  }
  // If the evenings ever stop getting to all of it, this isn't proving much.
  for (const one of ['stable', 'stable, and they’re going', 'paddock', 'gate', 'race', 'home', 'home, all of them', 'rail', 'rail, all home', 'glass', 'bells, quiet', 'bells, listen', 'bells, ring', 'bells, lovely', 'bells, oops',
    'quiz', 'plates, not chosen', 'plates, chosen', 'plates, not chosen, and that was it', 'plates, chosen, and that was it', 'podium', 'nothing']) assert.ok(seen[one], `nobody ever got to "${one}"`)
  for (const spark of ['somebody got there first.', 'you beat somebody, though.', 'somebody wants another go.', 'somebody want another go.', 'somebody knew more.', 'somebody knew just as much.', 'game', 'knock', 'gate', 'surge', 'front', 'home', 'bell', 'yours', 'lovely', 'oops', 'beat', 'note', 'question', 'hurry', 'right', 'wrong', 'podium', 'nudge']) assert.ok(seen['* ' + spark], `there was never a ${spark}`)
  for (const about of Object.keys(check)) assert.ok(count[about], `nothing about ${about}`)
  assert.ok(count.moment > 5000, 'thousands of them')
  console.log(`${count.moment} moments, ${Object.entries(seen).filter(([key]) => key[0] !== '*').reduce((sum, [, n]) => sum + n, 0)} parts in them, and the page agrees about all of them.`)
})

test('it can do its own arithmetic, because a page without https isn’t given any', () => {
  for (let size = 0; size < 300; size++) {
    const bytes = Uint8Array.from({ length: size }, (_, i) => i * 37 + size)
    assert.equal(Buffer.from(rules.sha256(bytes)).toString('hex'), createHash('sha256').update(bytes).digest('hex'), `${size} bytes`)
  }
  const some = new Set(Array.from({ length: 200 }, rules.somebody))
  assert.equal(some.size, 200)
  for (const id of some) assert.match(id, /^[0-9A-F]{8}-[0-9A-F]{4}-4[0-9A-F]{3}-[89AB][0-9A-F]{3}-[0-9A-F]{12}$/)
})

test('it’s light, it keeps to itself, and it minds its language', () => {
  const [html, css, ...code] = ['index.html', 'door.css', 'door.js', 'part.js'].map(name => readFileSync(new URL('../Resources/Door/' + name, import.meta.url), 'utf8')), all = [html, css, ...code].join('')
  assert.ok(Buffer.byteLength(all) < 60 * 1024, `${Buffer.byteLength(all)} bytes, before the lettering and the pictures`)
  // Its headers wouldn't allow any of these, and nor would we.
  assert.doesNotMatch(all, /https?:|\bdata:image|@import|\bimport\(|<style|<script>|\sstyle="|\son\w+="|cookie|localStorage|sendBeacon|XMLHttpRequest|\beval\(/)
  assert.deepEqual([...code[0].matchAll(/fetch\('([^']+)'/g)].map(one => one[1]), ['/people.json'])
  const says = code.join('\n').replace(/^\s*\/[/*].*$/gm, '').match(/'[^'\n]*'|`[^`]*`/g).map(one => one.slice(1, -1).replace(/\$\{[^}]*\}/g, 'one')).filter(one => /[a-z’][ .!?]/.test(one) && !/[{}()<>=#;/*]/.test(one)).concat(html.match(/<p id="old">(.*)<\/p>/)[1])
  assert.ok(says.length > 80, `only found ${says.length} things it says`)
  for (const one of says) assert.doesNotMatch(one, /!|"|\b(tap|click|select|connect|websocket|error|bet|odds|coins?|prizes?|money)\b/i, one)
})
