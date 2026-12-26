// Reproducible, deliberately conservative SOURCE budgets, not a network trace.
// See docs/page-weight-2026-12-26.md for what source alone cannot measure.
import {readFileSync, statSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
export const publicRoot = fileURLToPath(new URL('../public/', import.meta.url));
const literal = /["'`(]((?:\/|\.\/|\.\.\/)?[\w@./% -]+\.(?:js|mjs|css|woff2?|ttf|png|webp|jpe?g|gif|svg|mp4|webm|mp3|wav|json))(?:[?#][^"'`)]*)?["'`)]/g;
function attrs(tag) {
  return Object.fromEntries([...tag.matchAll(/\s([\w:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)].map(m=>[m[1].toLowerCase(),m[2]??m[3]??m[4]??'']));
}
function references(source, extension) {
  if (extension !== '.html') return [...source.matchAll(literal)].map(m=>m[1]);
  const urls=[];
  // Social metadata, links/downloads and data-src are not resource requests.
  const html=source.replace(/<!--[\s\S]*?-->/g,'').replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript>/gi,'');
  let mediaDeferred=false;
  for (const m of html.matchAll(/<(\/?[a-z]+)\b[^>]*>/gi)) {
    const tag=m[1].toLowerCase(),a=attrs(m[0]);
    if(tag==='video'||tag==='audio') mediaDeferred=a.preload==='none'&&!('autoplay' in a);
    if(tag==='/video'||tag==='/audio') mediaDeferred=false;
    if(['script','iframe','img','video','audio','source'].includes(tag)) {
      if(a.src&&a.loading!=='lazy'&&!(['video','audio','source'].includes(tag)&&mediaDeferred)) urls.push(a.src);
      if(a.poster) urls.push(a.poster);
      if(a.srcset&&a.loading!=='lazy') urls.push(...a.srcset.split(',').map(s=>s.trim().split(/\s/)[0]));
    }
    if(tag==='link'&&['stylesheet','preload','modulepreload','icon','shortcut icon'].includes(a.rel)&&a.href) urls.push(a.href);
    if(a.style) urls.push(...[...a.style.matchAll(literal)].map(m=>m[1]));
  }
  for(const m of html.matchAll(/<(?:style|script)\b[^>]*>([\s\S]*?)<\/(?:style|script)>/gi)) urls.push(...[...m[1].matchAll(literal)].map(x=>x[1]));
  return urls;
}
export function weigh(page, root=publicRoot, overrides=new Map()) {
  root=path.resolve(root);const seen=new Map(),external=new Set(),missing=new Set();
  function visit(file) {
    if(seen.has(file)||!(file===root||file.startsWith(root+path.sep))) return;
    let stat;try {stat=statSync(file);} catch {missing.add(path.relative(root,file));return;}
    if(!stat.isFile()) return;
    const override=overrides.get(path.relative(root,file));
    seen.set(file,override ? Buffer.byteLength(override) : stat.size);
    const ext=path.extname(file);if(!['.html','.css','.js','.mjs'].includes(ext)) return;
    for(const raw of references(override ?? readFileSync(file,'utf8'),ext)) {
      if(/^(?:[a-z]+:|\/\/)/i.test(raw)){external.add(raw);continue;}
      if(raw.startsWith('#'))continue;
      const url=raw.split(/[?#]/)[0];
      visit(url.startsWith('/')?path.join(root,url):path.resolve(path.dirname(file),url));
    }
  }
  visit(path.join(root,page));
  const resources=[...seen].map(([file,bytes])=>({file:path.relative(root,file),bytes})).sort((a,b)=>a.file.localeCompare(b.file));
  return {page,bytes:resources.reduce((n,r)=>n+r.bytes,0),resources,external:[...external].sort(),missing:[...missing].sort()};
}
export function weighAll(root=publicRoot, overrides=new Map()) {
  return readdirSync(root,{recursive:true}).filter(f=>f.endsWith('.html')).map(f=>weigh(f,root,overrides)).sort((a,b)=>b.bytes-a.bytes||a.page.localeCompare(b.page));
}
if(process.argv[1]===fileURLToPath(import.meta.url)) console.log(JSON.stringify(weighAll(process.argv[2]),null,2));
