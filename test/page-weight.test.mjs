import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {weighAll} from '../scripts/page-weight.mjs';
const baseline=JSON.parse(readFileSync(new URL('./page-weight-baseline.json',import.meta.url),'utf8'));
test('every public page stays within its measured 2026-12-26 first-load source budget',()=>{
  const failures=[];
  for(const page of weighAll()) {
    // This runs before every deploy, so it only stops a page that is really heavy:
    // over 1.5 MB, or a quarter more than it weighed on the day it was measured.
    const budget=Math.max(1500000,(baseline.pages[page.page]?.bytes??0)*1.25);
    if(page.bytes>budget) failures.push(`${page.page}: ${page.bytes} bytes > ${budget} (baseline ${baseline.pages[page.page]?.bytes??'new page'})`);
  }
  assert.deepEqual(failures,[], 'First-load weight regression; inspect dependencies before raising a budget.\n'+failures.join('\n'));
});
