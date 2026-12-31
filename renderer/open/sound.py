# thirty minutes of sound: twenty-five of a quiet office, then a horse race. everything's made here from sums.
import numpy as np, sys, wave
import script as S
SR=48000; N=1800*SR; rng=np.random.default_rng(8); out=np.zeros((N,2),np.float32)
def lp(x,f):
    from scipy.signal import butter,sosfilt; return sosfilt(butter(2,f/(SR/2),output='sos'),x).astype(np.float32)
def bp(x,a,b):
    from scipy.signal import butter,sosfilt; return sosfilt(butter(2,[a/(SR/2),b/(SR/2)],btype='band',output='sos'),x).astype(np.float32)
def add(t,x,g=1.0,pan=0.0):
    i=int(t*SR); 
    if i>=N or i<0: return
    x=x[:N-i]; out[i:i+len(x),0]+=x*g*np.sqrt((1-pan)/2)*1.2; out[i:i+len(x),1]+=x*g*np.sqrt((1+pan)/2)*1.2
def env(n,a,d): t=np.arange(n)/SR; return (np.minimum(1,t/a)*np.exp(-np.maximum(0,t-a)/d)).astype(np.float32)
def tone(f,s,a=.01,d=.6,h=((1,1),(2,.3),(3,.08))): n=int(s*SR); t=np.arange(n)/SR; return sum(np.sin(2*np.pi*f*k*t)*g for k,g in h).astype(np.float32)*env(n,a,d)
def noise(s): return rng.standard_normal(int(s*SR)).astype(np.float32)
m=lambda k:440*2**((k-69)/12)
def epiano(f,s=3.2):
    n=int(s*SR); t=np.arange(n)/SR; w=np.sin(2*np.pi*f*t+1.1*np.exp(-t*5)*np.sin(2*np.pi*f*2*t))+.12*np.sin(2*np.pi*f*7*t)*np.exp(-t*18); return (w*env(n,.006,1.15)*(1+.12*np.sin(2*np.pi*4.6*t))).astype(np.float32)
# ---- the office: the room itself, and the sea a long way off
base=lp(noise(60),240); base=np.concatenate([base[:-SR*2],base[-SR*2:]*np.linspace(1,0,SR*2)+base[:SR*2]*np.linspace(0,1,SR*2)]).astype(np.float32); one=base[SR*2:]
sea=bp(noise(58),180,900); sea=sea*(0.55+.45*np.sin(2*np.pi*np.arange(len(sea))/SR/ (58/6))**2).astype(np.float32)
fade=lambda x,s=2: np.concatenate([x[:int(s*SR)]*np.linspace(0,1,int(s*SR)),x[int(s*SR):-int(s*SR)],x[-int(s*SR):]*np.linspace(1,0,int(s*SR))]).astype(np.float32)
for k in range(26): add(k*56,fade(one[:58*SR]),.050); add(k*56,fade(sea[:58*SR]),.027,.2)
out[int(1498.5*SR):]=0
# ---- the music: four small pieces with a rest between them, seventy beats a minute
BEAT=60/70; SETS=[[(45,52,55,60,64),(41,48,57,60,64),(48,55,59,64,67),(43,50,59,62,65)],[(50,57,60,65,69),(43,53,59,62,69),(48,55,64,67,71),(45,55,60,64,67)],[(41,48,57,64,67),(40,47,55,62,67),(38,45,53,60,64),(43,50,53,59,64)],[(46,53,62,65,69),(45,52,60,64,67),(43,50,58,62,65),(48,55,58,64,69)]]
MEL=[(12,14,16,19,21,24),(9,12,14,17,19,21),(12,16,19,21,24,26),(10,12,14,17,19,22)]
plan=[(44,322,0),(488,636,1),(660,796,2),(1008,1312,3),(1346,1468,0)]
for a,b,k in plan:
    bars=int((b-a)/(BEAT*4)); r=np.random.default_rng(k*7+int(a))
    for q in range(bars):
        t=a+q*BEAT*4; ch=SETS[k][q%4]; soft=min(1,q/2+.35)*min(1,(bars-q)/2)
        for i,n in enumerate(ch): add(t+i*.028+r.uniform(0,.012),epiano(m(n)),.036*soft*(1.25 if i==0 else 1),(i-2)*.14)
        if q%2 or q>3: [add(t+BEAT*(2+.5*(i%2)),epiano(m(n),2.0),.018*soft,(i-2)*.16) for i,n in enumerate(ch[2:])]
        add(t,tone(m(ch[0]-12),1.9,.012,.7,((1,1),(2,.18))),.075*soft)
        if q>=4 and q%8<6:
            for j in range(3):
                if r.random()<.62: n=60+r.choice(MEL[k]); add(t+BEAT*r.choice([0,.5,1,1.5,2,2.5,3]),epiano(m(n),2.6),.026*soft,r.uniform(-.35,.35))
        if q>=2 and bars-q>2:
            for j in range(8): add(t+j*BEAT/2+(.05 if j%2 else 0),bp(noise(.05),5200,9500)*env(int(.05*SR),.002,.013),(.010 if j%2 else .006)*soft,.25)
            for j in (1,3): add(t+j*BEAT,bp(noise(.12),900,2600)*env(int(.12*SR),.002,.035),.030*soft,-.12)
