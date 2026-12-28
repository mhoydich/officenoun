import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {runInNewContext} from 'node:vm';
import {
  daily, games, dateKey, challenge, challengeUrl, shiftChallenge, format, recentDays, replayDay
} from '../public/arcade/records.js';

const day = '20240229';
const scores = {'air-mail':5850, 'pencil-putt':4, 'night-garden':15};
const path = file => fileURLToPath(new URL('../public/' + file, import.meta.url));
const text = file => readFileSync(path(file), 'utf8');

async function storage(t, blocked = false) {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const data = new Map();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable:true,
    get() {
      if (blocked) throw new Error('private browser');
      return {getItem:key => data.get(key) ?? null, setItem:(k,v) => data.set(k,v), removeItem:k => data.delete(k)};
    }
  });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else delete globalThis.localStorage;
  });
  return import('../public/arcade/records.js?test=' + encodeURIComponent(t.name));
}

test('Daily arcade advances at UTC midnight, including leap day', () => {
  assert.equal(dateKey(new Date('2024-02-28T15:59:59.999-08:00')), '20240228');
  assert.equal(dateKey(new Date('2024-02-28T16:00:00-08:00')), day);
  assert.equal(dateKey(new Date('2024-03-01T08:59:59+09:00')), day);
  assert.equal(dateKey(new Date('2024-03-01T09:00:00+09:00')), '20240301');
  assert.equal(format('pencil-putt', 1), '1 stroke');
  assert.equal(format('air-mail', 5850), '5,850 points');
});

test('Challenge links carry just the date and target, and invalid links fall back to regular play', () => {
  for (const game of daily) {
    const score = scores[game];
    const url = new URL(challengeUrl(game, day, score));
    assert.equal(url.origin + url.pathname, 'https://officenoun.xyz/arcade/' + game + '/');
    assert.equal(url.search, '');
    assert.deepEqual(challenge(url.hash, game), {day,score});
    for (const hash of ['#c=20230229-300', '#c=20241301-300', '#c=20991230-300', '#c=20240431-300',
      '#c=20240101-300-extra', '#c=20240229-0', '#c=20240229-1e4', '#c=20240229-10000000', '#c=20240229--1']) {
      assert.equal(challenge(hash, game), null);
    }
  }
  assert.equal(challenge('#c=20240229-2','pencil-putt'), null);
  assert.equal(challenge('#c=20240229-6960','air-mail'), null);
  assert.equal(challenge('#c=20240229-123','air-mail'), null);
  assert.equal(challenge('#c=20240229-150','missing'), null);
  const shift = '#shift=20240229-5850-4-15';
  assert.deepEqual(shiftChallenge(shift), {day, targets:scores});
  for (const value of [shift + '-0', shift + 'x', '#shift=20240229-5850-4',
    '#shift=20240229-5850-1-15', '#shift=20240229-1-4-15', '#shift=20250229-5850-4-15']) {
    assert.equal(shiftChallenge(value), null);
  }
});

test('The replay picker shows seven real UTC dates, preserving valid old links but never future games', () => {
  assert.deepEqual(recentDays('20240302'), ['20240225','20240226','20240227','20240228','20240229','20240301','20240302']);
  assert.deepEqual(recentDays('20250101'), ['20241226','20241227','20241228','20241229','20241230','20241231','20250101']);
  assert.equal(replayDay('#day=20240229'), day);
  assert.equal(replayDay('#day=' + dateKey()), dateKey());
  for (const hash of ['#day=20250229', '#day=20240231', '#day=20991231', '#day=2024-02-29',
    '#day=20240229-1', '#day=20240229&admin', '#shift=20240229-5850-4-15', '#scores', '']) {
    assert.equal(replayDay(hash), null);
  }
});

test('Resuming last week keeps the current round, migrates prior single saves and bounds the history', async t => {
  const {read, write, readRound, saveRound} = await storage(t);
  const dates = recentDays();
  const today = dates.at(-1), previous = dates.at(-2);
  for (const key of ['garden-progress','putt-progress','flight-path']) {
    const old = {day:today, value:77};
    write(key, old);
    assert.deepEqual(readRound(key, today), old);
    for (const date of dates.slice(0,-1)) assert.equal(saveRound(key, date, {day:date, value:22}), true);
    assert.deepEqual(readRound(key, today), old);
    assert.equal(readRound(key, previous).value, 22);
    assert.equal(Object.keys(read(key)).length, 7);
    assert.equal(saveRound(key, '20000101', {day:'20000101'}), false);
    assert.equal(readRound(key, '20000101'), null);
    assert.equal(saveRound(key, today, {day:previous}), false);
    assert.deepEqual(readRound(key, today), old);
    saveRound(key, previous, null);
    assert.equal(readRound(key, previous), null);
    assert.deepEqual(readRound(key, today), old);
    write(key, {[today]:old,[previous]:old,20000101:{day:'20000101'}});
    assert.equal(readRound(key, previous), null);
    assert.equal(readRound(key, '20000101'), null);
    saveRound(key, today, old);
    assert.deepEqual(read(key), {[today]:old});
    saveRound(key, today, null);
    assert.equal(read(key), null);
  }
});

