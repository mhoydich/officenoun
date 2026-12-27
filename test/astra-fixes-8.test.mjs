import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {execFileSync} from 'node:child_process';
import {validateWire, buildWire} from '../scripts/wire.mjs';
import {mkdtemp, mkdir, writeFile, rm, access} from 'node:fs/promises';
import {assertSourceRoute} from './generated-routes.mjs';
const read = p => readFileSync(new URL('../'+p, import.meta.url), 'utf8');
const games=['stamp-rush','desk-bells','drum-line','stamp-merge','passport-dash'];
const shell=read('public/arcade/shell.js');
test('shared daily shift is UTC across midnight and time zones',()=>{
 for(const TZ of ['America/Los_Angeles','Asia/Tokyo','UTC']) {
  const result=execFileSync(process.execPath,['--input-type=module','-e',shell+'; console.log(OfficeArcade.today(new Date("2026-12-25T01:00:00Z")),OfficeArcade.today(new Date("2026-12-24T23:59:59Z")))'],{env:{...process.env,TZ}}).toString().trim();
  assert.equal(result,'20261225 20261224');
 }
});
test('all five games use shared helpers; challenge and denied storage remain compatible',()=>{
 const context=vm.createContext({localStorage:{getItem(){throw Error();},setItem(){throw Error();}}});vm.runInContext(shell,context);const api=context.OfficeArcade;
 assert.equal(JSON.stringify(api.rival('#c=20261224-123-Sam%20Smith')),JSON.stringify({day:20261224,score:123,name:'Sam Smith'}));
 assert.equal(api.rival('#bad'),null);assert.equal(api.rival('#c=20261224-0-%xx').name,'a friend');
 assert.equal(api.read('best',0),0);assert.doesNotThrow(()=>api.write('best',2));
 assert.equal(api.delta(100,200),0);assert.equal(api.delta(1000,0),.05);assert.equal(api.delta(1010,1000),.01);
 for(const game of games){const html=read(`public/${game}/index.html`);assert.ok(html.indexOf('/arcade/shell.js')<html.indexOf('OfficeArcade.today()'));assert.match(html,/OfficeArcade.rival\(location.hash\)/);assert.match(html,/OfficeArcade.loop\(\(\)=>running,tick,draw\)/);assert.doesNotMatch(html,/getFullYear\(/);}
});
test('reduced motion never creates the shader and uses steady rule colour without full-screen flash',()=>{
 const src=read('public/stamp-rush/index.html');const layer=src.slice(src.indexOf('(function(){\n const calm=FX.calm'),src.lastIndexOf('\n})();'));
 vm.runInNewContext(layer,{FX:{calm:true},document:{createElement(){assert.fail('decorative overlay created');}}});
 const fills=[],colors=[],g=new Proxy({fillRect(...args){fills.push(args);}}, {get(o,k){return o[k]??(()=>{});}});
 const ctx={FX:{calm:true},g,GW:720,GH:1080,ZONE:[430,650],state:'play',memos:[],rule:['rule'],score:0,combo:0,strikes:1,flash:1,banner:1,backdrop(){},mono(){},text(...args){colors.push(args[4]);}};
 const draw=src.slice(src.indexOf('function draw(){backdrop'),src.indexOf('Promise.all([fontsReady()'));
 vm.runInNewContext(draw+'draw();banner=.9;draw();',ctx);
 assert.deepEqual(colors,['#df8d12','#df8d12']);assert.ok(!fills.some(a=>a.join()==='0,0,720,1080'));
});
test('inventory selection focuses its grid square after rebuilding and names its button',()=>{
 const src=read('public/build/app.js');const refresh=src.slice(src.indexOf('function refresh()'),src.indexOf('function choose('));
 const nodes=new Map();let focused;
 const element=()=>({children:[],attrs:{},setAttribute(k,v){this.attrs[k]=v;},append(x){this.children.push(x);},replaceChildren(){this.children=[];},focus(){focused=this;},scrollIntoView(){}});
 const $=id=>{if(!nodes.has(id))nodes.set(id,element());return nodes.get(id);};$('grid').children=Array.from({length:64},element);
 const ctx={$,state:{name:'room',items:[{k:0,x:3,z:2,c:0}],nouns:[]},history:[],selected:()=>0,PIECES:[{name:'chair'}],tile:[0,0],document:{querySelectorAll:()=>[],createElement:element},paths:new Map(),saveFloor(){},encode(){},loop:{sync(){}},rebuild(){},draw(){},clock:0};
 vm.runInNewContext(refresh+'refresh();',ctx);const button=$('inventory').children[0].children[0];
 assert.equal(button.attrs['aria-label'],'select chair, 4, 3');button.onclick();assert.equal(focused,$('grid').children[19]);assert.notEqual($('inventory').children[0].children[0],button);
});
test('source route checks allow explicit generated routes but reject missing routes',()=>{
 assertSourceRoute('/badge/');assertSourceRoute('/desk/');assert.throws(()=>assertSourceRoute('/not-a-real-page/'));
});
test('wire rejects unsafe URLs before writing build output',async()=>{
 const valid={id:'example-post',picture:'https://officenoun.xyz/pic.png',link:'https://example.org/page',film:'https://example.org/film.mp4'};
 validateWire([valid]);validateWire(JSON.parse(read('data/wire.json')));
 for(const field of ['link','picture','film'])for(const value of ['javascript:void(0)','data:text/html,test','//example.org/x','https://user:pass@example.org/x','https://','https://example.org/\nfoo','https://example.org\\evil'])assert.throws(()=>validateWire([{...valid,[field]:value}]),new RegExp(`entry 0: invalid ${field}`));
 const dir=await mkdtemp(new URL('../.astra-wire-',import.meta.url));
 try{await mkdir(dir+'/data');await writeFile(dir+'/data/wire.json',JSON.stringify([{...valid,link:'javascript:void(0)'}]));await assert.rejects(buildWire(dir,dir+'/dist','https://officenoun.xyz'));await assert.rejects(access(dir+'/dist'));}finally{await rm(dir,{recursive:true,force:true});}
});
test('CI tests PRs and gates the deployment build; reply polling does not echo bodies',()=>{
 const pages=read('.github/workflows/pages.yml'),pr=read('.github/workflows/test.yml');assert.ok(pages.indexOf('run: npm test')<pages.indexOf('run: npm run build'));assert.match(pr,/pull_request:/);assert.match(pr,/run: npm test/);assert.doesNotMatch(read('.github/workflows/replies.yml'),/echo "\$said"/);
});
test('post-plan rejection logs contain only index and fixed diagnostics',()=>{
 const build=read('scripts/build.mjs'),block=build.slice(build.indexOf('  if (!Array.isArray(parsed))'),build.indexOf('const planMinutes'));
 const warnings=[];vm.runInNewContext('try { const parsed=[{private:"do-not-log-this"}]; const plan=[];'+block,{console:{warn:s=>warnings.push(s)}});
 assert.deepEqual(warnings,['Skipping data/posts-plan.json entry 0: invalid time, text or kind']);
});
test('the actual build writers produce the two generated routes in an isolated fixture',async()=>{
 const {readFile}=await import('node:fs/promises');
 const path=await import('node:path');
 const {renderDeskPage,renderCharterPage}=await import('../scripts/desk-pages.mjs');
 const dir=await mkdtemp(new URL('../.astra-routes-',import.meta.url));
 try{
  await mkdir(dir+'/src');
  for(const name of ['badge','desk','charter'])await writeFile(`${dir}/src/${name}.template.html`,read(`src/${name}.template.html`));
  const build=read('scripts/build.mjs');
  const badge=build.slice(build.indexOf('const badgeTemplate ='),build.indexOf('// ---- /loom/'));
  const desk=build.slice(build.indexOf('for (const [name, render, block]'),build.indexOf('if (dashboardTemplate !== null)'));
  const context={root:dir,publicDir:dir+'/public',path,readFile,writeFile,mkdir,navExtra:'',config:{},renderDeskPage,renderCharterPage};
  await vm.runInNewContext('(async()=>{'+badge+desk+'})()',context);
  for(const name of ['badge','desk']){
   const output=await readFile(`${dir}/public/${name}/index.html`,'utf8');assert.match(output,/<!doctype html>/i);assert.doesNotMatch(output,/\{\{NAV_EXTRA\}\}/);
  }
 }finally{await rm(dir,{recursive:true,force:true});}
});
test('shared loop stops with the game and resets its clock on restart',()=>{
 const frames=[],deltas=[];let running=true,draws=0,now=100;
 const context=vm.createContext({performance:{now:()=>now},requestAnimationFrame:fn=>frames.push(fn)});vm.runInContext(shell,context);
 const loop=context.OfficeArcade.loop(()=>running,dt=>deltas.push(dt),()=>draws++);
 loop.start();frames.shift()(90);frames.shift()(190);assert.deepEqual(deltas,[0,.05]);assert.equal(draws,2);
 running=false;frames.shift()(200);assert.equal(frames.length,0);assert.equal(draws,2);
 now=1000;running=true;loop.start();frames.shift()(1010);assert.equal(deltas.at(-1),.01);
});
