import json,numpy as np,wave
d=json.load(open('tones.json')); sr=44100; T=d['total']; out=np.zeros(int(sr*T)+sr)
def curve(ev,t,dflt=0):
    if not ev: return np.full_like(t,dflt)
    ev=sorted(ev,key=lambda e:e[2]); y=np.full_like(t,ev[0][1])
    for a,b in zip(ev,ev[1:]+[None]):
        m=t>=a[2]
        if b is None: y[m]=a[1]
        elif b[0]=='e': k=np.clip((t-a[2])/max(1e-6,b[2]-a[2]),0,1); y[m]=(a[1]*(b[1]/a[1])**k)[m]
        elif b[0]=='l': k=np.clip((t-a[2])/max(1e-6,b[2]-a[2]),0,1); y[m]=(a[1]+(b[1]-a[1])*k)[m]
        else: y[m]=a[1]
    return y
def add(t0,sig,g=1): i=int(t0*sr); j=min(len(out),i+len(sig)); out[i:j]+=g*sig[:j-i]
for x in d['tones']:
    s=x['t0']; 
    if s-d['t0']>T: continue
    t=np.arange(int((x['t1']-s)*sr))/sr+s; f=curve(x['f'],t,220); g=curve(x['g'],t,0); ph=np.cumsum(f)/sr
    w={'square':np.sign(np.sin(2*np.pi*ph))*.6,'sawtooth':2*(ph%1)-1,'sine':np.sin(2*np.pi*ph)}.get(x['type'],2*np.abs(2*(ph%1)-1)-1)
    k=min(120,len(w)//4); w[:k]*=np.linspace(0,1,k); w[-k:]*=np.linspace(1,0,k); add(s-d['t0'],w*g, .8 if x['type']=='square' else 1.5)
def tick(f): t=np.arange(int(.03*sr))/sr; return np.sin(2*np.pi*f*t)*np.exp(-t*220)
for i in range(6): 
    if i*1.0<5.5: add(.45+i*1.0,tick(1900 if i%2 else 1500),.09)
rng=np.random.default_rng(4); n=rng.standard_normal(len(out)); k=np.ones(260)/260; room=np.convolve(np.convolve(n,k,'same'),k,'same'); room/=np.abs(room).max(); tt=np.arange(len(out))/sr
env=np.interp(tt,[0,.4,5.5,5.7,10.9,11.3,12.4,16.2,16.8,T],[.5,1,1.15,.12,.12,1.2,.8,.8,.12,.05]); out+=room*env*.05
def bell(f,a): t=np.arange(int(1.9*sr))/sr; return a*(np.sin(2*np.pi*f*t)+.35*np.sin(2*np.pi*2.01*f*t)*np.exp(-t*4))*np.exp(-t*2.3)
for k,(f,a) in enumerate([(392,.1),(493.9,.09),(587.3,.09)]): add(16.42+k*.13,bell(f,a))
out=out[:int(sr*T)]; out[-3000:]*=np.linspace(1,0,3000); out=np.tanh(out*5.2)*.7; print('peak',np.abs(out).max().round(2),'rms',np.sqrt((out**2).mean()).round(3))
w=wave.open('snd.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((out*32767).astype('<i2').tobytes()); w.close()
