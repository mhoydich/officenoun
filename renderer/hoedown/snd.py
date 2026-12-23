"""the ho-down. a water cooler jug, break room spoons, a keyboard for a washboard, and a banjo made of a paper plate, a ruler and four rubber bands.
an old-time tune of our own in g. 120 a minute in twos, so a sixteenth... one step is four frames at 30 (a step is an eighth of a fast two)."""
import numpy as np, wave, json
SR=48000; FPS=30; SF=4; STEP=SF/FPS; BARS=12; INTRO=32; BAR=16*SF//2          # a bar is 8 steps, 32 frames
END=INTRO+BARS*BAR; TOTAL=END+70
rng=np.random.default_rng(8); o=np.zeros((int((TOTAL/FPS+.8)*SR),2))
def add(t,x,v=1.,pan=0.):
    i=int(t*SR); n=min(len(x),len(o)-i); o[i:i+n,0]+=v*(1-max(0,pan))*x[:n]; o[i:i+n,1]+=v*(1+min(0,pan))*x[:n]
T=lambda d: np.arange(int(d*SR))/SR
hz=lambda k:440*2**((k-69)/12)
def bp(x,lo,hi):
    f=np.fft.rfft(x); w=np.fft.rfftfreq(len(x),1/SR); f*=1/(1+(lo/np.maximum(w,1))**6)/(1+(w/hi)**6); return np.fft.irfft(f,len(x))
