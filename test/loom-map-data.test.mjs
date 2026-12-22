import test from 'node:test';
import assert from 'node:assert/strict';
import { loomApiUrl, loomRoomUrl, readDirectory, readThread } from '../public/loom/map/data.mjs';

const envelope = { ok: true, spec: 'pointcast.loom/v1' };
const topic = (address) => ({ address, kind: 'topic' });
const thread = (messages) => ({ ...envelope, exists: true, log: { address: '#loom' }, messages });

test('Loom URLs keep all untrusted address text in an encoded parameter on PointCast', () => {
  assert.equal(loomApiUrl(), 'https://pointcast.xyz/api/loom?compact=1');
  assert.equal(loomApiUrl('#loom'), 'https://pointcast.xyz/api/loom?to=%23loom');
  const untrusted = '//example.org/?to=x&format=as2#room';
  const url = new URL(loomRoomUrl(untrusted));
  assert.equal(url.origin, 'https://pointcast.xyz');
  assert.equal(url.pathname, '/loom');
  assert.equal(url.searchParams.get('to'), untrusted);
  assert.equal(url.searchParams.has('format'), false);
  assert.equal(url.hash, '');
});

test('directory preserves room order and normalizes known kinds and malformed fields', () => {
  const wallet = '0x' + 'AB'.repeat(20);
  const agent = 'agent:pci_' + 'A1'.repeat(16);
  const rooms = readDirectory({
    ...envelope,
    logs: [
      { ...topic('#LOOM'), label: ' \t ', title: ' Main room ', count: 4, last: { kind: 'human', name: ' Mike ' }, updatedAt: '2026-11-30T16:00:00-08:00' },
      { ...topic('#loom'), count: 99 },
      { address: '@CODEX', kind: 'handle', label: 'c'.repeat(400), count: -1, title: {}, updatedAt: '2026-02-30', last: { kind: 'other', name: [] } },
      { address: 'https://example.org/', kind: 'url' },
      { address: wallet, kind: 'wallet' },
      { address: agent, kind: 'agent', last: { kind: 'robot', name: ' Collator\u0000 ' } },
      { address: 'GEO:34.0125,-118.40', kind: 'geo' },
      { address: 'did:web:Some%2FId', kind: 'did' },
      { address: 'geo:50,181', kind: 'geo' },
      { address: 'javascript:alert(1)', kind: 'topic' },
      { address: '#not-a-handle', kind: 'handle' },
      { address: '@unknown', kind: { toString: null } },
      { address: '#bad', kind: '__proto__' },
      null,
    ],
  });
  assert.deepEqual(rooms.map(({ address }) => address), [
    '#loom', '@codex', wallet.toLowerCase(), agent.toLowerCase(), 'geo:34.013,-118.400', 'did:web:Some%2FId',
  ]);
  assert.deepEqual(rooms[0], {
    address: '#loom', label: '#loom', title: 'Main room', kind: 'topic', count: 4,
    updatedAt: '2026-12-01T00:00:00.000Z', lastKind: 'human', lastName: 'Mike',
  });
  assert.deepEqual(rooms[1], {
    address: '@codex', label: 'c'.repeat(160), title: null, kind: 'handle', count: 0,
    updatedAt: null, lastKind: null, lastName: '',
  });
  assert.equal(rooms[3].lastName, 'Collator');
  assert.deepEqual(readDirectory({ ...envelope, logs: [] }), []);
  assert.throws(() => readDirectory({ ...envelope, logs: {} }), /directory response/);
  assert.throws(() => readDirectory({ ...envelope, ok: false, logs: [] }), /directory response/);
  assert.throws(() => readDirectory({ ...envelope, spec: 'unexpected', logs: [] }), /directory response/);
});

test('thread selects newest readable posts and uses only visible structured edges into the index', () => {
  const rooms = readDirectory({
    ...envelope,
    logs: ['#loom', '#neighbor', '#cited', '#linked', '#via', '#hidden', '#body-only'].map(topic)
      .concat({ address: '@human', kind: 'handle' }),
  });
  const data = readThread(thread([
    { id: 'old', body: 'Old note', at: '2026-12-01T00:01:00Z' },
    { id: 'newest', body: ' <img src=x onerror=alert(1)> #body-only ', at: '2026-12-01T00:05:00Z', from: { name: 'Newest' },
      tags: ['#NEIGHBOR', '#missing', '#loom'], mentions: ['@HUMAN', null], cites: ['#cited'],
      links: ['#linked', 'https://example.org/', { href: '#hidden' }], via: { address: '#via' } },
    { id: 'middle', body: 'New reply in an older thread', at: '2026-12-01T00:04:00Z', from: { name: 'Author' }, cites: ['#neighbor'] },
    { id: 'another', body: 'Another note', at: '2026-12-01T00:03:00Z' },
    { id: 'older', body: 'Other old note', at: '2026-12-01T00:02:00Z' },
    { id: 'hidden', body: 'Hidden', at: '2026-12-01T00:09:00Z', hidden: true, tags: ['#hidden'] },
    { id: 'withdrawn', body: 'Withdrawn', at: '2026-12-01T00:08:00Z', withdrawn: true, tags: ['#hidden'] },
    { id: 'blank', body: '  ', at: '2026-12-01T00:07:00Z' },
    null,
  ]), '#loom', rooms);
  assert.deepEqual(data.messages.map(({ id }) => id), ['newest', 'middle', 'another', 'older']);
  assert.deepEqual(data.messages[0], {
    id: 'newest', author: 'Newest', body: '<img src=x onerror=alert(1)> #body-only', at: '2026-12-01T00:05:00.000Z',
  });
  assert.equal(data.messages[2].author, 'Unknown author');
  assert.deepEqual(data.neighbors.map(({ address }) => address), ['#neighbor', '@human', '#cited', '#linked', '#via']);
});

test('neighbor lookup caps both indexed results and scanned recent messages', () => {
  const addresses = Array.from({ length: 12 }, (_, index) => '#room-' + index);
  const rooms = readDirectory({ ...envelope, logs: ['#loom', '#too-old', ...addresses].map(topic) });
  const oldest = { id: 'outside', body: 'Old link', seq: 1, tags: ['#too-old'] };
  const newer = Array.from({ length: 30 }, (_, index) => ({ id: 'new-' + index, body: 'New note', seq: index + 2 }));
  assert.deepEqual(readThread(thread([oldest, ...newer]), '#loom', rooms).neighbors, []);
  assert.deepEqual(readThread(thread([{ ...newer[0], links: addresses }]), '#loom', rooms)
    .neighbors.map(({ address }) => address), addresses.slice(0, 8));
});

test('a valid empty Loom thread is distinct from a failed or mismatched response', () => {
  assert.deepEqual(readThread({ ...thread([]), exists: false }, '#loom', []), { messages: [], neighbors: [] });
  assert.throws(() => readThread({ ...thread([]), ok: false }, '#loom', []), /thread response/);
  assert.throws(() => readThread({ ...thread([]), messages: null }, '#loom', []), /thread response/);
  assert.throws(() => readThread(thread([]), '#another', []), /thread response/);
});
