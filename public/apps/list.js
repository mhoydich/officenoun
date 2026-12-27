/* The twelve, in walking order. The shelf draws from this, and so does the piece at the end of each app. */
export const GROUPS = [
  { id: 'minute', say: 'a minute', line: 'nothing to learn. open one and put the phone down after.' },
  { id: 'while', say: 'a while', line: 'things to play with. they all keep going if you do.' },
  { id: 'need', say: 'i need something', line: 'small jobs, done here on your phone or laptop.' },
];
export const APPS = [
  { id: 'sit', group: 'minute', name: 'sit', line: 'a window, the sea, and nothing to do.', url: 'https://officenoun.xyz/sit/' },
  { id: 'mend', group: 'minute', name: 'mend', line: 'a bowl broke. put it back with gold.', url: 'https://pointcast.xyz/pray/seven/mend/' },
  { id: 'vapors', group: 'minute', name: 'vapors', line: 'a lake at dawn. hold the water.', url: 'https://pointcast.xyz/pray/vapors/' },
  { id: 'stretch', group: 'minute', name: 'stretch', line: 'ten stretches you can do in a chair.', url: 'https://officenoun.xyz/stretch/' },
  { id: 'build', group: 'while', name: 'a small office', line: 'furnish it. send somebody the keys.', url: 'https://officenoun.xyz/build/' },
  { id: 'hum', group: 'while', name: 'the building hums', line: 'three floors, six sounds, one kettle.', url: 'https://officenoun.xyz/hum/' },
  { id: 'one-point', group: 'while', name: 'one point', line: 'fourteen shots of real pickleball, from any seat.', url: 'https://pointcast.xyz/one-point/' },
  { id: 'album', group: 'while', name: 'the album', line: 'eight tracks for an office.', url: 'https://officenoun.xyz/album/' },
  { id: 'useful', group: 'need', name: 'the useful drawer', line: 'a timer, a bill splitter, a qr code, seven more.', url: 'https://officenoun.xyz/useful/' },
  { id: 'tides', group: 'need', name: 'the tide', line: 'how high the water is in el segundo, any day.', url: 'https://elsegundo.xyz/tides/' },
  { id: 'printer', group: 'need', name: 'the card printer', line: 'type your name. you have a business card.', url: 'https://officenoun.xyz/printer/' },
  { id: 'hold', group: 'need', name: 'one you can hold', line: 'a small person for your desk, if you have a 3d printer.', url: 'https://pointcast.xyz/hold/' },
];
/* Where you've been stays on your own phone. Nothing is sent. */
const KEY = 'office.been';
export const been = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(v) ? v.filter((id) => APPS.some((a) => a.id === id)) : []; } catch { return []; } };
export const visit = (id) => { try { localStorage.setItem(KEY, JSON.stringify([...been().filter((x) => x !== id), id])); } catch { /* private windows */ } };
/* The next door along that you haven't opened, or nothing when you've done all twelve. */
export const nextDoor = (id, seen = been()) => { const i = APPS.findIndex((a) => a.id === id); for (let n = 1; n < APPS.length; n++) { const a = APPS[(i + n) % APPS.length]; if (!seen.includes(a.id)) return a; } return null; };

// Posters remain useful when observers or playback are unavailable.
export function watchClips(videos, source, allowed, env=globalThis) {
  const visible=new Set();
  const sync=()=>videos.forEach(v=>{if(!visible.has(v)||!allowed()||env.document.hidden){v.pause();return;}if(!v.src)v.src=source(v);v.play().catch(()=>{});});
  if(!env.IntersectionObserver)return sync;
  const eye=new env.IntersectionObserver(es=>{for(const e of es){if(e.isIntersecting&&e.intersectionRatio>=.25)visible.add(e.target);else visible.delete(e.target);}sync();},{threshold:.25});
  videos.forEach(v=>eye.observe(v));env.document.addEventListener('visibilitychange',sync);
  env.addEventListener('pagehide',()=>videos.forEach(v=>v.pause()));env.addEventListener('pageshow',sync);
  return sync;
}
export function readShelf(read){try{const s=JSON.parse(read());return s&&Number.isFinite(s.y)&&s.y>=0&&s.y<=100000&&typeof s.still==='boolean'?s:null;}catch{return null;}}
