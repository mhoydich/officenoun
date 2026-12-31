// The twelve asks are all on the page already. This just brings the one you picked up to your thumb.
const $ = (id) => document.getElementById(id), sheet = $('sheet'), inside = $('in');
if (sheet?.showModal) {
  document.documentElement.classList.add('js');
  let from = null;
  const open = (id, back) => {
    const ask = /^[a-z]+$/.test(id) && document.querySelector(`#asks #${id}`); if (!ask) return false;
    const copy = ask.cloneNode(true); copy.removeAttribute('id'); copy.querySelector('h2').id = 'sheet-name'; copy.querySelector('img').loading = 'eager'; inside.replaceChildren(copy); from = back || null;
    if (!sheet.open) sheet.showModal(); sheet.scrollTop = 0; return true;
  };
  $('shelf').addEventListener('click', (e) => { const a = e.target.closest('a'); if (!a || e.metaKey || e.ctrlKey) return; if (open(a.hash.slice(1), a)) { e.preventDefault(); history.replaceState(null, '', a.hash); } });
  $('shut').onclick = () => sheet.close();
  sheet.addEventListener('click', (e) => { if (e.target === sheet) sheet.close(); });
  sheet.addEventListener('close', () => { history.replaceState(null, '', location.pathname); from?.focus({ preventScroll: true }); });
  addEventListener('hashchange', () => { if (location.hash) open(location.hash.slice(1)); }); if (location.hash) open(location.hash.slice(1));
}
