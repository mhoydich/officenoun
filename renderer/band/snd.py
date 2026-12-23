"""the office band. a trash can, a stapler, a paper clip, four mugs and a water cooler. 112.5 a minute, so a step is four frames."""
import numpy as np, wave, json
SR=48000; FPS=30; STEP=4/FPS; BAR=64; TOTAL=64*7+76
rng=np.random.default_rng(3); o=np.zeros((int((TOTAL/FPS+.6)*SR),2))
def add(t,x,v=1.,pan=0.):
    i=int(t*SR); n=min(len(x),len(o)-i); o[i:i+n,0]+=v*(1-max(0,pan))*x[:n]; o[i:i+n,1]+=v*(1+min(0,pan))*x[:n]
T=lambda d: np.arange(int(d*SR))/SR
def bp(x,lo,hi):
    f=np.fft.rfft(x); w=np.fft.rfftfreq(len(x),1/SR); f*=1/(1+(lo/np.maximum(w,1))**6)/(1+(w/hi)**6); return np.fft.irfft(f,len(x))
def can(v=1.):
    t=T(.55); ph=2*np.pi*np.cumsum(73.4*(1+1.3*np.exp(-t*38)))/SR; b=np.sin(ph)*np.exp(-t*9)
    m=sum(a*np.sin(2*np.pi*f*t+p)*np.exp(-t*q) for f,a,q,p in ((211,.30,13,0),(287,.24,15,1),(398,.22,17,2),(547,.17,20,.5),(733,.13,24,1.7),(1190,.09,30,.2),(1810,.05,38,2.2)))
    k=bp(rng.standard_normal(len(t)),700,5200)*np.exp(-t*85)*.55; return v*(b*.95+m*.75+k)*np.minimum(1,t*2500)
def staple(v=1.):
    t=T(.24); x=np.zeros(len(t))
    def hit(at,d,g,lo,hi,modes):
        i=int(at*SR); u=t[:len(t)-i]; n=bp(rng.standard_normal(len(u)),lo,hi)*np.exp(-u*d)*g; r=sum(a*np.sin(2*np.pi*f*u+f)*np.exp(-u*q) for f,a,q in modes); x[i:]+=(n+r*g*.5)*np.minimum(1,u*6000)
    hit(0,170,.42,2200,9000,((3150,.3,120),)); hit(.034,62,1.5,900,6800,((1480,.42,50),(2230,.36,58),(3390,.24,70),(410,.5,46))); return v*x
def tick(v=1.):
    t=T(.05); f=5200+rng.uniform(-500,900); return v*(bp(rng.standard_normal(len(t)),4200,14000)*np.exp(-t*190)*.55+np.sin(2*np.pi*f*t)*np.exp(-t*150)*.28)
hz=lambda k:440*2**((k-69)/12)
def mug(k,v=1.):
    t=T(.7); f=hz(k); return v*(np.sin(2*np.pi*f*t)*np.exp(-t*8)*.62+np.sin(2*np.pi*f*2.71*t+.4)*np.exp(-t*17)*.24+np.sin(2*np.pi*f*5.1*t)*np.exp(-t*32)*.12+bp(rng.standard_normal(len(t)),2500,9000)*np.exp(-t*260)*.3)*np.minimum(1,t*4000)
def glug(k,v=1.):
    t=T(.26); f=hz(k)*(1+.55*np.clip((t-.07)/.13,0,1)**2); return v*np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-np.maximum(0,t-.05)*13)*np.minimum(1,t*140)
def pencil(v=1.):
    t=T(.09); return v*(np.sin(2*np.pi*1650*t)*np.exp(-t*75)+.5*np.sin(2*np.pi*2710*t)*np.exp(-t*95)+bp(rng.standard_normal(len(t)),1500,6000)*np.exp(-t*220)*.5)*.7
def bell(k,v=1.):
    t=T(1.9); f=hz(k); return v*sum(a*np.sin(2*np.pi*f*r*t+p)*np.exp(-t*q) for r,a,q,p in ((1,.6,2.2,0),(2.4,.25,3.6,.4),(3.0,.22,4.6,1),(5.4,.1,9,0)))*np.minimum(1,t*3000)
CAN={0:[0,6,10],1:[0,6,10,11]}; STA={0:[4,12],1:[4,12,15]}; CLIP={0:[0,2,3,4,6,7,8,10,11,12,14,15],1:[0,2,3,4,6,7,8,10,11,12,13,14,15]}
MUG={0:[(0,81),(3,79),(6,77),(8,74),(10,77),(11,79),(14,74)],1:[(0,81),(3,84),(6,81),(8,79),(10,77),(12,74)]}; GLU={0:[(0,50),(6,50),(10,48)],1:[(0,50),(6,53),(10,48)]}
EV=[]  # (frame, who, step, bar)
for b in range(4): add(b*16/FPS,pencil(.62 if b else .8)); EV.append((b*16,'count',b,-1))
for bar in range(6):
    p=bar%2; t0=(64+bar*BAR)/FPS; f0=64+bar*BAR
    for s in CAN[p]: add(t0+s*STEP,can(.92 if s==0 else .7),1,-.12); EV.append((f0+s*4,'can',s,bar))
    for s in STA[p]: add(t0+s*STEP,staple(.78 if s in (4,12) else .4),1,.14); EV.append((f0+s*4,'stapler',s,bar))
    if bar>=2:
        for s in CLIP[p]: add(t0+s*STEP+(.012 if s%2 else 0),tick(.5 if s%4==2 else .3),1,.45); EV.append((f0+s*4,'clip',s,bar))
        for s,k in GLU[p]: add(t0+s*STEP,glug(k,.34),1,0)
    if bar>=4 or bar==3:
        if bar==3: 
            for s,k in ((12,74),(14,77)): add(t0+s*STEP,mug(k,.42),1,-.4); EV.append((f0+s*4,'mug',s,bar))
        else:
            for s,k in MUG[p]: add(t0+s*STEP,mug(k,.5),1,-.4); EV.append((f0+s*4,'mug',s,bar))
E=64+6*BAR; e=E/FPS
add(e,can(1.05)); add(e,staple(.8)); add(e,mug(74,.5)); add(e,mug(81,.4)); add(e,glug(38,.5)); add(e+.8,bell(86,.42)); EV+=[(E,k,0,6) for k in ('can','stapler','clip','mug')]+[(E+24,'bell',0,6)]
n=int(TOTAL/FPS*SR); o=o[:n]; d=int(.021*SR); r=np.zeros_like(o); 
for k,g in ((1,.10),(2,.07),(3,.045),(5,.025)): r[d*k:]+=g*o[:-d*k][:,::-1]
o=np.tanh((o+r)*1.15); o[-int(.35*SR):]*=np.linspace(1,0,int(.35*SR))[:,None]; o*=.88/np.abs(o).max()
w=wave.open('/tmp/band/snd.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((o*32767).astype('<i2').tobytes()); w.close()
json.dump(dict(total=TOTAL,end=E,ev=EV,pat=dict(can=CAN,stapler=STA,clip=CLIP,mug={k:[s for s,_ in v] for k,v in MUG.items()})),open('/tmp/band/ev.json','w')); print(TOTAL/FPS, 'rms', 20*np.log10(np.sqrt((o**2).mean())))
