import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, rm, copyFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildStore } from '../scripts/store.mjs';

test('race 877 produces an offline print and an interest-only catalogue', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'store-'));
  t.after(() => rm(dir, {recursive:true, force:true}));
  const photo = 'track/bulletin/877.jpg';
  await mkdir(join(dir,'track/bulletin'), {recursive:true});
  await copyFile('public/'+photo, join(dir,photo));
  await buildStore(dir);
  const read = path => readFile(join(dir,path),'utf8');
  const [item] = JSON.parse(await read('store/catalog.json'));
  assert.equal(item.envelope.checkout,null);
  assert.equal(item.envelope.status,'interest-only');
  const svg = await read(item.card.file);
  assert.ok(svg.includes((await readFile('public/'+photo)).toString('base64')));
  assert.match(svg,/width="7in" height="5in"/);
  const store = await read('store/index.html');
  for (const link of [item.card.file,item.ticket,item.report,item.projects,item.next]) assert.ok(store.includes('href="'+link+'"'));
  for (const page of [store,await read(item.projects+'index.html')]) {
    assert.ok(page.includes(item.board));
    assert.doesNotMatch(page,/<form|type="submit"/);
  }
  for (const sub of ['','ticket/','bulletin/']) assert.match(await readFile('public/track/'+sub+'index.html','utf8'),/href="\/store\/"/);
});