test('The three daily stamps ignore practice, respect scoring direction and unlock a combined link', async t => {
  const {record, stamps, nextGame, best, shiftUrl} = await storage(t);
  record('air-mail', day, 0);
  record('pencil-putt', 'p2', 1);
  record('night-garden', 'p1', 2);
  assert.deepEqual(stamps(day), []);
  assert.equal(shiftUrl(day), null);
  assert.equal(record('air-mail', day, 5700).saved, true);
  assert.equal(record('air-mail', day, 5850).improved, true);
  assert.equal(record('air-mail', day, 100).improved, false);
  assert.equal(nextGame('air-mail', day), 'pencil-putt');
  assert.equal(nextGame('night-garden', day), 'pencil-putt');
  record('pencil-putt', day, 6);
  assert.equal(record('pencil-putt', day, 4).previous, 6);
  assert.equal(record('pencil-putt', day, 9).best, 4);
  assert.equal(best('pencil-putt', 'p2'), 1);
  assert.equal(shiftUrl(day), null);
  record('night-garden', day, 15);
  assert.equal(record('night-garden', day, 19).best, 15);
  assert.deepEqual(stamps(day), daily);
  assert.equal(nextGame('pencil-putt', day), undefined);
  assert.equal(shiftUrl(day), 'https://officenoun.xyz/arcade/#shift=20240229-5850-4-15');
  assert.equal(shiftUrl('20240301'), null);
});

test('A full score book bounds daily history and keeps a newly played older challenge', async t => {
  const {read, record, best} = await storage(t);
  const game = 'night-garden';
  record(game,'p20',23);
  for (let i = 1; i <= 50; i++) record(game, dateKey(new Date(Date.UTC(2024, 6, i))), i);
  assert.equal(Object.keys(read(game)).length, 32);
  assert.equal(best(game, '20240701'), null);
  assert.equal(record(game, day, 11).best, 11);
  assert.equal(best(game, 'p20'), 23);
  assert.equal(Object.keys(read(game)).length, 32);
});

test('Storage denied or malformed leaves play intact without claiming a persistent save', async t => {
  const {record, best, read, write} = await storage(t, true);
  assert.equal(read('missing', 4), 4);
  assert.equal(record('air-mail', day, 4400).saved, false);
  assert.equal(best('air-mail', day), 4400);
  write('air-mail', null);
  assert.equal(read('air-mail', 'empty'), 'empty');
  assert.equal(best('air-mail', day), null);
  write('night-garden', {[day]:'123'});
  assert.equal(best('night-garden', day), null);
});

