"""the machine, and a bell for each card. together the bells are a tune."""
import numpy as np, wave
SR=48000; FPS,FEED,HOLD,LEAD,TAIL,N=30,28,17,14,62,8; T=(LEAD+N*(FEED+HOLD)+TAIL)/FPS+.05; o=np.zeros(int(T*SR)+SR); rng=np.random.default_rng(63)
def add(t,x):
    i=int(t*SR); o[i:i+len(x)]+=x[:len(o)-i]
def bp(x,f,q):
    w=2*np.pi*f/SR; a=np.sin(w)/(2*q); b0,b2=a,-a; a0,a1,a2=1+a,-2*np.cos(w),1-a; y=np.zeros_like(x); x1=x2=y1=y2=0.
    for i,v in enumerate(x): r=(b0*v+b2*x2-a1*y1-a2*y2)/a0; x2,x1=x1,v; y2,y1=y1,r; y[i]=r
    return y
n=int(.07*SR); env=(1-np.arange(n)/n)**2; tick=[bp((rng.random(n)*2-1)*env,f,1.1)*.5 for f in (980,1500,1220)]
tt=np.arange(int(.08*SR))/SR; thud=[np.sign(np.sin(2*np.pi*f*tt))*np.exp(-tt*46)*.055 for f in (78,92)]
def bell(f,v=1,d=1.5):
    t=np.arange(int(d*SR))/SR; return v*sum(a*np.sin(2*np.pi*f*r*t)*np.exp(-t*k) for r,a,k in ((1,.2,2.6),(2.0,.07,4.2),(3.01,.04,6.5),(5.4,.02,11)))
def bass(f,d=.5):
    t=np.arange(int(d*SR))/SR; return .17*np.sin(2*np.pi*f*t)*np.exp(-t*4.5)*np.minimum(1,t*200)
m=lambda k:440*2**((k-69)/12); TUNE=[72,76,79,81,79,83,86,84]; B=[48,48,53,53,55,55,43,48]
for c in range(N):
    t0=(LEAD+c*(FEED+HOLD))/FPS
    for s in range(12): add(t0+s*FEED/12/FPS,tick[(s+c)%3]); add(t0+s*FEED/12/FPS,thud[s%2])
    t1=t0+FEED/FPS; add(t1,bell(m(TUNE[c]),1.1)); add(t1,bass(m(B[c])*1)); add(t1+.18,bell(m(TUNE[c]+12),.3))
e=(LEAD+N*(FEED+HOLD))/FPS
for i,k in enumerate((72,76,79,84,88)): add(e+.02+i*.09,bell(m(k),.62,2.2))
add(e,bass(m(48),1.2)); o=o[:int(T*SR)]; f=int(.5*SR); o[-f:]*=np.linspace(1,0,f); o=np.tanh(o*1.5); o=o/np.abs(o).max()*.86
s=np.stack([o,np.roll(o,int(.006*SR))*.94],1); w=wave.open('/tmp/prfilm/snd.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((s*32767).astype('<i2').tobytes()); w.close(); print(T)
