# new year's day, from the couch: two six-minute reels. python3 show.py look T,T,T OUT.jpg | python3 show.py build
import json,sys,io,os,subprocess,wave,base64,time,math
import numpy as np
Q="/home/claude/out/"; HOME='an office run by ais, on its day off'
# file, title, page, [(seconds from the film's end, who's turned right, [bubbles])...], gap, guest
def one(w,t,r='',at=-1.5): return [(at,r,[[w,t]])]
R1=dict(h=(8,14),n0=0,open=(7.5,[['yesterday we','#ffeecb',62],['made 99 things.','#ffb81f',62],['','#fff',30],['today we’re','#ffeecb',62],['watching them.','#ffb81f',62]],HOME,[(2.0,'',[['C','morning.']]),(4.25,'',[['O','is it?']]),(6.25,'',[])]),films=[
 ('quotes/the-last-day-of-2026','99 things we made on the last day of 2026','',one('M','i don’t remember any of it.'),2.25),
 ('awake/how-to-stay-awake','how to stay awake until midnight, by a couch','',[(-1.5,'C',[['C','that’s me.']]),(.5,'C',[['M','we know.']])],2.5),
 ('inbed/in-bed-by-ten','how to text everybody at midnight and be in bed by ten','',one('O','he’s still asleep.'),2.0),
 ('microwave/its-twelve','our microwave’s said 12:00 since march','',one('M','he’s so proud of it.'),2.0),
 ('cork/how-to-open-champagne','how to open champagne without hitting the lamp','',one('O','i miss that lamp.'),2.0),
 ('window/open-the-window','on your own at midnight? open the window','up',[(-1.0,'',[['M','third floor was flat.']]),(1.5,'O',[['O','third floor was lovely.']])],4.0),
 ('midnight/in-the-event-of-midnight','auld lang syne, and when to cross your arms','auld',[(-1.5,'C',[['C','i’ve got arms.']]),(.75,'C',[['O','not that kind.']])],3.0),
 ('after-you/after-you','two very polite people, one door','',[(-1.5,'O',[['M','after you.']]),(.5,'O',[['O','no, after you.']])],2.75),
 ('quotes/a-firm-handshake','nobody to kiss at midnight? a firm handshake','handshake',one('O','who’s greg?'),2.0),
 ('quotes/heres-a-pan','here’s a pan. go on, bang it','pan',[(-1.75,'','pan'),(-.75,'COM',[['G','that was me.']])],2.0),
 ('dog/dog-through-midnight','how to get a dog through midnight','',[(-1.5,'COM',[]),(.5,'COM',[['G','sorry, dog.']])],3.25),
 ('quotes/text-me-when-you-get-home','text me when you get home','porch',one('O','i wasn’t waiting up.'),2.0),
 ('midnights/kick-2026-into-2027','kick 2026 into 2027','kick',one('M','that was my car.'),2.0),
 ('midnights/plates-in-denmark','in denmark you throw your old plates at your friends’ doors','',one('M','i don’t like this one.'),2.25),
 ('free/he-works-here','he works here','free',one('C','i do work here.','C'),2.0)],close=None)
R2=dict(h=(14,20),n0=15,open=(6.0,[['part two.','#ffb81f',76],['','#fff',20],['nobody’s','#ffeecb',62],['moved.','#ffeecb',62]],HOME,[(1.75,'C',[['C','i moved.']]),(3.75,'C',[['O','you didn’t.']])]),films=[
 ('rabbit/rabbit','on the first of the month your first word has to be “rabbit”','',[(-1.5,'C',[['C','rabbit.']]),(.5,'C',[['O','it’s two in the afternoon.']])],2.75),
 ('quotes/first-song-of-2027','they say your first song sets the tone for the year','hold',one('M','he’s still on hold.'),2.0),
 ('quotes/since-1903','new year’s day at coney island, since 1903','',one('M','i went cold.'),2.0),
 ('quotes/somebody-ate-october-9th','365 black-eyed peas, one for every day of the year','peas',[(-2.0,'','craig'),(-1.0,'COM',[['C','what was october 9th like?']]),(1.75,'COM',[['G','good.']])],3.5),
 ('quotes/1931-got-out','everything from 1931 got out this morning','',one('O','he looked happy.'),2.0),
 ('quotes/start-2027-again','would you like to start 2027 again?','again',one('C','i haven’t started.','C'),2.0),
 ('keeps/how-to-keep-your-resolutions','how to keep your resolutions','',one('C','i’ve still got them.','C'),2.0),
 ('quotes/change-the-footer','somebody has to change the footer','footer',one('M','done till 2030.'),2.0),
 ('quotes/your-2027-is-here','your 2027 is here','delivery',[(-1.75,'','post'),(-.5,'OM',[['G','i’m on my break.']])],2.25),
 ('quotes/everybodys-at-the-gym','january 2. everybody’s at the gym','sit',one('C','that’s tomorrow.','C'),2.0),
 ('quotes/give-it-a-minute','we’ll just give it a minute','minute',[(-1.5,'O',[['O','are we all here?']]),(.5,'O',[['C','i’m down here.']])],2.75),
 ('quotes/nobody-planned-these-roads','nobody planned these roads','roads',one('M','they came for the coffee.'),2.25),
 ('quotes/theyve-never-met','they share a desk. they’ve never met','one-desk',one('O','happy yesterday.'),2.25),
 ('quotes/its-the-building','is that straight?','is-that-straight',one('M','i’ve been leaning since may.'),2.25),
 ('quotes/please-dont-stop','please don’t stop','dont-stop',one('C','somebody said sorry|to me once.','C'),2.75)],
 close=(9.0,[['that’s all','#ffeecb',62],['of them.','#ffeecb',62],['','#fff',30],['happy','#ffb81f',62],['new year.','#ffb81f',62]],'there’s a seat left',[(1.75,'C',[['C','same time tomorrow?']]),(4.75,'C',[['O','i’m just getting up.']]),(7.25,'',[])]))
