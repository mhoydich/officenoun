"""what it sounds like. every picture makes a note when it lands, and the tune's the owl's."""
import sys,os,json,math,wave
sys.path.insert(0,'/home/claude/art'); sys.path.insert(0,'/home/claude/art/tidy'); os.chdir('/home/claude/art')
import numpy as np
from scipy.signal import fftconvolve,butter,sosfilt
from sound import tone,add,SR
import tidy as T
D=T.END; n=int(D*SR); dry=np.zeros((2,n)); fx=np.zeros((2,n)); rng=np.random.default_rng(7); B=.5
PENTA=[0,2,4,7,9]; note=lambda d: 60+12*(d//5)+PENTA[d%5]          # c major, five notes to the octave
def noise(d,lo,hi): k=int(d*SR); return sosfilt(butter(2,[lo,hi],'band',fs=SR,output='sos'),rng.normal(0,1,k))
def tick(at,m,g,pan=0.,kind='box',d=.9):
    w=tone(m,d,kind); add(dry,at,w,g,pan)
def clack(at,g=.1,pan=0.,q=1900):
    k=int(.035*SR); t=np.arange(k)/SR; add(fx,at,(rng.normal(0,1,k)*np.exp(-330*t)+.8*np.sin(2*np.pi*q*t)*np.exp(-210*t)),g,pan)
def thud(at,g=.5,f0=120):
    k=int(.5*SR); t=np.arange(k)/SR; add(fx,at,np.sin(2*np.pi*(f0*np.exp(-9*t)+42)*t)*np.exp(-9*t)+.35*noise(.5,60,500)*np.exp(-26*t),g)
def whoosh(at,d,g=.05,up=True):
    k=int(d*SR); t=np.arange(k)/k; a=noise(d,300,1100); b=noise(d,1100,5200); m=t if up else 1-t; add(fx,at,(a*(1-m)+b*m)*np.sin(np.pi*t)**1.6,g)
# one, two, three, and then too many
j=0
for t,k in zip(T.STEP,T.KS):
    new=range(j,k); j=k
    for q,i in enumerate(new):
        at=t+(.1 if k>1 else .02)+(q/max(1,len(new)))*(.2 if len(new)<30 else .42); p=float(np.clip(T.GROW[T.KS.index(k)][i,0]/T.W*2-1,-1,1))*.6
        if i<3: tick(at,[72,76,79][i],.30,p,'marimba',1.6); tick(at,[60,64,67][i],.12,p,'felt',1.8); clack(at-.02,.05,p)
        elif k<34: tick(at,note(8+(i*3)%11),.13,p,'marimba',.9); clack(at,.03,p,1500+rng.uniform(0,900))
        else: tick(at,note(4+int(rng.integers(0,16)))+(int(rng.integers(0,2)) if k>=55 else 0),.05,p,'pluck' if i%2 else 'marimba',.6); clack(at,.045,p,900+rng.uniform(0,1700))
for a in(5.02,5.27,5.52,5.8,6.02): thud(a,.16+.05*(a>5.7),100)
for a,m in((6.6,50),(6.6,56),(6.6,62)): tick(a,m,.045,0,'reed',1.4)
clack(7.3,.16,-.6,700); tick(7.32,52,.12,-.6,'marimba'); clack(7.96,.12,.6,820); tick(7.98,50,.09,.6,'marimba')
clack(8.56,.30,0,2300)                                             # the lamp
# every flight: a rush of air, and then a note for each picture as it lands
def flight(k,pitch,g,kind='box',d=.7):
    t0,to,dur,wait,_=T.SCENES[k]; a=to(t0+1.5) if callable(to) else to
    whoosh(t0-.05,dur+float(np.max(wait)),.030,True)
    for i in range(T.LAST): tick(t0+float(wait[i])+dur*.62,pitch(i),g*rng.uniform(.7,1.1),float(np.clip(a[i,0]/T.W*2-1,-1,1))*.7,kind,d)
G=len(T.KS); flight(G,lambda i:note(int(5+T.rank[i]*20)),.050)
flight(G+1,lambda i:note(int(22-(T.SHELF[i,1]-T.AY)/T.AH*15)),.036)
flight(G+2,lambda i:note(int(10+rng.integers(0,12))),.034,'marimba')
flight(G+3,lambda i:note(int(9+T.RING[i]*2.4)),.036)
flight(G+4,lambda i:note(int(5+T.rank[i]*20)),.050)
# the tune: two seconds to a bar, and it starts when the first ones are home
CH={'C':(36,[60,64,67,71]),'Am':(33,[57,60,64,67]),'F':(41,[57,60,65,69]),'G':(43,[59,62,65,69]),'Dm':(38,[57,60,65,69]),'Gu':(43,[59,65,68,74])}
BARS=['C','Am','F','G','C','Am','Dm','G','Gu','C']
TUNE=[[(0,76),(.5,79),(1,81),(2,79),(3,76),(3.5,74)],[(0,72),(1,76),(1.5,74),(2,72),(3,69)],[(0,81),(.5,84),(1,81),(2,79),(2.5,77),(3,81)],[(0,79),(1,74),(2,77),(2.5,76),(3,74)],[(0,76),(.5,79),(1,84),(2,83),(3,79),(3.5,76)],[(0,81),(1,79),(1.5,76),(2,72),(3,76)],
 [(0,74),(.5,77),(1,81),(1.5,86),(2,84),(2.5,81),(3,77),(3.5,74)],[(q/4,[67,71,74,77,79,83,86,89][q%8]) for q in range(16)],[(q/4,[79,83,86,89,91,95,91,89][q%8]-(0 if q<8 else 0)) for q in range(12)]+[(3,86),(3.5,83)],[(0,84),(1,79),(2,76),(3,72)]]
def beat(at,ch,loud=1.,last=False):
    root,ns=CH[ch]; k=int(.16*SR); t=np.arange(k)/SR
    for b,m in((0,root),(1.5,root+7),(2,root+12),(3.5,root+7)): add(dry,at+b*B,tone(m,.55,'bass'),.24*loud); add(dry,at+b*B,tone(m+12,.4,'pluck'),.05*loud)
    for b in(1,3):
        for q,m in enumerate(ns): add(dry,at+b*B+.006*q,tone(m,.42,'vibes'),.040*loud,-.4+.27*q)
    for b in(0,2): add(fx,at+b*B,np.sin(2*np.pi*(70*np.exp(-26*t)+46)*t)*np.exp(-17*t),.22*loud)
    for b in(1,3): add(fx,at+b*B,noise(.16,1500,7000)*np.exp(-30*t),.028*loud,.15)
    for q in range(8): h=int(.05*SR); add(fx,at+q*B/2+(.02 if q%2 else 0),noise(.05,6500,15000)*np.exp(-90*np.arange(h)/SR),(.014 if q%2 else .008)*loud,-.25)
for b,(ch,tu) in enumerate(zip(BARS,TUNE)):
    at=9.5+2*b; beat(at,ch)
    for q,m in tu: add(dry,at+q*B+rng.uniform(0,.01),tone(m,1.1 if b in(7,8) else 1.7,'marimba' if b%2==0 else 'pluck'),(.085 if b in(7,8) else .15)*rng.uniform(.88,1.),.1*math.sin(q*2))
# the wheel ticks, and so does the owl
last=0
for f in range(int(T.T_WHEEL*T.FPS*4),int(T.T_BACK*T.FPS*4)):
    t=f/T.FPS/4; w=int(T.turn(t)/(math.pi/6))
    if w!=last and t>T.T_WHEEL+1: clack(t,.075,.1*math.sin(w),1500+260*T.speed(t)); last=w
    last=w
# down it comes
k=int(.62*SR); t=np.arange(k)/SR; fr=1500*np.exp(-1.7*t/.62)+120; add(dry,T.THUD-.64,np.sin(2*np.pi*np.cumsum(fr)/SR+.5*np.sin(2*np.pi*7*t))*np.minimum(1,t/.05)*np.minimum(1,(.62-t)/.03),.085)
thud(T.THUD,.75,150); thud(T.THUD+.34,.22,130); thud(T.THUD+.52,.10,130); clack(T.THUD,.35,0,520)
for i in rng.permutation(T.LAST)[:60]: tick(T.THUD+.25+rng.uniform(0,.55),note(int(rng.integers(4,20))),.030,rng.uniform(-.8,.8),'marimba',.5); clack(T.THUD+.3+rng.uniform(0,.5),.02,rng.uniform(-.8,.8),900+rng.uniform(0,1500))
for a,m in((31.35,55),(31.72,51)): tick(a,m,.20,-.2,'reed',.42); tick(a,m-12,.12,-.2,'bass',.5)
# and home
whoosh(T.T_END-.05,.7,.03,False); clack(T.T_END+.62,.16,0,2100); tick(T.T_END+.62,96,.12,0,'box',1.4)
beat(T.T_END,'F',.9)
for q,m in((0,81),(.5,84),(1,86),(2,88),(3,86)): add(dry,T.T_END+q*B,tone(m,1.5,'marimba'),.13)
Z=T.T_END+2
if T.CLOTH:
    beat(Z,'G',.9); Z+=2
    for q,m in((0,83),(.5,86),(1,79),(2,86),(2.5,88),(3,83)): add(dry,T.T_END+2+q*B,tone(m,1.5,'marimba'),.13)
for q,m in enumerate((36,48,55,60,64,67,71,74)): add(dry,Z+.03*q,tone(m,3.2,'felt' if m>50 else 'bass'),.13 if m>50 else .2,-.5+.13*q)
for q,m in((0,84),(.5,79),(1,84),(1.5,88),(2,91)): add(dry,Z+q*B*.5,tone(m,2.2,'box'),.09,.2)
ir_n=int(1.5*SR); t=np.arange(ir_n)/SR; wet=np.zeros_like(dry)
for c in(0,1):
    ir=np.random.default_rng(3+c).normal(0,1,ir_n)*np.exp(-4.6*t)*np.minimum(1,t/.012); ir=np.convolve(ir,np.ones(7)/7,'same'); ir/=np.sqrt((ir**2).sum()); wet[c]=fftconvolve(dry[c]+.45*fx[c],ir)[:n]
o=dry*.9+fx+wet*.20; e=int(.9*SR); o[:,-e:]*=np.linspace(1,0,e)**1.4; o=np.tanh(o*1.25)/1.25; pk=np.abs(o).max(); o*=.84/pk; r=lambda a,b: 20*np.log10(np.sqrt((o[:,int(a*SR):int(b*SR)]**2).mean())+1e-9)
print('peak was',round(pk,2),'loudness by part:',[(a,round(r(a,b),1)) for a,b in((0,2),(2,4),(4,6),(6,8.5),(9,11),(11,13.5),(14,17),(18,21),(22,27),(28,29.8),(30.4,31),(31,32.4),(32.5,34.5),(34.5,36.4))])
w=wave.open('/home/claude/art/tidy/'+('cloth' if T.CLOTH else 'tidy')+'.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(o.T,-1,1)*32767).astype('<i2').tobytes()); w.close()