def pluck(k,v=1.,d=.62):
    """a rubber band over a paper plate: karplus-strong, a bright pick, and the plate ringing under it"""
    f=hz(k); n=int(d*SR); p=SR/f-.5; N=int(p); frac=p-N; b=rng.uniform(-1,1,N+2); b=b-np.convolve(b,[.5,.5],'same')*.35; b=np.concatenate([b[:max(2,N//7)]*1.0,b[max(2,N//7):]*.55]); y=np.zeros(n); y[:N+2]=b[:n]; dec=.9925 if k<67 else .9905
    for i in range(N+2,n): y[i]=dec*((1-frac)*.5*(y[i-N]+y[i-N-1])+frac*.5*(y[i-N-1]+y[i-N-2]))
    t=np.arange(n)/SR; body=np.sin(2*np.pi*318*t)*np.exp(-t*34)*.22+np.sin(2*np.pi*655*t+1)*np.exp(-t*46)*.14
    y=y/np.abs(y).max(); y=bp(y,150,6800); return v*(y*np.exp(-t*3.6)+body)*np.minimum(1,np.minimum(t*3000,(d-t)*60))
def jug(k,v=1.,d=.3):
    """somebody blowing over a five gallon bottle: a buzz, a round low note, some air"""
    t=T(d); f=hz(k)*(1+.10*np.exp(-t*30)-.03*np.clip((t-d*.55)/(d*.45),0,1)); ph=2*np.pi*np.cumsum(f)/SR; e=np.minimum(1,t*70)*np.minimum(1,(d-t)*24)
    x=np.sin(ph)*.8+.62*np.sin(2*ph+.3)+.40*np.sin(3*ph)+.24*np.sin(4*ph)+.12*np.sin(5*ph); a=bp(rng.standard_normal(len(t)),260,1500)*(.16+.5*np.exp(-t*40)); return v*e*(x*.62+a)
def spoon(v=1.,hi=0):
    t=T(.12); f=(2480 if not hi else 3020)*rng.uniform(.985,1.015); return v*(sum(a*np.sin(2*np.pi*f*r*t+p)*np.exp(-t*q) for r,a,q,p in ((1,.6,52,0),(1.83,.34,70,1),(2.71,.24,95,2),(.61,.3,60,.4)))+bp(rng.standard_normal(len(t)),1800,9000)*np.exp(-t*210)*.8)*np.minimum(1,t*6000)
def keys(v=1.,long=False):
    """thimbles down a keyboard: a run of nine clicks"""
    d=.12 if long else .07; t=T(d+.03); x=np.zeros(len(t)); n=9 if long else 4
    for i in range(n):
        j=int(i/n*d*SR); u=t[:len(t)-j]; q=(bp(rng.standard_normal(len(u)),1500,7200)*np.exp(-u*420)+.4*np.sin(2*np.pi*rng.uniform(1500,2300)*u)*np.exp(-u*300))*(.55+.45*i/n); x[j:]+=q
    return v*x*np.minimum(1,t*4000)
def stomp(v=1.):
    t=T(.3); ph=2*np.pi*np.cumsum(62*(1+1.1*np.exp(-t*50)))/SR; return v*(np.sin(ph)*np.exp(-t*15)+bp(rng.standard_normal(len(t)),180,1300)*np.exp(-t*60)*.6)*np.minimum(1,t*2000)
G,A,B,C,D,E,Fs,g,a,b,c,d,e=55,57,59,60,62,64,66,67,69,71,72,74,76
# the tune: eight bars, our own. each bar is 8 steps; the high g drone comes in between, the way a fifth string does
TUNE=[[(0,b),(1,g),(2,d),(3,b),(4,a),(5,g),(6,E),(7,g)],[(0,D),(1,g),(2,E),(3,g),(4,b),(5,a),(6,g),(7,d)],[(0,e),(1,c),(2,g),(3,e),(4,d),(5,c),(6,a),(7,c)],[(0,b),(1,g),(2,a),(3,b),(4,a),(5,Fs),(6,D),(7,a)],
      [(0,b),(1,g),(2,d),(3,b),(4,e),(5,d),(6,b),(7,g)],[(0,e),(1,d),(2,b),(3,g),(4,E),(5,g),(6,a),(7,b)],[(0,c),(1,a),(2,e),(3,c),(4,b),(5,g),(6,d),(7,b)],[(0,a),(1,b),(2,a),(3,Fs),(4,g),(6,g)]]
ROOT=[43,43,48,50,43,40,45,43]; FIFTH=[50,50,43,45,50,47,50,38]
EV=[]
def ev(f,who,s,bar): EV.append((f,who,s,bar))
for i in range(4): add(i*8/FPS,stomp(.7)); ev(i*8,'count',i,-1)
for bar in range(BARS):
    f0=INTRO+bar*BAR; t0=f0/FPS; p=bar%8 if bar<8 else bar-4                       # aabb, then the last four again
    for s,k in TUNE[p]:
        sw=.010 if s%2 else 0; add(t0+s*STEP+sw,pluck(k+0,.98 if s%2==0 else .74),1,.16); ev(f0+s*SF,'banjo',s,bar)
        if s in (3,7) and bar>=4: add(t0+s*STEP+sw,pluck(79,.26),1,.16)
    if bar>=1:
        for s,k in ((0,ROOT[p]),(4,FIFTH[p])): add(t0+s*STEP,jug(k,.36,.26),1,-.12); ev(f0+s*SF,'jug',s,bar)
        if bar%4==3: add(t0+6*STEP,jug(FIFTH[p]+2,.28,.12),1,-.12); add(t0+7*STEP,jug(FIFTH[p]+4,.28,.12),1,-.12); ev(f0+6*SF,'jug',6,bar); ev(f0+7*SF,'jug',7,bar)
    if bar>=2:
        for s,v,h in ((2,.36,0),(6,.36,0),(3,.20,1),(7,.24,1))+(((5,.18,1),) if bar%2 else ()): add(t0+s*STEP,spoon(v,h),1,.42); ev(f0+s*SF,'spoons',s,bar)
    if bar>=3:
        for s,v,l in ((0,.30,1),(2,.44,0),(3,.26,0),(4,.30,1),(6,.44,0),(7,.26,0)): add(t0+s*STEP,keys(v,l),1,-.42); ev(f0+s*SF,'board',s,bar)
    if bar>=4:
        for s in (0,4): add(t0+s*STEP,stomp(.30)); ev(f0+s*SF,'stomp',s,bar)
e0=END/FPS                                                                       # shave and a haircut would be somebody else's. ours is three and a stomp
for i,(st,k) in enumerate(((0,g),(2,b),(4,d+0))): add(e0+st*STEP,pluck(k,1.),1,.16); ev(END+st*SF,'banjo',st,99)
add(e0+4*STEP,pluck(79,.6,.9),1,.16); add(e0+4*STEP,pluck(55,.95,1.1),1,.16); add(e0,jug(43,.4,.22),1,-.12); add(e0+4*STEP,jug(31,.5,.5),1,-.12); add(e0+4*STEP,stomp(.6)); add(e0+4*STEP,spoon(.5),1,.4); add(e0+4*STEP,keys(.5,True),1,-.4)
EV+=[(END,'jug',0,99),(END+16,'jug',4,99),(END+16,'spoons',4,99),(END+16,'board',4,99),(END+16,'stomp',4,99)]
n=int(TOTAL/FPS*SR); o=o[:n]; dl=int(.017*SR); r=np.zeros_like(o)
for k,q in ((1,.11),(2,.08),(3,.05),(5,.03)): r[dl*k:]+=q*o[:-dl*k][:,::-1]
o=np.tanh((o+r)*1.2); o[-int(.3*SR):]*=np.linspace(1,0,int(.3*SR))[:,None]; o*=.88/np.abs(o).max()
w=wave.open('/tmp/hoe/snd.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((o*32767).astype('<i2').tobytes()); w.close()
json.dump(dict(total=TOTAL,end=END,intro=INTRO,bar=BAR,step=SF,bars=BARS,ev=sorted(EV)),open('/tmp/hoe/ev.json','w')); print(TOTAL/FPS,'s rms',round(20*np.log10(np.sqrt((o**2).mean())),1))
for nm,lo,hi in (('low',30,200),('mid',200,2000),('high',2000,12000)): x=bp(o.mean(1),lo,hi); print(nm,round(20*np.log10(np.sqrt((x**2).mean())),1))