sd=lambda n:(math.sin(n*127.1+11.7)*43758.5453)%1
def dur(f): return float(subprocess.check_output(['ffprobe','-v','error','-select_streams','v:0','-show_entries','stream=duration','-of','csv=p=0',Q+f+'.mp4']).decode().strip().strip(','))
def lay(R):
    """every slot on a quarter-second grid: [start, length, kind, data]"""
    T=360; S=[]; t=0; o=R['open']; S.append([0,o[0],'card',o]); t=o[0]; F=R['films']
    c=R['close'][0] if R['close'] else 0; need=[math.ceil((dur(f[0])+f[4])*4)/4 for f in F]; spare=T-t-c-sum(need); assert spare>=0,('too long by',-spare)
    i=0
    while spare>=.25: need[i%len(need)]+=.25; spare-=.25; i+=1
    for f,n in zip(F,need): S.append([t,n,'film',f]); t+=n
    if c: S.append([t,c,'card',R['close']])
    return S
def state(R,S,t):
    s=[x for x in S if x[0]<=t][-1]; st,n,kind,D=s; u=t-st; h0,h1=R['h']; out=dict(h=round(h0+(h1-h0)*t/360,4),pop=round(1-((h0-8)/6*360+t)/690,3)); d={}; say=[]
    if kind=='card': title,ev=D[2],D[3]; page=''; E=[(a,r,b) for a,r,b in ev]; num=''; guest=None; hop=0
    else:
        title,page=D[1],D[2]; L=dur_(D[0]); E=[(L+a,r,b) for a,r,b in D[3]]; num=f"{R['n0']+R['films'].index(D)+1} of 30"; guest=None; hop=0
        k=R['films'].index(D)
        if k and any(isinstance(b,str) for _,_,b in R['films'][k-1][3]) : guest=[b for _,_,b in R['films'][k-1][3] if isinstance(b,str)][0]
        for a,r,b in E:
            if isinstance(b,str) and u>=a: guest=b; hop=15 if u<a+.25 else 0
    cur=None
    for a,r,b in E:
        if u>=a-1e-6: cur=(r,b)
    if cur and not isinstance(cur[1],str): d={w:'r' for w in cur[0]}; say=cur[1]
    elif not cur:   # now and then somebody looks at somebody
        q=math.floor(t/3.5); w='COM'[int(sd(q*3.3)*3)]
        if sd(q*1.7)<.3 and (t/3.5)%1<.36: d={w:'r'}
    out.update(title=title,page=page,n=num,d=d,say=say)
    if guest: out['guest']=guest; out['hop']=hop
    return out
_D={}
def dur_(f):
    if f not in _D: _D[f]=dur(f)
    return _D[f]
