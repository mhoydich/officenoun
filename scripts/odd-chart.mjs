// Original office research, CC0. Run: node scripts/odd-chart.mjs
// No network, dependencies, or site build needed. Dates use UTC throughout.
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export function monthShape(year, month) {
  const offset = (new Date(Date.UTC(year, month, 1)).getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return { offset, days, rows: Math.ceil((offset + days) / 7) };
}

export function countMonths() {
  return {
    title: 'Months that ask for more room',
    countedOn: '2026-12-25',
    firstYear: 2000, lastYear: 2399, weekStarts: 'Monday',
    source: 'https://aa.usno.navy.mil/faq/calendars',
    months: MONTHS.map((name, month) => {
      const years = [];
      for (let year = 2000; year <= 2399; year++) {
        if (monthShape(year, month).rows === 6) years.push(year);
      }
      return { name, count: years.length, years };
    })
  };
}

export function renderChart(data) {
  return data.months.map(({ name, count }) => `          <li><span class="month">${name}</span><span class="track" aria-hidden="true"><span class="bar" style="width:${count / 120 * 100}%"></span></span><span class="value">${count}<span class="sr-only"> out of 400 need six rows</span></span></li>`).join('\n');
}

export async function writeChart() {
  const data = countMonths();
  const { readFile } = await import('node:fs/promises');
  const page = new URL('../public/odd/index.html', import.meta.url);
  const html = await readFile(page, 'utf8');
  const updated = html.replace(/<!-- chart:start -->[\s\S]*?<!-- chart:end -->/, `<!-- chart:start -->\n${renderChart(data)}\n          <!-- chart:end -->`);
  if (updated === html && !html.includes('<!-- chart:start -->')) throw new Error('Missing chart markers');
  await writeFile(new URL('../public/odd/counts.json', import.meta.url), JSON.stringify(data, null, 2) + '\n');
  await writeFile(page, updated);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await writeChart();