# ---- what happens in the room
def thud(t,g=.12,f=95): add(t,tone(f,.35,.004,.07,((1,1),(1.6,.4)))+lp(noise(.35),420)*env(int(.35*SR),.003,.05)*.8,g)
for a,b in S.DOORS:
    add(a,bp(noise(.16),700,2400)*env(int(.16*SR),.004,.03),.05,.7); thud(b,.085,120)
n=int(28*SR); add(80,bp(noise(28),500,3200)*np.linspace(.05,1,n).astype(np.float32)**2,.05,.25); add(108,tone(1900,.08,.001,.012),.09,.25)
for i in range(12): add(122+i*2,fade(bp(noise(.9),300,1500),.12),.045,-.7); add(122.9+i*2,bp(noise(.07),1800,5200)*env(int(.07*SR),.001,.016),.05,-.7)
for a in (158,548):
    s=28; n=s*SR; q=np.linspace(0,1,n); x=lp(noise(s),260)*np.sin(np.pi*q)**1.5; i=int(a*SR); out[i:i+n,0]+=(x*(1-q)*.17).astype(np.float32); out[i:i+n,1]+=(x*q*.17).astype(np.float32)
t=196.0
while t<260: add(t,tone(rng.uniform(900,1700),.07,.002,.014,((1,1),)),.016,.65); t+=rng.uniform(.05,.16)
for i in range(18): add(392+i*4,tone(740,.16,.004,.05,((1,1),(2,.2))),.04,-.7); add(392.25+i*4,tone(622,.2,.004,.06,((1,1),(2,.2))),.04,-.7)
for i in range(3): thud(462.2+i*.5,.17,80)
for i in range(26): add(464.2+rng.uniform(0,3.2),bp(noise(.12),1500,6500)*env(int(.12*SR),.01,.03),.045,rng.uniform(-.9,-.1))
t=643.0
while t<858: x=lp(noise(1.5),380)*np.sin(np.pi*np.linspace(0,1,int(1.5*SR)))**2; add(t,x.astype(np.float32),.040,-.35); t+=3.0
for i in range(20): add(716+i*1.0+rng.uniform(0,.3),(np.sin(2*np.pi*np.cumsum(np.linspace(260,520,int(.09*SR)))/SR)*env(int(.09*SR),.01,.03)).astype(np.float32),.06,-.6)
add(803,fade(lp(noise(20),500)*(.6+.4*np.sin(np.arange(20*SR)/SR*9)).astype(np.float32),.4),.10,.25); thud(823,.16,70)
for a,b in ((922,924.4),(952,955)):
    t=a
    while t<b: add(t,bp(noise(.07),250,1400)*env(int(.07*SR),.002,.02),.16); t+=.11
add(974,tone(330,.12,.002,.03),.13); add(974.02,(np.sin(2*np.pi*np.cumsum(np.concatenate([np.linspace(620,880,int(.16*SR)),np.linspace(880,560,int(.26*SR))]))/SR)*np.sin(np.pi*np.linspace(0,1,int(.16*SR)+int(.26*SR)))).astype(np.float32),.045) # something like a cat
add(1062,tone(1500,.05,.001,.01),.09); add(1138,tone(1500,.05,.001,.01),.09)
for i,(f,s) in enumerate(((523,.16),(523,.16),(784,.5))): add(1139+i*.2,tone(f,s,.02,.3,((1,1),(2,.5),(3,.35),(4,.2))),.035,.1)
add(1282.0,tone(392,.1,.004,.05),.07,.2); add(1282.16,tone(330,.14,.004,.06),.07,.2)
# ---- the race. first call is an old bugle call that belongs to everybody
G5,C,E,G,=67,72,76,79
CALL=[(G5,.16),(C,.16),(E,.16),(G,.16),(G,.16),(G,.16),(E,.16),(E,.16),(E,.16),(C,.16),(E,.16),(C,.16),(G5,.48),(G5,.16),(C,.16),(E,.16),(G,.16),(G,.16),(G,.16),(E,.16),(E,.16),(E,.16),(G5,.16),(G5,.16),(G5,.16),(C,.7)]
def bugle(t,g=.05,far=False):
    for n,s in CALL:
        k=int((s+.08)*SR); u=np.arange(k)/SR; f=m(n); x=sum(np.sin(2*np.pi*f*h*u+.02*np.sin(2*np.pi*5.5*u))*a for h,a in ((1,1),(2,.75),(3,.55),(4,.3),(5,.16)))*np.minimum(1,u/.018)*np.minimum(1,np.maximum(0,(s+.05-u))/.05); add(t,lp(x.astype(np.float32),1500 if far else 4200),g,.1); t+=s*1.06
