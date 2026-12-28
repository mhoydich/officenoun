/* Only the pad and its first tray are required at install time. Subsequent
   trays are cached when opened, or together by “Save all trays offline”. */
const CACHE="office-noun-stamps-v4";
const HOME=new URL("./",self.location.href);
const BASE=["./","./manifest.webmanifest","./icon-192.png","./icon-512.png","./pad.css","./visits.js","./carvings.js","./faces.js","./editions.js","./press.js","./pad.js","./sheets.js","./table.js","./blocks/first.json"];
const packFile=/^\.\/(?:blocks\/[a-z]+\.json|makers\.js|nouns-all\.js)$/;
self.addEventListener("install",event=>{
  event.waitUntil(caches.open(CACHE).then(c=>c.addAll(BASE)).then(()=>self.skipWaiting()));
});
self.addEventListener("activate",event=>{
  event.waitUntil((async()=>{
    const keys=await caches.keys();
    const retired=keys.filter(k=>k==="stamp-v2" || k==="stamp-v3" || (k.startsWith("office-noun-stamps-v")&&k!==CACHE));
    await Promise.all(retired.map(k=>caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener("message",event=>{
  const {type,packs}=event.data||{},port=event.ports[0];
  if(type!=="save-trays" || !port || !Array.isArray(packs) || !packs.length || packs.length>24 ||
     packs.some(s=>typeof s!=="string"||!packFile.test(s)))return;
  event.waitUntil((async()=>{
    try{
      const cache=await caches.open(CACHE);
      await cache.addAll(packs);
      port.postMessage(true);
    }catch{port.postMessage(false)}
  })());
});
self.addEventListener("fetch",event=>{
  const r=event.request,url=new URL(r.url);
  if(r.method!=="GET")return;
  const font=url.protocol==="https:"&&["fonts.googleapis.com","fonts.gstatic.com"].includes(url.hostname);
  const file=url.origin===HOME.origin && url.pathname.startsWith(HOME.pathname) ?
    "./"+url.pathname.slice(HOME.pathname.length) : "";
  const home=file==="./" || file==="./index.html";
  if(!home && !font && !BASE.includes(file) && !packFile.test(file))return;
  // Only app navigations share a fallback. A version query on a drawing is significant.
  const key=home && r.mode==="navigate" ? HOME.href : r;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    try{
      const response=await fetch(r,{cache:"no-cache"});
      const html=response.headers.get("content-type")?.includes("text/html");
      if((response.ok && (home?html:!html)) || (font&&response.type==="opaque")){
        try{await cache.put(key,response.clone())}catch{}
      }
      return response;
    }catch{
      return await cache.match(key)||Response.error();
    }
  })());
});
