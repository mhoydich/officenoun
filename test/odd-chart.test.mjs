import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { countMonths, monthShape, renderChart } from '../scripts/odd-chart.mjs';

const data = countMonths();
test('six-row counts agree with an independent Gregorian day-by-day calendar', () => {
  // 1 Jan 2000 was Saturday. Advance weekdays by integer arithmetic,
  // independently of the production Date-based implementation.
  let weekday = 5, dayCount = 0, leapYears = 0;
  const counts = Array(12).fill(0);
  for (let year = 2000; year < 2400; year++) {
    const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
    if (leap) leapYears++;
    const lengths = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    lengths.forEach((days, month) => {
      let row = 1;
      for (let day = 1; day <= days; day++) {
        if (day > 1 && weekday === 0) row++;
        weekday = (weekday + 1) % 7;
        dayCount++;
      }
      assert.equal(monthShape(year, month).rows, row, `${year}-${month + 1}`);
      if (row === 6) counts[month]++;
    });
  }
  assert.equal(dayCount, 146097);
  assert.equal(leapYears, 97);
  assert.equal(weekday, 5);
  assert.deepEqual(data.months.map(m => m.count), counts);
  assert.deepEqual(counts, [114, 0, 115, 58, 114, 57, 114, 114, 57, 114, 58, 115]);
  assert.equal(counts.reduce((a, b) => a + b), 1030);
});

test('boundary cases: four, five and six rows; leap centuries', () => {
  assert.deepEqual(monthShape(2000, 0), { offset: 5, days: 31, rows: 6 });
  assert.equal(monthShape(2021, 1).rows, 4);
  assert.equal(monthShape(2026, 11).rows, 5);
  assert.equal(monthShape(2000, 1).days, 29);
  assert.equal(monthShape(2100, 1).days, 28);
  assert.equal(monthShape(2200, 1).days, 28);
  assert.equal(monthShape(2300, 1).days, 28);
  for (let y = 2000; y < 2400; y++) for (let m = 0; m < 12; m++) {
    assert.deepEqual(monthShape(y, m), monthShape(y + 400, m));
  }
});

test('published data and static chart are reproducible, with every qualifying year', () => {
  const saved = JSON.parse(readFileSync(new URL('../public/odd/counts.json', import.meta.url), 'utf8'));
  assert.deepEqual(saved, data);
  const html = readFileSync(new URL('../public/odd/index.html', import.meta.url), 'utf8');
  assert.ok(html.includes(renderChart(data)));
  data.months.forEach((month, index) => {
    assert.equal(new Set(month.years).size, month.count);
    for (const year of month.years) assert.equal(monthShape(year, index).rows, 6);
  });
});
