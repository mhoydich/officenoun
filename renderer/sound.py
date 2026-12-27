import numpy as np, json, sys, wave
from scipy.signal import fftconvolve
from order import REELS
SR=48000; BEAT=22/24
L=json.load(open('list.json')); K={(o['c'],o['t']):o['kind'] for o in json.load(open('art-lines.json'))['lines']}
f=lambda m:440*2**((m-69)/12)
def tone(m,d,kind):
    n=int(SR*d); t=np.arange(n)/SR; w=np.zeros(n); q=f(m)
    P={'felt':[(1,1,1.0),(2,.42,1.5),(3,.16,2.4),(4,.07,3.6),(5,.03,5)],'marimba':[(1,1,2.6),(3.93,.22,7),(9.2,.05,14)],'vibes':[(1,1,.75),(4,.16,1.9),(10,.03,4)],'pluck':[(1,1,2.8),(2,.6,3.6),(3,.38,4.6),(4,.22,6),(5,.13,8),(6,.08,10)],'box':[(1,1,1.7),(2.76,.25,3.4),(5.4,.12,6)],'reed':[(1,1,.35),(3,.22,.4),(5,.09,.5),(7,.03,.7)],'bass':[(1,1,1.1),(2,.35,1.8),(3,.1,3)]}[kind]
    for h,a,dec in P:
        if q*h<15000: w+=a*np.sin(2*np.pi*q*h*t+h)*np.exp(-dec*t*(1+(m-50)/60 if m>50 else 1))
    att={'felt':.012,'marimba':.004,'vibes':.006,'pluck':.003,'box':.002,'reed':.09,'bass':.02}[kind]; w*=np.minimum(1,t/att); rel=int(.08*SR); w[-rel:]*=np.linspace(1,0,rel); return w
# chords (four to a picture, six beats each) and a tune in beats and notes. one for each kind of thing
TUNE={
'cat':('felt',[[45,57,60,64,67],[50,54,57,60,64],[41,53,57,60,64],[40,52,56,59,62]],[(0,76),(1.5,79),(2,76),(3,74),(4,72),(6,74),(7.5,76),(8,74),(9,71),(10,69),(12,72),(13.5,76),(14,77),(15,76),(16,72),(18,71),(19.5,74),(20,71),(21,68)]),
'frog':('marimba',[[41,53,57,60,62],[46,50,53,57,62],[43,55,58,62,65],[36,52,55,58,64]],[(0,65),(.5,69),(1.5,65),(3,72),(3.5,69),(6,70),(6.5,74),(7.5,70),(9,69),(9.5,65),(12,67),(12.5,70),(13.5,67),(15,74),(15.5,70),(18,72),(18.5,70),(19.5,67),(21,64),(21.5,65)]),
'skeleton':('pluck',[[38,50,53,57,60],[43,50,55,58,62],[46,53,58,62,65],[45,52,57,61,64]],[(0,74),(.5,77),(1,74),(2,69),(3,72),(3.5,74),(6,70),(6.5,74),(7,70),(8,67),(9,70),(12,74),(12.5,77),(13,81),(14,77),(15,74),(18,73),(18.5,76),(19,73),(20,69),(21.5,74)]),
'dozen':('vibes',[[43,55,59,62,66],[48,55,60,64,67],[45,57,60,64,67],[38,54,57,60,64]],[(0,74),(2,71),(3,74),(4,78),(6,76),(8,72),(9,76),(10,79),(12,76),(14,72),(15,69),(16,72),(18,74),(20,78),(21,76),(22,74)]),
'animal':('felt',[[48,55,60,64,67],[45,55,60,64,67],[41,57,60,64,69],[43,55,59,62,65]],[(0,72),(1,76),(2,79),(3,76),(4.5,74),(5,72),(6,72),(7,76),(8,81),(9,79),(10.5,76),(12,77),(13,76),(14,72),(15,69),(16.5,72),(18,74),(19,71),(20,74),(21,79)]),
'place':('vibes',[[37,56,60,63,68],[42,58,61,65,68],[46,56,61,65,68],[44,56,59,63,66]],[(0,80),(3,77),(5,75),(6,77),(9,73),(12,72),(14,73),(15,77),(18,75),(21,71),(22,68)]),
'thing':('pluck',[[40,55,59,64,66],[45,57,60,64,67],[42,57,60,64,66],[47,54,57,63,66]],[(0,71),(1,74),(1.5,76),(3,78),(4.5,76),(6,72),(7,76),(7.5,79),(9,76),(12,69),(13,72),(13.5,76),(15,78),(16.5,76),(18,75),(19,78),(19.5,81),(21,76)]),
'present':('box',[[43,55,59,62,67],[40,55,59,64,67],[48,55,60,64,67],[50,54,57,62,66]],[(0,79),(1,83),(2,86),(3,83),(4,79),(6,79),(7,83),(8,88),(9,86),(10,83),(12,84),(13,88),(14,91),(15,88),(16,84),(18,86),(19,81),(20,78),(21,81),(22,86)])}
def add(b,at,w,g,pan=0.):
    i=int(at*SR); n=min(len(w),b.shape[1]-i)
    if n>0: b[0,i:i+n]+=w[:n]*g*np.cos((pan+1)*np.pi/4)*1.41; b[1,i:i+n]+=w[:n]*g*np.sin((pan+1)*np.pi/4)*1.41