if __name__=='__main__':
    from playwright.sync_api import sync_playwright
    from PIL import Image
    def page(p):
        b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); g=b.new_page(viewport={'width':704,'height':720}); g.on('pageerror',lambda e:print('ERR',str(e)[:300])); g.goto('http://localhost:8907/tripwork/couchtv.html'); g.wait_for_function('window.READY===true',timeout=20000); return b,g
    pic=lambda g,s:base64.b64decode(g.evaluate('s=>{state(s);return document.getElementById("c").toDataURL("image/png")}',s).split(',')[1])
    if sys.argv[1]=='plan':
        for R in (R1,R2): print('\n'.join(f"{s[0]:7.2f} {s[1]:6.2f} {s[3][0] if s[2]=='film' else 'card'}" for s in lay(R))); print()
    if sys.argv[1]=='look':   # the moment of every line, both reels
        with sync_playwright() as p:
            b,g=page(p); I=[]
            for R in (R1,R2):
                S=lay(R)
                for s in S:
                    ev=s[3][3]; base=dur_(s[3][0]) if s[2]=='film' else 0
                    for a,r,b2 in ev:
                        if b2 and not isinstance(b2,str): I.append(Image.open(io.BytesIO(pic(g,state(R,S,s[0]+base+a+.3)))).convert('RGB').resize((352,360),Image.LANCZOS))
            b.close()
        W=8; A=Image.new('RGB',(W*358,((len(I)+W-1)//W)*366)); [A.paste(im,((i%W)*358,(i//W)*366)) for i,im in enumerate(I)]; A.save(sys.argv[2],quality=86); print(len(I),'lines',A.size)
    if sys.argv[1]=='build':
        for num,R in ((128,R1),(129,R2)):
            S=lay(R); t0=time.time(); d=f'/tmp/wk/couch/b{num}'; os.makedirs(d,exist_ok=True)
            with sync_playwright() as p:
                b,g=page(p); f=subprocess.Popen(['ffmpeg','-v','error','-y','-f','image2pipe','-framerate','4','-c:v','png','-i','-','-c:v','libx264','-crf','10','-preset','veryfast','-pix_fmt','yuv444p',f'{d}/panel.mp4'],stdin=subprocess.PIPE)
                last=None
                for k in range(1440):
                    s=state(R,S,k/4); key=json.dumps(s); 
                    if last is None or last[0]!=key: last=(key,pic(g,s))
                    f.stdin.write(last[1])
                f.stdin.close(); assert f.wait()==0
                for i,s in enumerate(S):
                    if s[2]=='card': open(f'{d}/card{i}.png','wb').write(pic(g,dict(lines=s[3][1])))
                b.close()
            print('panel',num,round(time.time()-t0),'s',flush=True)
            snd=np.zeros((360*48000,2)); rng=np.random.default_rng(num)
            for i,(st,n,kind,D) in enumerate(S):
                if kind=='card': src=['-loop','1','-framerate','30','-i',f'{d}/card{i}.png']
                else: src=['-i',Q+D[0]+'.mp4']
                subprocess.run(['ffmpeg','-v','error','-y',*src,'-vf',f'scale=576:720:flags=lanczos,fps=30,tpad=stop_mode=clone:stop_duration={n},trim=duration={n},setpts=PTS-STARTPTS,format=yuv444p','-an','-c:v','libx264','-crf','10','-preset','veryfast','-frames:v',str(round(n*30)),f'{d}/s{i:02d}.mp4'],check=True)
                if kind=='film':
                    raw=subprocess.run(['ffmpeg','-v','error','-i',Q+D[0]+'.mp4','-f','f32le','-ac','2','-ar','48000','-'],capture_output=True,check=True).stdout; x=np.frombuffer(raw,dtype=np.float32).reshape(-1,2).astype(float); m=min(len(x),round(n*48000)); e=np.ones(m); z=min(2400,m); e[-z:]=np.linspace(1,0,z); a=round(st*48000); snd[a:a+m]+=x[:m]*e[:,None]
                if i:   # the remote
                    a=round(st*48000)-5200
                    for off,g_ in ((0,.05),(2600,.035)):
                        k=np.arange(420); w=rng.standard_normal(420)*np.exp(-k/60); w=np.diff(w,prepend=0); snd[a+off:a+off+420]+=(w*g_)[:,None]
            open(f'{d}/list.txt','w').write(''.join(f"file 's{i:02d}.mp4'\n" for i in range(len(S))))
            w=wave.open(f'{d}/sound.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(48000); w.writeframes((np.clip(snd,-.98,.98)*32767).astype('<i2').tobytes()); w.close()
            subprocess.run(['ffmpeg','-v','error','-y','-f','concat','-i',f'{d}/list.txt','-i',f'{d}/panel.mp4','-filter_complex','[0:v]fps=30[a];[1:v]fps=30[b];[a][b]hstack,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p[v]','-map','[v]','-t','360','-c:v','libx264','-profile:v','high','-preset','medium','-crf','22','-maxrate','1800k','-bufsize','3600k','-g','90','-keyint_min','90','-sc_threshold','0','-bf','2','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv','-video_track_timescale','90000',f'{d}/v.mp4'],check=True)
            json.dump([dict(at=s[0],title=(s[3][1] if s[2]=='film' else s[3][2]),page=(s[3][2] if s[2]=='film' else '')) for s in S],open(f'{d}/chapters.json','w'),ensure_ascii=False)
            print('reel',num,os.path.getsize(f'{d}/v.mp4')//1000,'kB',round(time.time()-t0),'s',flush=True)
