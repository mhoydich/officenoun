import { OURS, money, price, count, facts } from '/market/floor/numbers.js';
const $ = (s) => document.querySelector(s), lang = document.documentElement.lang;
/* what time it is there, and what time it is at the office */
const c = $('#clock'), at = (zone) => new Intl.DateTimeFormat(lang, { hour: 'numeric', minute: '2-digit', timeZone: zone }).format(new Date());
const tick = () => { c.textContent = c.dataset.words.replace('{here}', at(c.dataset.zone)).replace('{there}', at('America/Los_Angeles')).replace('{city}', c.dataset.city); };
tick(); setInterval(tick, 15000);
const ask = $('#ask'), copy = $('#copy');
ask?.addEventListener('submit', (e) => { e.preventDefault(); const v = $('#q').value.trim(); location.href = 'floor/' + (v ? '#' + encodeURIComponent(v) : ''); });
copy?.addEventListener('click', async () => { const was = copy.textContent; try { await navigator.clipboard.writeText(OURS); copy.textContent = copy.dataset.done; setTimeout(() => { copy.textContent = was; }, 1800); } catch { getSelection().selectAllChildren($('.ca code')); } });
if (!document.documentElement.classList.contains('away')) try {
  const f = facts((await (await fetch('https://lite-api.jup.ag/tokens/v2/search?query=' + OURS, { signal: AbortSignal.timeout(12000) })).json()).find((t) => t.id === OURS)), v = [price(f.price), money(f.inside), money(f.traded), count(f.holders)];
  document.querySelectorAll('#now dd').forEach((d, i) => { d.textContent = v[i]; });
} catch { /* the dashes stay */ }