test('Each daily game has an independent route, local art, instructions and keyboard controls', () => {
  const hub = text('arcade/index.html');
  const build = readFileSync(new URL('../scripts/build.mjs', import.meta.url), 'utf8');
  assert.ok(existsSync(path('arcade/arcade.jpg')));
  const metadata = html => JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  const list = metadata(hub).mainEntity.itemListElement;
  assert.equal(list.length, 8);
  for (const item of list) {
    const route = new URL(item.url).pathname.slice(1);
    assert.ok(existsSync(path(route + 'index.html')));
  }
  for (const classic of ['stamp-rush','desk-bells','drum-line','stamp-merge','passport-dash']) {
    assert.ok(hub.includes('href="../' + classic + '/"'));
    assert.ok(existsSync(path('arcade/' + classic + '-icon.webp')));
  }
  for (const game of daily) {
    const dir = 'arcade/' + game;
    const html = text(dir + '/index.html');
    assert.ok(hub.includes('href="' + game + '/"'));
    assert.equal(metadata(html)['@type'], 'VideoGame');
    assert.equal(metadata(html).name, games[game].title);
    assert.ok(html.includes('<h1 id="title">' + games[game].title + '</h1>'));
    assert.ok(html.includes('https://officenoun.xyz/' + dir + '/share.jpg'));
    assert.ok(html.includes('<noscript>') && html.includes('id="rules"'));
    assert.ok(existsSync(path(dir + '.webp')) && existsSync(path(dir + '/share.jpg')));
    assert.ok(build.includes('"' + dir + '"'), 'keep the visitor dock off the controls');
    assert.match(text(dir + '/app.js'), /keydown/);
    assert.doesNotMatch(text(dir + '/app.js') + text(dir + '/model.js'), /Math\.random|innerHTML|fetch\(|sendBeacon/);
  }
  assert.doesNotMatch(['shelf','cards','game','sound','records'].map(name => text('arcade/' + name + '.js')).join('\n'),
    /innerHTML|fetch\(|sendBeacon|document\.cookie/);
});

test('The Home Screen manifest stays inside the arcade and each shortcut opens a real game', () => {
  const manifest = JSON.parse(text('arcade/arcade.webmanifest'));
  assert.equal(manifest.scope, '/arcade/');
  assert.equal(manifest.start_url, manifest.scope);
  assert.equal(manifest.display, 'standalone');
  assert.deepEqual(manifest.shortcuts.map(item => item.url), daily.map(id => '/arcade/' + id + '/'));
  for (const icon of manifest.icons) {
    const png = readFileSync(path(icon.src.slice(1)));
    assert.equal(icon.sizes, png.readUInt32BE(16) + 'x' + png.readUInt32BE(20));
  }
  for (const route of ['',...daily.map(game => game + '/')]) {
    assert.ok(text('arcade/' + route + 'index.html').includes('rel="manifest" href="/arcade/arcade.webmanifest"'));
  }
});

test('Offline play caches only local static assets, keeps other apps intact and respects live responses', async () => {
  const origin = 'https://officenoun.xyz';
  const callbacks = new Map(), deleted = [], saved = new Map();
  let mode = 'offline', active = '';
  const cache = {
    addAll(files) {
      for (const request of files) {
        assert.equal(request.cache, 'reload');
        const url = new URL(request.url);
        assert.equal(url.origin, origin);
        const file = url.pathname;
        const local = file.slice(1) + (file.endsWith('/') ? 'index.html' : '');
        assert.ok(existsSync(path(local)), file);
        saved.set(file, 'cached ' + file);
      }
    },
    match:key => saved.get(key),
    put:(key,value) => saved.set(key, value)
  };
  runInNewContext(text('arcade/sw.js'), {
    self:{location:{origin}, clients:{claim() {}}, addEventListener:(type, fn) => callbacks.set(type, fn)},
    caches:{
      open(key) { active = key; return Promise.resolve(cache); },
      keys:() => [active, 'office-noun-arcade-old', 'office-useful-v3', 'unrelated-cache'],
      delete:key => deleted.push(key)
    },
    URL, Request,
    fetch:async () => {
      if (mode === 'offline') throw new Error('offline');
      return {status:mode, redirected:false, type:'basic', clone:() => 'new copy'};
    }
  });
  async function dispatch(event, data = {}) {
    const pending = [];
    let response;
    callbacks.get(event)({...data, waitUntil:p => pending.push(p), respondWith:p => { response = p; }});
    await Promise.all(pending);
    return response;
  }
  await dispatch('install');
  const bytes = [...saved.keys()].reduce((n,file) => n +
    readFileSync(path(file.slice(1) + (file.endsWith('/') ? 'index.html' : ''))).length, 0);
  assert.ok(bytes < 1024 * 1024, 'keep the offline arcade under 1 MiB');
  for (const id of daily) {
    const prefix = '/arcade/' + id + '/';
    for (const file of ['', 'style.css', 'model.js', 'art.js', 'app.js']) assert.ok(saved.has(prefix + file));
  }
  await dispatch('activate');
  assert.deepEqual(deleted, ['office-noun-arcade-old']);
  const request = (route, method = 'GET', range = false) =>
    dispatch('fetch', {request:{method, headers:{has:() => range}, url:new URL(route,origin).href}});
  for (const href of ['/arcade/private/', '/arcade/shell.js', '/api/score', '/track/', 'https://example.org/arcade/']) {
    assert.equal(await request(href), undefined);
  }
  assert.equal(await request('/arcade/', 'POST'), undefined);
  assert.equal(await request('/arcade/', 'GET', true), undefined);
  assert.equal(await request('/arcade/air-mail/index.html?from=home'), 'cached /arcade/air-mail/');
  mode = 503;
  assert.equal((await request('/arcade/')).status, 503);
  assert.equal(saved.get('/arcade/'), 'cached /arcade/');
  mode = 200;
  assert.equal((await request('/arcade/?ref=demo')).status, 200);
  assert.equal(saved.get('/arcade/'), 'cached /arcade/');
  await request('/arcade/');
  assert.equal(saved.get('/arcade/'), 'new copy');
});
