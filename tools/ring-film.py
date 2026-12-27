"""the ring, played once round. the page draws it, one frame at a time on a clock we turn by hand."""
import json,math,subprocess,sys,os
import numpy as np
from playwright.sync_api import sync_playwright as P
W=json.load(open('/tmp/oo2/public/by/ring.json')); ppl=W['people']; L=W['links']; n=len(ppl); ix={p['slug']:i for i,p in enumerate(ppl)}; FPS=30; SR=44100; S=1080
# --- the score: (time, who, few)
sc=[(.5,ix['lucas'],False),(3.0,ix['guruguruhyena'],False)]; a=ix['guruguruhyena']; b=ix['paraxenod']; steps=n+((b-a)%n); t=6.0; T=14.5
ease=lambda u:(1-math.cos(math.pi*u))/2
for k in range(1,steps+1):
    lo,hi=0,1
    for _ in range(30):
        m=(lo+hi)/2
        if ease(m)*steps<k-.5: lo=m
        else: hi=m
    sc.append((t+lo*T,(a+k)%n,k<steps))
END=t+T; sc.append((END+.25,b,False)); LEN=END+5.2; print(len(sc),'landings',round(LEN,1),'s')
# --- the strings
SCALE=[0,2,4,7,9]; PITCH=[130.81*2**((SCALE[i%5]+12*(i//5))/12) for i in range(18)][::-1]; rng=np.random.default_rng(4)
def string(f):
    m=round(SR/f); s=np.zeros(m); last=0
    for i in range(m): last=last*.55+(rng.random()*2-1)*.45; s[i]=last
    keep=.993 if f>500 else .997; N=int(SR*1.9); d=np.zeros(N); s=s.tolist(); p=0; o=[0.0]*N
    for i in range(N): q=p+1 if p+1<m else 0; o[i]=s[p]; s[p]=(s[p]+s[q])*.5*keep; p=q
    d=np.array(o); d*=.9/np.abs(d).max(); d[-6000:]*=np.linspace(1,0,6000); return d
ST=[string(f) for f in PITCH]; span=lambda k:(lambda d:min(d,1-d)*2)(abs(L[k][0]-L[k][1])/n); mix=np.zeros((int(SR*(LEN+3)),2))
for at,i,few in sc:
    ks=sorted([k for k in range(len(L)) if i in L[k][:2]],key=lambda k:-span(k)); some=[k for j,k in enumerate(ks) if j%math.ceil(len(ks)/5)==0] if few else ks; gap=min(.07,1.3/len(ks)); v=.5/math.sqrt(1+len(some)*.35)*(.62 if few else 1)
    for j,k in enumerate(some):
        o=L[k][1] if L[k][0]==i else L[k][0]; pan=.5+.36*math.cos(o/n*2*math.pi-math.pi/2); s=ST[max(0,min(17,int(math.floor((1-span(k))*17+.5))))]*v; q=int((at+j*gap)*SR); mix[q:q+len(s),0]+=s*math.cos(pan*math.pi/2); mix[q:q+len(s),1]+=s*math.sin(pan*math.pi/2)
ir=rng.normal(0,1,(int(SR*1.4),2))*np.exp(-np.arange(int(SR*1.4))/SR*4.2)[:,None]; ir[:200]*=0; F=2**int(np.ceil(np.log2(len(mix)+len(ir)))); wet=np.stack([np.fft.irfft(np.fft.rfft(mix[:,c],F)*np.fft.rfft(ir[:,c],F),F)[:len(mix)] for c in(0,1)],1); wet*=np.abs(mix).max()/np.abs(wet).max()
mix=(mix*.86+wet*.30)[:int(SR*LEN)]; mix[-int(SR*1.2):]*=np.linspace(1,0,int(SR*1.2))[:,None]; mix*=.84/np.abs(mix).max(); (mix*32767).astype('<i2').tofile('/tmp/harp/a.pcm')
# --- the picture
CSS=f"""*{{box-sizing:border-box}}body{{margin:0;width:{S}px;height:{S}px;overflow:hidden;background:radial-gradient(760px 760px at 50% 50%,#232850,#14162b 72%);color:#fff0d6;font:700 45px/1.08 Jost}}
.ring{{position:absolute!important;left:36px;top:36px;width:{S-72}px!important;max-width:none!important;margin:0!important}}.hub img{{max-width:330px!important;max-height:290px!important}}.hub b{{font-size:44px!important;text-decoration:none!important;margin-top:16px;max-width:440px}}
.tl,.bl{{position:absolute;left:40px}}.tl{{top:34px}}.bl{{bottom:36px;font-weight:500;font-size:36px;color:#ffcf6b}}#f{{position:absolute;width:46px;height:46px;margin:-23px;border-radius:50%;background:rgba(255,240,214,.34);box-shadow:0 0 0 2px rgba(255,240,214,.75),0 0 34px rgba(255,190,60,.6);opacity:0}}"""
H=f"""<!doctype html><meta charset=utf-8><link rel=stylesheet href=/piece/piece.css><style>{CSS}</style><script>let T=0,Q=[];performance.now=()=>T;window.requestAnimationFrame=(f)=>{{Q.push(f);return Q.length}};window.tick=(t)=>{{T=t;const q=Q;Q=[];q.forEach(f=>f(t))}};</script>
<div class=tl>they own<br>each<br>other's<br>work</div><div class=bl>officenoun.xyz/by</div><div><div class=ring data-later data-who=lucas><canvas></canvas><div class=rim></div><div class=hub><a><img alt=''><b></b></a></div></div></div><div id=f></div>
<script type=module>import{{ring}}from'/by/ring.js';window.R=await ring(document.querySelector('.ring'));window.ok=1</script>"""
def main(only=None,out='/tmp/harp/ring.mp4'):
    N=int(LEN*FPS); ff=None if only else subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','image2pipe','-framerate',str(FPS),'-c:v','mjpeg','-i','-','-f','s16le','-ar',str(SR),'-ac','2','-i','/tmp/harp/a.pcm','-map','0:v','-map','1:a','-vf','scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p','-c:v','libx264','-crf','18','-preset','medium','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-af','loudnorm=I=-15:TP=-1.5:LRA=9','-ar','48000','-c:a','aac','-b:a','192k','-shortest','-movflags','+faststart',out],stdin=subprocess.PIPE)
    with P() as p:
        b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); g=b.new_page(viewport={'width':S,'height':S}); g.route('**/card',lambda r:r.fulfill(status=200,content_type='text/html',body=H)); g.goto('http://127.0.0.1:8821/card'); g.wait_for_function('window.ok'); g.evaluate('document.fonts.ready')
        g.evaluate("Promise.all(R.people.map(p=>new Promise(k=>{const i=new Image();i.onload=i.onerror=k;i.src='/wall/art/'+p.pic;(window.K??=[]).push(i)})))"); g.wait_for_timeout(300); q=0; ang=None
        for f in range(N):
            ts=f/FPS
            while q<len(sc) and sc[q][0]<=ts: g.evaluate(f"tick({ts*1000});R.go({sc[q][1]},{str(sc[q][2]).lower()})"); q+=1
            # the finger: it slides from one landing to the next, and lifts at the end
            cur=sc[q-1] if q else sc[0]; nx=sc[q] if q<len(sc) else None; A=cur[1]
            if nx is not None and q:
                d=((nx[1]-A+n/2)%n)-n/2; w=nx[0]-cur[0]; u=(ts-cur[0])/w; u=max(0,(u-(1-min(1,.55/w)))/min(1,.55/w)); A=A+d*(u*u*(3-2*u))
            th=A/n*2*math.pi-math.pi/2; r=(S-72)*.435+8; op=min(1,ts/.5)*(1 if ts<END+1.2 else max(0,1-(ts-END-1.2)/.5))
            g.evaluate(f"(async()=>{{const e=document.getElementById('f').style;e.left='{S/2+math.cos(th)*r:.1f}px';e.top='{S/2+math.sin(th)*r:.1f}px';e.opacity={op:.3f};tick({ts*1000});const i=document.querySelector('.hub img');if(i.src)await i.decode().catch(()=>{{}})}})()")
            if only and f not in only: continue
            j=g.screenshot(type='jpeg',quality=94)
            if only: open(f'/tmp/harp/f{f}.jpg','wb').write(j)
            else: ff.stdin.write(j)
        b.close()
    if ff: ff.stdin.close(); assert ff.wait()==0; print(os.path.getsize(out)//1000,'kB')
if __name__=='__main__': main([int(x) for x in sys.argv[1:]] or None)
