import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {weighAll} from '../scripts/page-weight.mjs';
const baseline=JSON.parse(readFileSync(new URL('./page-weight-baseline.json',import.meta.url),'utf8'));
test('every public page stays within its measured 2026-12-26 first-load source budget',()=>{
  const failures=[];
  for(const page of weighAll()) {
    // New pages get a modest 250 KB allowance, not the largest legacy page's cap.
    const budget=baseline.pages[page.page]?.limit??250000;
    if(page.bytes>budget) failures.push(`${page.page}: ${page.bytes} bytes > ${budget} (baseline ${baseline.pages[page.page]?.bytes??'new page'})`);
  }
  assert.deepEqual(failures,[], 'First-load weight regression; inspect dependencies before raising a budget.\n'+failures.join('\n'));
});
