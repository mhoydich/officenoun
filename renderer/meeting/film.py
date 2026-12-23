import sys,os,json,time,mimetypes,subprocess
from playwright.sync_api import sync_playwright
PUB='/tmp/fauc/public'; W,H,FPS=540,675,30
MODE=sys.argv[1]            # stills "t1,t2,.." or film out.mp4
CA='8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UKu'
src=open(PUB+'/meeting/meeting.js').read()
def sub(a,b):
    global src
    assert src.count(a)==1,(a,src.count(a)); src=src.replace(a,b)
sub('let people = Array.from({ length: 367 }, (_, i) => i + 1), next = 368','let people = root.__PEOPLE.slice(), next = 400')
sub('p = 0.7, closest = 0.7','p = 0.90, closest = 0.90'); sub('performance.now() - 0.7 * FULL, best = 0.7 * FULL','performance.now() - 0.90 * FULL, best = 0.90 * FULL')
sub('const reel = tape(TAPE)','const reel = tape("")'); sub('FULL = 45000','FULL = 88000'); sub('function decide(t) {','function decide(t) { return;'); sub('from === "you" || rnd(3) === 0','false')
sub('  size(); requestAnimationFrame(step); if (LIVE) golive();','  root.__f = { say, guest: (n, e) => guests.push({ n, e }), P: () => p, loud: () => { ac = new root.AudioContext(); loud = true; } }; size(); requestAnimationFrame(step);')
CSS='''header,.door,.pad,.how,footer{display:none!important} body{background:#101d4e;overflow:hidden}
.room{height:649px!important;min-height:0!important;display:grid;grid-template-rows:1fr auto!important}
.slide{width:88%!important;padding:14px 22px 14px!important}.slide p{font-size:21px!important}.slide h1{font-size:43px!important;margin:3px 0 10px!important;font-weight:700!important}.bar{height:24px!important;border-width:4px!important}
.sign{font-size:20px!important;padding:7px 12px 9px!important}.sign b{font-size:34px!important;font-weight:700!important}.sign .best{display:none}
.say{font-size:27px!important;max-width:400px!important;padding:10px 18px 13px!important;line-height:1.14!important}.say b{font-size:18px!important}
.hall{display:none!important}
#strip{position:fixed;left:0;right:0;bottom:0;height:26px;background:#101d4e;color:#ffeecb;font:700 14px/26px Jost;display:flex;justify-content:space-between;padding:0 14px;z-index:9}#strip i{font:500 12.5px/26px "DejaVu Sans Mono",monospace;color:#ffd12e;font-style:normal}
#end{position:fixed;inset:0;background:#101d4e;z-index:8;color:#ffeecb;transform:translateY(100%);font-family:Jost;overflow:hidden}
#end h2{font:700 78px/.95 Jost;letter-spacing:-.035em;margin:44px 34px 0}#end p{font:700 33px/1.1 Jost;color:#ffd12e;margin:20px 34px 0;letter-spacing:-.01em}#end small{display:block;font:500 21px/1.25 Jost;margin:10px 34px 0;color:#c3cdf2}
#end canvas{position:absolute;image-rendering:pixelated;bottom:26px}'''
HTML=open(PUB+'/meeting/index.html').read()
PRE='''<script>
(function(){let s=20261222;Math.random=function(){s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
window.__tones=[];
class P{constructor(o,k){this.o=o;this.k=k;this.v=[]}setValueAtTime(v,t){this.v.push(['s',v,t]);return this}exponentialRampToValueAtTime(v,t){this.v.push(['e',v,t]);return this}linearRampToValueAtTime(v,t){this.v.push(['l',v,t]);return this}set value(v){this.v.push(['s',v,0])}get value(){return 0}}
class N{constructor(k){this.kind=k;this.frequency=new P();this.gain=new P();this.to=null}connect(n){this.to=n;return n}start(t){this.t0=t}stop(t){this.t1=t;window.__tones.push({type:this.type,f:this.frequency.v,g:(this.to&&this.to.gain?this.to.gain.v:[]),t0:this.t0,t1:t})}}
window.AudioContext=class{get currentTime(){return performance.now()/1000}resume(){return Promise.resolve()}createOscillator(){return new N('o')}createGain(){return new N('g')}get destination(){return new N('d')}};
})();</script>'''
def body():
    h=HTML.replace('</head>','<style>@font-face{font-family:Jost;font-weight:500;src:url(/lights/jost-latin-500-normal.woff2)}@font-face{font-family:Jost;font-weight:700 800;src:url(/lights/jost-latin-700-normal.woff2)}</style><style>'+CSS+'</style>'+PRE+'</head>')
    h=h.replace('<script src="lines.js"></script>','<script src="lines.js"></script><script>(function(){const S=OfficeStaff;window.__PEOPLE=[];for(let i=1;__PEOPLE.length<335;i++)if(!/void/.test(S.traits(i).parts[2][0]))__PEOPLE.push(i);MeetingLines.resetClose=["{p} percent. i\\u2019d already called home.".replace("\\u2019","\'")];})();</script>').replace('<script src="bus.js"></script>','')
    h=h.replace('</body>','<div id="end"><h2>you can walk in late too.</h2><p>officenoun.xyz/meeting</p><small>you don\'t need the coin, just an excuse.<br>we have 80 of those.</small><canvas id="ea" width="32" height="32" style="width:320px;height:320px;left:-15px"></canvas><canvas id="eb" width="32" height="32" style="width:320px;height:320px;left:235px"></canvas></div><div id="strip"><span>$OFFICENOUN</span><i>'+CA+'</i></div></body>')
    return h
