// CC0. Readers fetch one small local file, never a history of drand requests.
(async () => {
  const $ = (id) => document.getElementById(id);
  const el = (tag, text) => { const node = document.createElement(tag); node.textContent = text; return node; };
  try {
    const response = await fetch('/track/book/totals.json', { credentials: 'omit' });
    if (!response.ok) throw Error('No book');
    const book = await response.json(), guests = document.body.dataset.guests === 'true';
    const horses = book.horses.filter((h) => h.guest === guests);
    $('coverage').textContent = `${book.last} races recorded · ${book.last ? `#1–${book.last} · ` : ''}Snapshot: ${new Date(book.cutoff).toISOString().replace('T', ' ').replace('.000Z', ' UTC')}. Starts 24 December 2026, 22:00 UTC.`;
    const rate = (h) => h.races ? h.wins / h.races * 100 : 0;
    function draw() {
      const key = $('sort').value;
      const ordered = horses.slice().sort((a, b) => (key === 'name' ? a.name.localeCompare(b.name) : key === 'best' ? (a.best?.seconds ?? Infinity) - (b.best?.seconds ?? Infinity) : key === 'rate' ? rate(b) - rate(a) : b[key] - a[key]) || a.id - b.id);
      $('rows').replaceChildren();
      for (const h of ordered) {
        const tr = el('tr', ''), name = el('td', ''), link = el('a', h.name); link.href = `#horse-${h.id}`; name.append(link); tr.append(name);
        for (const value of [h.races, h.wins, h.places, h.races ? rate(h).toFixed(1) + '%' : '—']) tr.append(el('td', value));
        $('rows').append(tr);
      }
    }
    for (const h of horses) {
      const card = el('article', ''); card.id = `horse-${h.id}`; card.className = 'card';
      card.append(el('h3', h.name), el('p', h.line), el('p', h.races ? `${h.races} races · ${h.wins} wins · ${h.places} places` : 'Not run yet. The pencil is ready.'));
      for (const [label, run] of [['Best', h.best], ['Worst', h.worst]]) if (run) {
        const p = el('p', `${label}: ${run.seconds.toFixed(3)} s · #${run.race} · finished ${run.place} of 8. `); p.className = 'run small';
        const link = el('a', 'Public number');
        link.href = `https://api.drand.sh/${book.chain}/public/${run.round}`; p.append(link); card.append(p);
      }
      const visit = el('a', 'Visit and race ' + h.name + ' →');
      visit.href = '/track/horse/' + (h.id + 1) + '/';
      card.append(visit);
      $('cards').append(card);
    }
    $('sort').addEventListener('change', draw); draw();
    // The browser may have looked for the ticket’s fragment before the records arrived.
    if (/^#horse-\d+$/.test(location.hash)) $(location.hash.slice(1))?.scrollIntoView();
  } catch { $('coverage').textContent = 'The book is unavailable.'; $('error').hidden = false; }
})();
