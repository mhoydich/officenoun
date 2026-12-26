// Static resource inventory; runtime fetches, template URLs and srcset selection need the browser audit.
import {readdir,readFile,stat,writeFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
const root=resolve('public');
export function references(text,extension){
 const refs=[];
 if(extension==='.html')for(const m of text.matchAll(/<(script|img|source|video|audio|link)\b[^>]*>/gi)){const tag=m[0];if(m[1]==='link'&&!/rel\s*=\s*["']?(stylesheet|preload|modulepreload)/i.test(tag))continue;for(const a of tag.matchAll(/\b(?:src|href|poster)\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s>]+))/g))refs.push(a[1]||a[2]||a[3]);}
 for(const m of text.matchAll(/url\(\s*["']?([^\s)'";]+)|(?:from\s*|import\s*\(\s*|import\s*)["']([^"']+)["']/g))refs.push(m[1]||m[2]);
 return [...new Set(refs)];
}
export function localReference(ref,parent){try{const u=new URL(ref,'https://audit.local'+parent);return u.origin==='https://audit.local'?decodeURIComponent(u.pathname):null;}catch{return null;}}
async function walk(dir){const out=[];for(const e of await readdir(dir,{withFileTypes:true})){const p=`${dir}/${e.name}`;if(e.isDirectory())out.push(...await walk(p));else if(p.endsWith('.html'))out.push(p);}return out;}
export async function inventory(page){const seen=new Set(),resources=[],missing=[],external=[],frames=[],fonts=[],blocking=[];
 async function visit(url){if(seen.has(url))return;seen.add(url);const file=resolve(root,'.'+url);if(!file.startsWith(root+'/'))return;let size;try{size=(await stat(file)).size;}catch{missing.push(url);return;}resources.push({url,bytes:size});const ext=extname(file);if(!['.html','.css','.js','.mjs'].includes(ext))return;const text=await readFile(file,'utf8');for(const [i,line] of text.split('\n').entries()){if(/requestAnimationFrame|setAnimationLoop/.test(line))frames.push({file:url,line:i+1,visibilityGuard:/hidden|visibilityState|visible/.test(text),stillGuard:/paused|reduced|still/.test(text)});}
 for(const m of text.matchAll(/@font-face\s*\{[^}]*\}/g))fonts.push({file:url,rule:m[0]});if(ext==='.html')for(const m of text.matchAll(/<script\b([^>]*)>/g)){if(!/\b(?:async|defer)\b|type\s*=\s*["'](?:module|application\/json|importmap)/.test(m[1]))blocking.push(m[1].match(/src\s*=\s*["']([^"']+)/)?.[1]||'inline');}
 for(const ref of references(text,ext)){if(/^(data:|blob:|#)/.test(ref))continue;const next=localReference(ref,url);if(next)await visit(next);else external.push(ref);}}
 await visit(page);return {page,bytes:resources.reduce((s,r)=>s+r.bytes,0),requests:resources.length,largestImages:resources.filter(r=>/\.(webp|png|jpe?g|gif|svg)$/.test(r.url)).sort((a,b)=>b.bytes-a.bytes).slice(0,8),fonts,blocking,frames,external:[...new Set(external)],missing,resources};}
if(process.argv[1]===resolve(import.meta.filename)){const pages=[];for(const p of (await walk(root)).sort())pages.push(await inventory(p.slice(root.length)));await writeFile(process.argv[2],JSON.stringify({method:'Static transitive local resource bytes (uncompressed), unique requests; includes lazy image and literal dynamic imports. Not actual network totals. Does not execute JS or measure frame CPU. Guard flags are review hints only. External dependencies and missing/generated URLs excluded from bytes and listed.',pages},null,2)+'\n');console.log(pages.length+' pages inventoried');}
