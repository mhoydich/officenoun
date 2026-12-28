// A failed install or denied browser storage must never gate play.
if ('serviceWorker' in navigator && isSecureContext) {
  async function install() {
    try {
      await navigator.serviceWorker.register('/arcade/sw.js', {scope:'/arcade/', updateViaCache:'none'});
    } catch { /* Private browsing can disable service workers. */ }
  }
  if (document.readyState === 'complete') install();
  else addEventListener('load', install, {once:true});
}

const offline = document.getElementById('offline');
if (offline) {
  const update = () => { offline.hidden = navigator.onLine; };
  addEventListener('online', update);
  addEventListener('offline', update);
  addEventListener('pageshow', update);
  update();
}
