import test from 'node:test';
import assert from 'node:assert/strict';
import { machines, parseSlip, publishedSlips, wallText } from '../public/breakroom/slips.mjs';

const win = 'UNCONTESTED MICROWAVE SLOT AT 12:15 PM';
const post = { id: 'm_first', at: '2026-12-12T05:54:00Z', kind: 'note', body: 'WALL OK [LUNCH-002]\n' + win };

test('both Lunch share formats reduce to two opted-in lines without links or handles', () => {
  for (const intro of ['LUNCH_WINNERS.EXE just doled out a win', 'pulled the lever on LUNCH_WINNERS.EXE']) {
    const text = intro + ' [LUNCH-002]:\r\n' + win + '\r\nTRIPLE THE MINT\npass the lever -> example.org @name';
    assert.equal(wallText(parseSlip(text)), post.body);
  }
});

test('all four editions round trip and reject invalid serials or other machines’ results', () => {
  for (const [key, machine] of Object.entries(machines)) {
    for (const headline of machine.wins) {
      const body = wallText({serial: key + '-1000', headline});
      assert.equal(publishedSlips([{ ...post, body }])[0].headline, headline);
    }
  }
  for (const serial of ['COFFEE-000', 'LUNCH-0', 'OTHER-001']) assert.equal(parseSlip(serial), null);
  assert.equal(publishedSlips([{...post, body: post.body.replace('LUNCH', 'FRI3PM')}]).length, 0);
});

test('only exact, visible, original notes with recognized wins reach the wall', () => {
  for (const change of [
    {hidden: true}, {withdrawnAt: post.at}, {via: {id: post.id}}, {kind: 'link'},
    {body: post.body.slice(8)}, {body: post.body + '\n@person'}, {body: post.body.replace(win,'<b>fake win</b>')},
    {id: 'm_first?query'}, {at: 'bad timestamp'}
  ]) assert.deepEqual(publishedSlips([{ ...post, ...change }]), []);
});

test('different messages can share a serial, a repeated message appears once, newest first', () => {
  const second = {...post, id: 'm_second', at: '2026-12-12T06:00:00Z'};
  assert.deepEqual(publishedSlips([second,post,post]).map(pin => pin.id), [second.id, post.id]);
});
