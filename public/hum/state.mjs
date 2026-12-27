export function readMix(hash){const match=/^#mix=([01]{3})$/.exec(hash);return match?[...match[1]].map(n=>n==='1'):null;}
export function mixHash(enabled){return '#mix='+enabled.map(Boolean).map(Number).join('');}
export function readSaved(storage){try{const value=JSON.parse(storage.getItem('hum')||'null');return {enabled:readMix(value?.mix),muted:value?.muted===true,still:value?.still===true};}catch{return {};}}
export function saveMix(storage,enabled,muted,still){try{storage.setItem('hum',JSON.stringify({mix:mixHash(enabled),muted,still}));}catch{}}
// One cancellable tick, with no permanent interval in paused or hidden pages.
export function ticker(callback,set=setTimeout,clear=clearTimeout){let timer;return {
 stop(){clear(timer);timer=undefined;},
 next(delay){this.stop();timer=set(()=>{timer=undefined;callback();},delay);}
};}