bugle(1476,.022,True)
Z=1500; crowd=bp(noise(300),220,1500); mur=bp(noise(300),300,900)
def swell(points): x=np.arange(300*SR)/SR; return np.interp(x,[p[0] for p in points],[p[1] for p in points]).astype(np.float32)
wob=(1+.25*np.sin(np.arange(300*SR)/SR*2.1)+.18*np.sin(np.arange(300*SR)/SR*5.3+1)).astype(np.float32)
add(Z,mur*wob*swell([(0,0),(1.4,0),(5,1),(98,1),(106,.45),(114,.35),(117,1.2),(140,1.0),(190,.9),(230,.5),(270,.12),(281,0),(300,0)]),.030)
FIN=float(sys.argv[1]) if len(sys.argv)>1 else 182.0
add(Z,crowd*wob*swell([(0,0),(115,0),(117,.5),(125,.25),(150,.35),(FIN-14,.7),(FIN-2,1.7),(FIN+3,2.0),(FIN+9,1.0),(FIN+18,.35),(FIN+34,0),(300,0)]),.040)
for i in range(420): # clapping, after
    a=FIN+1.5+rng.gamma(2.2,3.0); 
    if a<FIN+24: add(Z+a,bp(noise(.03),900,3600)*env(int(.03*SR),.001,.007),.05*np.exp(-(a-FIN)/11),rng.uniform(-.8,.8))
def tune(t,to,notes,step,g,h=((1,1),(2,.5),(4,.25))):
    k=0
    while t<to:
        n,l=notes[k%len(notes)]; 
        if n: add(t,tone(m(n),l*step*1.02,.02,l*step*.9,h),g*min(1,(to-t)/3),.0)
        t+=l*step; k+=1
ORG=[(67,1),(64,1),(60,1),(64,1),(67,1),(72,2),(0,1),(76,1),(74,1),(72,1),(64,1),(66,1),(67,2),(0,1),(69,1),(71,1),(72,1),(71,1),(69,1),(67,2),(0,1),(65,1),(64,1),(62,1),(67,1),(59,1),(60,2),(0,1)]
tune(Z+4,Z+66,ORG,.24,.026)
for t0,to in ((4,66),):
    t=Z+t0; k=0
    while t<Z+to: b=(48,43)[(k//4)%2]; add(t,tone(m(b),.3,.01,.12,((1,1),(2,.4))),.05); add(t+.24,tone(m(b+12),.12,.01,.05,((1,1),(2,.4))),.022); add(t+.24,tone(m(b+16),.12,.01,.05,((1,1),(2,.4))),.022); t+=.48; k+=1
bugle(Z+70,.055)
clop=lambda f,g:(lambda n:(bp(noise(n),f*.8,f*2.2)*env(int(n*SR),.001,.012)+tone(f,n,.001,.016,((1,1),))*.7)*g)(.06)
t=Z+76
while t<Z+99: add(t,clop(rng.uniform(420,760),1),.055,rng.uniform(-.5,.5)); t+=rng.uniform(.05,.12)
for i in range(3): add(Z+115+i*.11,tone(1318,.9,.002,.35,((1,1),(2.76,.5),(5.4,.2))),.055) # the bell, and the gate
add(Z+115,lp(noise(.5),900)*env(int(.5*SR),.002,.08),.25)
for h in range(8): # eight horses, da da dum
    off=rng.uniform(0,.44); st=rng.uniform(.425,.455); t=Z+115.4+off
    while t<Z+FIN+4:
        g=.6+.5*np.exp(-((t-Z-FIN)/7)**2)+.35*np.exp(-((t-Z-117)/4)**2)
        for d in (0,.09,.19): add(t+d,lp(noise(.09),260)*env(int(.09*SR),.002,.02)+tone(70+h*4,.09,.002,.022,((1,1),)),.115*g*(1.3 if d==.19 else 1),np.sin(h)*.55)
        t+=st
tune(Z+FIN+20,Z+276,[(72,2),(76,1),(74,1),(72,2),(67,2),(69,1),(71,1),(72,4),(0,2)],.3,.017)
q=np.linspace(0,1,14*SR); mow=np.sin(2*np.pi*np.cumsum(88+4*np.sin(2*np.pi*q*3))/SR); mow=lp(np.sign(mow).astype(np.float32),700)*np.interp(q,[0,.12,.85,1],[0,1,.8,0]).astype(np.float32); i=int((Z+283)*SR); out[i:i+len(mow),0]+=mow*(.05*(1-q)+.012).astype(np.float32); out[i:i+len(mow),1]+=mow*(.05*q+.012).astype(np.float32)
out[int((Z+298)*SR):]=0; k=int(1.2*SR); out[:k]*=0; j=int(.8*SR); out[k:k+j]*=np.linspace(0,1,j)[:,None]
pk=np.abs(out).max(); rms=lambda a,b:20*np.log10(np.sqrt((out[int(a*SR):int(b*SR)]**2).mean())+1e-9); print('peak',pk,'work',rms(60,300),'quiet',rms(330,380),'race',rms(1615,1680),'cheer',rms(1500+FIN,1500+FIN+5))
out=np.tanh(out*2.25); w=wave.open('show.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(out,-1,1)*32000).astype('<i2').tobytes()); w.close(); print('peak now',np.abs(out).max())