def route(r):
    u=r.request.url.split('film.test')[1].split('?')[0]
    if u=='/meeting/': return r.fulfill(body=body(),content_type='text/html')
    if u=='/meeting/meeting.js': return r.fulfill(body=src,content_type='text/javascript')
    f=PUB+u
    if os.path.isfile(f): return r.fulfill(body=open(f,'rb').read(),content_type=mimetypes.guess_type(f)[0] or 'application/octet-stream')
    r.fulfill(status=404,body='')
# the script: (ms, javascript)
CUES=[(150,"__f.say(5>4?3:3,\"we've agreed on 'agree', 'on' and 'the'. one word to go.\",{gap:0})"),
      (3900,"__f.say(1,'good. no questions, no hands, no footsteps. i declare this finished.',{gap:0})"),
      (5560,"__f.guest(1892,MeetingLines.excuses.indexOf('i brought bagels. this is the bag.'))"),
      (13950,"__f.say(1,\"okay. let's get started.\",{gap:0})")]
END=16300; TOTAL=19800
def ease(x): x=max(0,min(1,x)); return 1-(1-x)**3
with sync_playwright() as pw:
    b=pw.chromium.launch(); c=b.new_context(viewport={'width':W,'height':H},device_scale_factor=2); pg=c.new_page()
    pg.on('pageerror',lambda e:print('PAGE ERROR',e)); pg.route('**/*',route)
    pg.clock.install(time=1797991200); pg.goto('http://film.test/meeting/'); pg.evaluate("document.fonts.ready"); pg.clock.pause_at(1797991200+20); pg.clock.run_for(200)
    pg.evaluate("window.dispatchEvent(new Event('resize'));__f.loud();for(const [id,n] of [['ea',1892],['eb',3355]]){document.getElementById(id).getContext('2d').putImageData(new ImageData(OfficeStaff.pixels(n),32,32),0,0)}")
    print('excuses',pg.evaluate("MeetingLines.excuses.length"),'idx',pg.evaluate("MeetingLines.excuses.indexOf('i brought bagels. this is the bag.')"))
    pg.clock.run_for(120); t0=pg.evaluate("performance.now()"); want=[float(x)*1000 for x in sys.argv[2].split(',')] if MODE=='stills' else None
    enc=None
    if MODE=='film':
        enc=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','image2pipe','-framerate',str(FPS),'-c:v','mjpeg','-i','-','-c:v','libx264','-crf','17','-preset','medium','-pix_fmt','yuv420p','-movflags','+faststart','silent.mp4'],stdin=subprocess.PIPE)
    cues=list(CUES); n=int(TOTAL/1000*FPS); s0=time.time(); prev=0
    for i in range(n):
        t=i*1000/FPS
        while cues and cues[0][0]<=t: pg.evaluate(cues.pop(0)[1])
        if i: 
            target=round(t); pg.clock.run_for(target-prev); prev=target
        if t>=END-200: pg.evaluate("(k)=>{document.getElementById('end').style.transform='translateY('+(1-k)*100+'%)'}",ease((t-END)/520))
        if MODE=='film': enc.stdin.write(pg.screenshot(type='jpeg',quality=93))
        elif want and t>=want[0]:
            pg.screenshot(path=f'still-{int(want[0]):05d}.png'); print(int(t),'p',round(pg.evaluate('__f.P()'),3),pg.inner_text('#run'),'|',pg.inner_text('#say') if pg.is_visible('#say') else ''); want.pop(0)
            if not want: break
    if enc: enc.stdin.close(); print('ffmpeg',enc.wait(),round(time.time()-s0),'s')
    json.dump({'t0':t0/1000,'tones':pg.evaluate('window.__tones'),'total':TOTAL/1000},open('tones.json','w')); b.close()
