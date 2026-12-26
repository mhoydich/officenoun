// Run against public served locally. Browser tooling is intentionally not a site dependency.
// SPEED_PLAYWRIGHT=/absolute/path/to/playwright/index.mjs node scripts/speed-audit.mjs output.json
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
const { chromium } = await import(process.env.SPEED_PLAYWRIGHT || 'playwright');
const base = process.env.SPEED_ORIGIN || 'http://127.0.0.1:8799';
async function walk(dir) { const out=[]; for(const e of await readdir(dir,{withFileTypes:true})) {const p=`${dir}/${e.name}`;if(e.isDirectory())out.push(...await walk(p));else if(p.endsWith('.html'))out.push(p);}return out; }
const files=(await walk('public')).sort().filter(p=>!process.env.SPEED_FILTER||p.match(process.env.SPEED_FILTER));
const browser=await chromium.launch({headless:true});
const results=[];let cursor=0;
await Promise.all(Array.from({length:4},async()=>{while(cursor<files.length){const file=files[cursor++];const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,serviceWorkers:'block'});const page=await context.newPage();const requests=[],external=[],errors=[];
await context.route('**/*',route=>{if(new URL(route.request().url()).origin!==base){external.push(route.request().url());return route.abort();}return route.continue();});
await page.addInitScript(()=>{window.__frames={count:0,ms:0};const raf=window.requestAnimationFrame;window.requestAnimationFrame=cb=>raf.call(window,t=>{const start=performance.now();try{cb(t);}finally{window.__frames.count++;window.__frames.ms+=performance.now()-start;}});});
page.on('response',r=>{requests.push({url:r.url().replace(base,''),status:r.status(),type:r.request().resourceType(),bytes:Number(r.headers()['content-length']||0)});});page.on('pageerror',e=>errors.push(e.message));
try{await page.goto(base+'/'+file.slice(7),{waitUntil:'load',timeout:15000});await page.waitForTimeout(350);
const visible=await page.evaluate(()=>({...window.__frames}));
const details=await page.evaluate(()=>({images:[...document.images].filter(i=>i.currentSrc).map(i=>({src:i.currentSrc,width:i.naturalWidth,height:i.naturalHeight,shownWidth:i.getBoundingClientRect().width,shownHeight:i.getBoundingClientRect().height})),blockingScripts:[...document.scripts].filter(s=>!s.async&&!s.defer&&s.type!=='module'&&s.type!=='application/json').map(s=>s.src||'inline'),fonts:[...document.fonts].map(f=>({family:f.family,status:f.status})),animations:document.getAnimations().map(a=>({state:a.playState,iterations:a.effect?.getTiming().iterations}))}));
// Exercise visibility handlers deterministically; this is not a browser background-tab benchmark.
await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});Object.defineProperty(document,'visibilityState',{configurable:true,get:()=> 'hidden'});document.dispatchEvent(new Event('visibilitychange'));window.__frames={count:0,ms:0};});await page.waitForTimeout(250);const hidden=await page.evaluate(()=>({...window.__frames}));
await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>false});Object.defineProperty(document,'visibilityState',{configurable:true,get:()=> 'visible'});document.dispatchEvent(new Event('visibilitychange'));});
await page.emulateMedia({reducedMotion:'reduce'});await page.evaluate(()=>{window.__frames={count:0,ms:0};});await page.waitForTimeout(250);const reduced=await page.evaluate(()=>({...window.__frames}));
// Load every HTML image, including galleries below the fold, without clicking or playing media.
await page.evaluate(()=>{document.querySelectorAll('img[loading="lazy"]').forEach(i=>i.loading='eager');});await page.waitForTimeout(300);
results.push({page:'/'+file.slice(7),bytes:requests.reduce((n,r)=>n+r.bytes,0),requestCount:requests.length,requests,external:[...new Set(external)],errors,...details,visible,hidden,reduced});
}catch(e){results.push({page:'/'+file.slice(7),error:e.message,requests,external,errors});}await context.close();if(results.length%50===0)console.log(`${results.length}/${files.length}`);}}));
await browser.close();await writeFile(process.argv[2],JSON.stringify({method:'390x844 DPR2; cold cache; local response Content-Length including documents; external requests blocked and listed; no clicks/audio; lazy images eagerly loaded at end; visible counts include startup, hidden/reduced samples 250ms each; synthetic visibility; SW disabled for inventory',pages:results.sort((a,b)=>a.page.localeCompare(b.page))},null,2)+'\n');
