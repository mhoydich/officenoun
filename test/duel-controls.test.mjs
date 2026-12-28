import test from 'node:test';
import assert from 'node:assert/strict';
import { bindPad, duelKey } from '../public/play/duels/controls.js';

test('focused controls keep native Enter and Space while both players can use letter keys', () => {
  const target = { closest: (selector) => selector === 'button, a[href]' };
  for (const key of ['Enter', ' ']) {
    assert.equal(duelKey({ key, target }), '');
    assert.equal(duelKey({ key }), key.toLowerCase());
  }
  for (const key of ['A', 'L', 's', ';']) {
    assert.equal(duelKey({ key, target }), key.toLowerCase());
  }
  for (const flag of ['altKey', 'ctrlKey', 'metaKey', 'isComposing', 'repeat', 'defaultPrevented']) {
    assert.equal(duelKey({ key: 'a', [flag]: true }), '', flag);
  }
  assert.equal(duelKey({ key: 'l', target: { isContentEditable: true } }), '');
  assert.equal(duelKey({ key: 'l', target: { closest: (s) => s.includes('input') } }), '');
});

test('pads score once on contact or keyboard activation, including repeated and cancelled input', () => {
  const pad = new EventTarget();
  const classes = new Set();
  pad.classList = { add: (c) => classes.add(c), remove: (c) => classes.delete(c) };
  const send = (type, props = {}) =>
    pad.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), props));
  let hits = 0;
  bindPad(pad, () => hits++);
  for (const release of ['pointerup', 'pointerleave', 'pointercancel']) {
    send('pointerdown', { button: 0 });
    assert.ok(classes.has('pressed'));
    send(release);
    assert.ok(!classes.has('pressed'));
  }
  assert.equal(hits, 3);
  send('click', { detail: 1 });
  send('pointerdown', { button: 2 });
  assert.equal(hits, 3);
  assert.equal(send('keydown', { key: 'Enter', repeat: false }), true);
  send('click', { detail: 0 });
  assert.equal(send('keydown', { key: 'Enter', repeat: true }), false);
  assert.equal(hits, 4);
  pad.disabled = true;
  send('pointerdown', { button: 0 });
  send('click', { detail: 0 });
  assert.equal(hits, 4);
});
