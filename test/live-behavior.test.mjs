import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const src=readFileSync(new URL('../public/live/live.js',import.meta.url),'utf8');
async function player({native=false,supported=true,reject=false,ok=true,denyPlay=false}={}){
 const elements=new Map(),timers=[],events={},loads=[];let tick,recovered=0,plays=0,requests=0;
 const element=()=>({children:[],events:{},textContent:'',classList:{toggle(){},add(){}},append(...c){this.children.push(...c);},addEventListener(k,fn){this.events[k]=fn;}});
 const $=id=>{if(!elements.has(id))elements.set(id,element());return elements.get(id);};
 const tv=$('tv');Object.assign(tv,{paused:false,currentTime:0,canPlayType:()=>native,play(){plays++;return denyPlay?Promise.reject(Error()):Promise.resolve();}});
 const start=Date.UTC(2026,11,22,12);let time=start;
 class Hls {static isSupported(){return supported;}static Events={MANIFEST_PARSED:'manifest',ERROR:'error'};constructor(){this.playingDate=new Date(time);Hls.instance=this;}loadSource(url){loads.push(url);}attachMedia(media){assert.equal(media,tv);}on(event,fn){events[event]=fn;}recoverMediaError(){recovered++;}}
 class Clock extends Date {static now(){return time;}}
 const data={title:'test show',T:360,chapters:[{at:0,name:'first'},{at:120,name:'second'}],guide:[]};
 const context={window:{Hls:native?null:Hls},document:{getElementById:$,createElement:element,hidden:false},navigator:{},Date:Clock,setInterval(fn){tick=fn;},setTimeout(fn,ms){timers.push([fn,ms]);},fetch:async()=>{requests++;if(reject)throw Error();return {ok,json:async()=>data};}};
 vm.runInNewContext(src,context);await new Promise(r=>setImmediate(r));
 return {$,tv,events,loads,timers,Hls,tick,plays:()=>plays,recovered:()=>recovered,requests:()=>requests,at(ms){time=start+ms;if(Hls.instance)Hls.instance.playingDate=new Date(time);}};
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
