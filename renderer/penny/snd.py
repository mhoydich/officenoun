"""the thought machine, heard. a hum, a thought going in, some thinking, a clunk, and a penny that takes its time stopping."""
import numpy as np, wave, json
SR=48000; FPS=30; rng=np.random.default_rng(5); T=lambda d: np.arange(int(d*SR))/SR
EV=dict(pop=14, drop=44, gulp=62, think=[74,82,90,98,106,114], ding=124, clunk=136, land=146, stop=232, clunk2=246, land2=254, stop2=280, end=304, total=376)
o=np.zeros((int((EV['total']/FPS+.5)*SR),2))
def add(f,x,v=1.,pan=0.):
    i=int(f/FPS*SR); n=min(len(x),len(o)-i)
    if n>0: o[i:i+n,0]+=v*(1-max(0,pan))*x[:n]; o[i:i+n,1]+=v*(1+min(0,pan))*x[:n]
def bp(x,lo,hi): f=np.fft.rfft(x); w=np.fft.rfftfreq(len(x),1/SR); f*=1/(1+(lo/np.maximum(w,1))**6)/(1+(w/hi)**6); return np.fft.irfft(f,len(x))
hz=lambda k:440*2**((k-69)/12)
t=T(EV['total']/FPS); hum=(np.sin(2*np.pi*60*t)*.5+np.sin(2*np.pi*120*t+.4)*.35+np.sin(2*np.pi*180*t)*.12)*.05+bp(rng.standard_normal(len(t)),90,420)*.02; hum*=np.clip((EV['end']/FPS-t)*12,0,1); add(0,hum,.9)
def pop(): t=T(.16); f=330*(1+1.5*np.clip(t/.05,0,1)); return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*24)*np.minimum(1,t*900)
def swoosh(d=.5): t=T(d); return bp(rng.standard_normal(len(t)),300,2400)*np.sin(np.pi*t/d)**2*.5
def gulp(): t=T(.34); f=250*np.exp(-t*5.2)+70; return (np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*8)+bp(rng.standard_normal(len(t)),200,900)*np.exp(-t*30)*.3)*np.minimum(1,t*300)
def relay(k): t=T(.08); return np.sin(2*np.pi*hz(k)*t)*np.exp(-t*55)*.5+bp(rng.standard_normal(len(t)),1200,6000)*np.exp(-t*300)*.6
def ding(): t=T(2.2); f=hz(93); return sum(a*np.sin(2*np.pi*f*r*t+p)*np.exp(-t*q) for r,a,q,p in ((1,.6,2.4,0),(2.41,.24,4,.4),(2.98,.2,5,1),(5.3,.08,9,0)))*np.minimum(1,t*3000)
def clunk(): t=T(.4); return (np.sin(2*np.pi*(88+60*np.exp(-t*40))*t)*np.exp(-t*13)*1.1+sum(a*np.sin(2*np.pi*f*t)*np.exp(-t*q) for f,a,q in ((233,.3,16),(411,.24,20),(688,.16,26)))+bp(rng.standard_normal(len(t)),400,3800)*np.exp(-t*60)*.7)*np.minimum(1,t*2500)
def tink(v=1.,k=1.): t=T(.5); return v*sum(a*np.sin(2*np.pi*f*k*t+p)*np.exp(-t*q) for f,a,q,p in ((3120,.5,12,0),(5170,.34,16,1),(7440,.22,22,2),(1890,.2,18,.5)))*np.minimum(1,t*6000)
add(EV['pop'],pop(),.55,-.4); add(EV['drop'],swoosh(.6),.5,-.1); add(EV['gulp'],gulp(),.95,.2)
for i,f in enumerate(EV['think']): add(f,relay([62,65,69,65,72,74][i]),.42,.25)
add(EV['ding'],ding(),.5,.25); add(EV['clunk'],clunk(),.95,.15); add(EV['land'],tink(1.),.5,.0)
# the penny: rolls out, falls over, and rings faster and faster until it stops, the way they do
f=EV['land']+44.; gap=5.4; n=0
r=T((44)/FPS); add(EV['land'],bp(rng.standard_normal(len(r)),1500,6500)*(.5+.5*np.sin(2*np.pi*9*r))*np.linspace(1,.6,len(r))*.06,1.,-.2)
while f<EV['stop']: add(f,tink(.62*(.965**n),1+.012*n*.3),.46,-.35); f+=gap; gap=max(.6,gap*.905); n+=1
add(EV['stop'],tink(.5,.9),.3,-.35)
add(EV['end'],ding(),.42,0.); add(EV['end'],tink(.8),.35,-.2); add(EV['end']+3,tink(.8,1.06),.35,.2); add(EV['clunk2'],clunk(),.75,.15); f=EV['land2']+0.; gap=5.; n=0
while f<EV['stop2']: add(f,tink(.7*(.93**n),1.09+.01*n),.46,-.05); f+=gap; gap=max(.6,gap*.84); n+=1
o=o[:int(EV['total']/FPS*SR)]; o=np.tanh(o*1.25); o[-int(.4*SR):]*=np.linspace(1,0,int(.4*SR))[:,None]; o[:int(.1*SR)]*=np.linspace(0,1,int(.1*SR))[:,None]; o*=.86/np.abs(o).max()
w=wave.open('/tmp/pf/snd.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((o*32767).astype('<i2').tobytes()); w.close(); json.dump(EV,open('/tmp/pf/ev.json','w')); print(len(o)/SR, 'rms', round(20*np.log10(np.sqrt((o**2).mean())),1), 'rings', n)