def track(r,secs=360):
    rng=np.random.default_rng(100+r); dry=np.zeros((2,secs*SR)); fx=np.zeros((2,secs*SR))
    def step(at,g):
        n=int(.09*SR); t=np.arange(n)/SR; w=np.sin(2*np.pi*(95-300*t)*t)*np.exp(-45*t)+.25*np.cumsum(rng.normal(0,1,n))/60*np.exp(-60*t); add(fx,at,w,g,-.35)
    def click(at,g=.10):
        n=int(.03*SR); t=np.arange(n)/SR; add(fx,at,(rng.normal(0,1,n)*np.exp(-420*t)+.7*np.sin(2*np.pi*2300*t)*np.exp(-260*t)),g,-.1)
    for j,m in enumerate((55,62,67,71)): add(dry,1.0+j*.46,tone(m,5,'felt'),.10,-.3+.2*j)
    for s,i in enumerate(REELS[r]):
        k=K[tuple(L[i]['k'].split('|'))]; ins,ch,mel=TUNE[k]; t0=8+22*s; on=t0+1.5
        for j in range(3): step(t0+.12+.36*j,.16)
        click(on); click(t0+21.35,.07); m0=t0+1.9; tr=[0,0,2,0,-2,0,0,2][(r+s)%8] if k!='place' else 0
        for c,notes in enumerate(ch):
            at=m0+c*6*BEAT*.86; add(dry,at,tone(notes[0]+tr,5.2,'bass'),.17,0)
            for j,n in enumerate(notes[1:]): add(dry,at+.03*j+rng.uniform(0,.012),tone(n+tr,5.4,'felt'),.050,-.4+.25*j)
            for j,n in enumerate(notes[2:5]): add(dry,at+(3+j*.5)*BEAT*.86,tone(n+tr,3.4,'felt'),.030,.3-.2*j)
        drop=set(rng.choice(len(mel),max(1,len(mel)//6),replace=False)) if s%2 else set()
        for j,(b,n) in enumerate(mel):
            if j in drop: continue
            add(dry,m0+b*BEAT*.86+rng.uniform(0,.018),tone(n+tr,3.6,ins),(.115 if ins in('felt','vibes') else .10)*rng.uniform(.82,1.),.12*np.sin(j))
    n=int(2.6*SR); t=np.arange(n)/SR; wet=np.zeros_like(dry)
    for c in(0,1):
        ir=rng.normal(0,1,n)*np.exp(-2.5*t)*np.minimum(1,t/.018); ir=np.convolve(ir,np.ones(9)/9,'same'); ir/=np.sqrt((ir**2).sum()); wet[c]=fftconvolve(dry[c]+.5*fx[c],ir)[:dry.shape[1]]
    tone_=np.cumsum(rng.normal(0,1,(2,secs*SR)),1); tone_-=np.array([np.convolve(x,np.ones(4801)/4801,'same') for x in tone_]); tone_/=tone_.std()
    out=dry*.86+fx+wet*.24+tone_*.0022; out[:,-int(1.4*SR):]*=np.linspace(1,0,int(1.4*SR))**1.5; out=np.tanh(out*1.15)/1.15; return out
if __name__=='__main__':
    for r in map(int,sys.argv[1:]):
        o=track(r); pk=np.abs(o).max(); o=o*(.70/pk); w=wave.open(f'snd{r+1}.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(o.T,-1,1)*32767).astype('<i2').tobytes()); w.close(); print(r+1,'peak was',round(pk,3),flush=True)
