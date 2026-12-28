import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const src=readFileSync(new URL('../public/live/live.js',import.meta.url),'utf8');
async function player({native=false,supported=true,reject=false,ok=true,denyPlay=false,hash='',pathname='/live/',wall,cast=false}={}){
 const elements=new Map(),timers=[],events={},loads=[],urls=[],copied=[],browser={};let tick,recovered=0,plays=0,requests=0;
 const element=()=>({children:[],events:{},attrs:{},textContent:'',classList:{toggle(){},add(){}},append(...c){this.children.push(...c);},addEventListener(k,fn){this.events[k]=fn;},setAttribute(k,v){this.attrs[k]=v;}});
 const $=id=>{if(!elements.has(id))elements.set(id,element());return elements.get(id);};
 const tv=$('tv');Object.assign(tv,{muted:true,paused:false,readyState:4,currentTime:0,canPlayType:()=>native||cast,play(){plays++;return denyPlay?Promise.reject(Error()):Promise.resolve();}});
 if(cast)tv.webkitShowPlaybackTargetPicker=()=>{tv.picked=true;};
 const start=Date.UTC(2026,11,22,12);let time=start;
 class Hls {static isSupported(){return supported;}static Events={MANIFEST_PARSED:'manifest',ERROR:'error'};constructor(){this.playingDate=new Date(time);Hls.instance=this;}loadSource(url){loads.push(url);}attachMedia(media){assert.equal(media,tv);}on(event,fn){events[event]=fn;}recoverMediaError(){recovered++;}destroy(){this.destroyed=true;}}
 class Clock extends Date {static now(){return time;}}
 const data={title:'test show',T:360,chapters:[{at:0,name:'first'},{at:120,name:'second'}],guide:[]};
 const location={pathname,search:'?source=tv',hash};
 const history={replaceState(_state,_name,url){const next=new URL(url,'https://officenoun.xyz');location.href=url;location.hash=next.hash;location.pathname=next.pathname;}};
 const context={location,history,window:{Hls:native?null:Hls,addEventListener(k,fn){browser[k]=fn;}},document:{getElementById:$,createElement:element,hidden:false},navigator:{clipboard:{writeText:async text=>copied.push(text)}},Date:Clock,setInterval(fn){tick=fn;},setTimeout(fn,ms){timers.push([fn,ms]);},fetch:async url=>{urls.push(url);requests++;if(reject)throw Error();return {ok,json:async()=>wall&&url.includes('walls-tv')?wall():data};}};
 vm.runInNewContext(src,context);await new Promise(r=>setImmediate(r));
 return {$,tv,events,loads,timers,Hls,tick,location,urls,copied,hash(value){location.hash=value;browser.hashchange();},tune(name){$('ch-'+name).events.click();},plays:()=>plays,recovered:()=>recovered,requests:()=>requests,at(ms){time=start+ms;if(Hls.instance)Hls.instance.playingDate=new Date(time);}};
}
test('HLS startup, autoplay refusal, media recovery and network retry',async()=>{
 const p=await player({denyPlay:true});assert.equal(p.loads[0],'https://live.officenoun.pages.dev/live/office.m3u8');
 p.events.manifest();await Promise.resolve();assert.equal(p.plays(),1);assert.equal(p.$('sound').textContent,'press to play');
 p.events.error(null,{fatal:false});assert.equal(p.timers.length,0);
 p.events.error(null,{fatal:true,type:'mediaError'});assert.equal(p.recovered(),1);
 p.events.error(null,{fatal:true,type:'networkError'});assert.equal(p.$('on').textContent,'Off the air for a moment');assert.equal(p.timers[0][1],6000);p.timers[0][0]();assert.equal(p.loads.length,2);
});
test('native player starts after metadata; unsupported browser reports unavailable',async()=>{
 const p=await player({native:true});assert.equal(p.tv.src,'https://live.officenoun.pages.dev/live/office.m3u8');p.tv.events.loadedmetadata();assert.equal(p.plays(),1);p.tv.events.error();assert.equal(p.$('on').textContent,'Off the air for a moment');
 const missing=await player({supported:false});assert.match(missing.$('next').textContent,/can't play/);
});
test('schedule boundaries, wrapping and pause use the playback clock',async()=>{
 const p=await player();assert.equal(p.$('title').textContent,'test show');
 for(const [ms,name,next] of [[0,'first','next: second in 2:00.'],[119000,'first','next: second in 0:01.'],[120000,'second','next: first in 4:00.'],[360000,'first','next: second in 2:00.'],[-1000,'second','next: first in 0:01.']]){p.at(ms);p.tick();assert.equal(p.$('on').textContent,name);assert.equal(p.$('next').textContent,next);}
 p.tv.paused=true;p.at(0);p.tick();assert.equal(p.$('on').textContent,'second');
});
test('failed schedule requests leave player usable and are retried after one minute',async()=>{
 for(const opts of [{reject:true},{ok:false}]){const p=await player(opts);assert.equal(p.$('guide').children.length,0);p.events.manifest();assert.equal(p.plays(),1);p.at(60000);p.tick();assert.equal(p.requests(),1);p.at(60001);p.tick();assert.equal(p.requests(),2);await Promise.resolve();}
});

const home = 'https://live.officenoun.pages.dev/live/';
const floor = home + 'floor.m3u8';
const walls = 'https://walls-tv.officenoun.pages.dev/walls.m3u8';
const settle = () => new Promise(resolve => setImmediate(resolve));

test('a direct Floor visit starts only that feed, displays its own playback time and copies its HLS address', async () => {
  const p = await player({hash:'#floor'});
  assert.deepEqual(p.loads, [floor]);
  assert.equal(p.tv.attrs['aria-label'], 'The trading floor');
  assert.equal(p.$('floor-note').hidden, false);
  assert.equal(p.$('pump-page').hidden, false);
  assert.equal(p.$('office-guide').hidden, true);
  for (const channel of ['office','walls','floor']) {
    assert.equal(p.$('ch-' + channel).attrs['aria-pressed'], String(channel === 'floor'));
  }
  p.at(67000); p.tick();
  assert.equal(p.$('on').textContent, 'The trading floor');
  assert.match(p.$('next').textContent, /4:01:07.*Pacific/);
  p.tv.paused = true; p.at(91000); p.tick();
  assert.match(p.$('next').textContent, /4:01:07/);
  assert.deepEqual(p.urls, []);
  p.$('copy-floor').events.click();
  p.$('copy-watch').events.click();
  assert.deepEqual(p.copied, [floor, 'https://officenoun.xyz/live/floor/']);
});

test('the published Floor link opens the right feed before any other request and switches back cleanly', async () => {
  for (const pathname of ['/live/floor/', '/live/floor/index.html', '/live/floor']) {
    const p = await player({pathname});
    assert.deepEqual(p.loads, [floor]);
    assert.deepEqual(p.urls, []);
    assert.equal(p.tv.poster, '/live/floor-poster.png');
    p.tune('office');
    assert.equal(p.location.href, '/live/?source=tv');
    assert.equal(p.tv.poster, '/live/poster.jpg');
    p.tune('floor');
    assert.equal(p.location.href, '/live/floor/?source=tv');
    p.tune('walls');
    assert.equal(p.location.href, '/live/?source=tv#walls');
  }
});

test('channel changes isolate delayed wall credits, the office schedule and the Floor note', async () => {
  let finish;
  const pending = new Promise(resolve => { finish = resolve; });
  const p = await player({hash:'#walls', wall:() => pending});
  assert.deepEqual(p.loads, [walls]);
  assert.equal(p.$('pump-page').hidden, true);
  p.tick(); await settle();
  assert.equal(p.urls.length, 1);
  assert.match(p.urls[0], /^https:\/\/walls-tv\.officenoun\.pages\.dev\/now\?at=/);
  p.tune('floor');
  assert.equal(p.location.href, '/live/floor/?source=tv');
  finish({now:{slug:'picture',name:'Picture',by:'Artist'}});
  await settle();
  assert.equal(p.$('on').textContent, 'The trading floor');
  assert.doesNotMatch(p.$('next').textContent, /Artist/);
  p.hash('#office'); await settle(); p.tick();
  assert.equal(p.$('floor-note').hidden, true);
  assert.equal(p.$('pump-page').hidden, true);
  assert.equal(p.$('office-guide').hidden, false);
  assert.equal(p.$('on').textContent, 'first');
  assert.equal(p.urls[1], home + 'now');
  p.hash('#tvs'); p.hash('#constructor'); p.hash('#__proto__'); p.tune('office');
  assert.deepEqual(p.loads, [walls, floor, home + 'office.m3u8']);
  p.tune('walls');
  assert.equal(p.location.href, '/live/?source=tv#walls');
  p.tune('office');
  assert.equal(p.location.href, '/live/?source=tv');
});

test('a failed source cannot reload over a new one, including after AirPlay takes over', async () => {
  const p = await player({hash:'#floor', cast:true});
  const fail = () => p.events.error(null, {fatal:true,type:'networkError'});
  fail(); fail(); p.tick();
  assert.equal(p.timers.length, 1);
  assert.match(p.$('next').textContent, /trying again/);
  p.tune('walls'); p.timers[0][0]();
  assert.deepEqual(p.loads, [floor, walls]);
  fail();
  p.$('cast').events.click();
  assert.equal(p.tv.picked, true);
  assert.equal(p.Hls.instance.destroyed, true);
  assert.equal(p.tv.src, walls);
  p.timers[1][0]();
  assert.deepEqual(p.loads, [floor, walls]);
  p.tune('floor');
  assert.equal(p.tv.src, floor);
});

test('native Floor playback uses the media clock, and unsupported players never claim to be on air', async () => {
  const p = await player({hash:'#floor',native:true});
  assert.equal(p.tv.src, floor);
  p.tv.getStartDate = () => new Date('2026-12-22T12:00:00Z');
  p.tv.currentTime = 13.8; p.tick();
  assert.match(p.$('next').textContent, /4:00:13/);
  p.tv.events.error(); p.tick();
  assert.match(p.$('next').textContent, /trying again/);
  p.timers[0][0]();
  assert.equal(p.tv.src, floor);
  p.tick(); assert.match(p.$('next').textContent, /4:00:13/);
  const unsupported = await player({hash:'#floor',supported:false});
  unsupported.tune('walls'); unsupported.tick();
  assert.match(unsupported.$('next').textContent, /can't play/);
  assert.equal(unsupported.tv.src, undefined);
});
