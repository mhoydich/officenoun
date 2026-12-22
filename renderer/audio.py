from base import *
import wave,subprocess
SR=48000;n=T*SR;L=np.zeros(n,np.float64);R=np.zeros(n,np.float64);rng=np.random.default_rng(7);SEC={}
cur=[L,R]
def put(t,x,g=1,pan=0):
    i=int(round(t*SR))%n;a=x*g*math.cos((pan+1)*math.pi/4);b=x*g*math.sin((pan+1)*math.pi/4);m=min(len(x),n-i)
    cur[0][i:i+m]+=a[:m];cur[1][i:i+m]+=b[:m]
    if m<len(x): cur[0][:len(x)-m]+=a[m:];cur[1][:len(x)-m]+=b[m:]
hz=lambda m:440*2**((m-69)/12)
_c={}
def tone(f,a,d,kind='sin',k=7):
    key=(round(f,3),a,d,kind,k)
    if key in _c:return _c[key]
    t=np.arange(int(SR*(a+d)))/SR;w=np.sin(2*np.pi*f*t)
    if kind=='tri':w=2/np.pi*np.arcsin(w)
    w=w*np.minimum(t/a,1)*np.exp(-np.maximum(t-a,0)/d*k);w[-200:]*=np.linspace(1,0,200);_c[key]=w;return w
def mallet(t,m,g=.17,pan=0,d=.6): put(t,tone(hz(m),.003,d),g,pan);put(t,tone(hz(m)*4,.002,.12),g*.3,pan)
def bell(t,m,g=.075,pan=0,d=1.5): put(t,tone(hz(m),.003,d),g,pan);put(t,tone(hz(m)*2.76,.002,d*.4),g*.27,pan)
def bass(t,m,g=.34,d=.42): put(t,tone(hz(m),.006,d,'tri'),g);put(t,tone(hz(m),.004,d*.7),g*.55)
def noise(d,p=3): k=int(SR*d);return rng.uniform(-1,1,k)*(1-np.arange(k)/k)**p
def hat(t,g=.09,pan=.25,d=.028): x=np.diff(noise(d),prepend=0);put(t,x,g,pan)
def kick(t,g=.36): x=np.arange(int(SR*.24))/SR;f=44+76*np.exp(-x/.03);put(t,np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-x/.055),g)
def brush(t,g=.05,d=.16): x=noise(d,2);x=x-np.convolve(x,np.ones(9)/9,'same');put(t,x,g,-.2)
def pad(t,ms,d,g=.03):
    k=int(SR*d);x=np.arange(k)/SR;e=np.clip(x/1.1,0,1)*np.clip((d-x)/1.3,0,1)
    for i,m in enumerate(ms):
        f=hz(m);y=(np.sin(2*np.pi*f*x+rng.uniform(0,6))+np.sin(2*np.pi*f*1.004*x+rng.uniform(0,6))+.35*np.sin(4*np.pi*f*x))*e;put(t,y,g,(-.6,.6,-.3,.3,0,.45)[i%6])
def ding(t,det=1): put(t,tone(hz(81)*det,.002,1.9),.13,-.1);put(t,tone(hz(81)*2.01*det,.002,1.0),.05,.1);put(t+.32,tone(hz(77)*det,.002,2.2),.12,.1);put(t+.32,tone(hz(77)*2.01*det,.002,1.1),.045,-.1)
def rumble(t,d=.6,g=.12): k=int(SR*d);x=np.cumsum(rng.uniform(-1,1,k));x-=np.linspace(x[0],x[-1],k);x-=np.convolve(x,np.ones(900)/900,'same');x/=np.abs(x).max()+1e-9;put(t,x*np.sin(np.linspace(0,np.pi,k)),g)
def section(name):
    global cur;SEC[name]=[np.zeros(n),np.zeros(n)];cur=SEC[name]
# 1. the long nap
section('nap')
for i in range(40):
    t=i*.6
    if t<19:x=tone(2100 if i%2 else 1750,.0006,.03,k=9);put(t,x,.05,.12 if i%2 else -.12)
for i in range(4):
    k=int(SR*2.2);x=rng.uniform(-1,1,k);x=np.convolve(x,np.ones(26)/26,'same');x=x*np.sin(np.linspace(0,np.pi,k))**2;put(1.6+i*4.8,x,.17);y=np.arange(int(SR*1.3))/SR;put(4.0+i*4.8,np.sin(2*np.pi*(150-30*y)*y)*np.sin(np.linspace(0,np.pi,len(y)))**2,.025)
for t,m in((2.4,77),(4.8,72),(7.2,76),(9.6,69),(12.0,74),(14.4,72),(16.8,67)): bell(t,m,.06,(-.4,.4)[int(t)%2],2.4)
pad(0,[41,48],19,.022)
put(19.2,noise(.02),.5);put(19.23,tone(180,.001,.09),.3);kick(19.2,.5)
for i in range(32):
    a=19.35+i*.15*(1 if i<8 else .985);ch=CH[(0,3)[i>=16]];mallet(19.2+.15*(i+1),ch[i%5]+12*(i//10),.07+.004*i,-.6+1.2*(i%7)/6,.5)
pad(19.2,[53,60,64,67],4.9,.035)
# 2. the lights
section('lights');B=24
for s in range(15*32):
    t=B+when(s)
    for v,k,m in song(s):
        if v=='hat':hat(t)
        elif v=='bass':bass(t,m)
        elif v=='mallet':mallet(t,m,.17,(((k-160)%26)/13-1)*.6)
        else:bell(t,m,.075,((k%16)/8-1)*.7)
    if s%8==0:kick(t)
    if s%8==4:brush(t)
for f in range(15): pad(B+f*4.8-.2,[CH[f%4][0]]+[x+12 for x in CH[f%4][1:4]],5.2,.012)
# 3. the hallway
section('hall');B=96;LINE=[[41,45,48,49],[50,48,45,42],[43,46,50,47],[48,46,43,40]];VO=[[57,62,67],[54,60,64],[58,62,65],[58,64,69]];SC=[[65,67,69,72,74,77],[66,69,72,74,76,78],[67,70,72,74,77,79],[67,70,72,76,79,82]];RH=[(0,.4,.6),(0,.6,1.0,1.2),(0,.4,.6,1.2),(.4,.6,1.0,1.2),(0,1.0,1.2)]
for b in range(20):
    t=B+b*2.4;c=b%4
    for q in range(4):
        bass(t+q*.6,LINE[c][q],.36,.5);put(t+q*.6,tone(95,.002,.07),.16,-.1 if q%2 else .1)
        hat(t+q*.6,.05,.3,.05)
        if q%2:hat(t+q*.6+.4,.06,.3,.03);brush(t+q*.6,.045)
    for x in((.4,1.6) if b%2 else (1.0,)):
        for m in VO[c]:put(t+x,tone(hz(m),.004,.5),.045,-.35)
    w=STAFF[b%len(STAFF)]['n'];r=random.Random(w*7919);i=r.randrange(1,5)
    for x in RH[w%5]: mallet(t+x,SC[c][i],.18,.15,.7);i=max(0,min(5,i+r.choice((-2,-1,1,1,2))))
# 4. the 13th floor
section('thirteen');B=144;d=84;x=np.arange(int(SR*d))/SR;e=np.clip(x/3,0,1)*np.clip((d-x)/1.5,0,1)
for f,g,pn in((36.71,.16,0),(55.0,.11,-.5),(55.28,.11,.5),(73.4,.06,.2),(110.3,.016,-.3)): put(B,np.sin(2*np.pi*f*x)*(1+.25*np.sin(2*np.pi*x*.07+f))*e,g,pn)
for i in range(68):
    t=B+2.4+i*1.2
    if t<B+82:put(t,tone(1500 if i%2 else 1240,.0006,.035,k=9),.035,.2 if i%2 else -.2)
for i in range(33):
    t=B+3+i*2.4;kick(t,.2);kick(t+.32,.13)
for k_,m in enumerate([62,65,68,61,63,58,67,64,61,62,70,57,50]):
    t=B+6+k_*6
    for q,(mu,g) in enumerate(((1,.13),(1.414,.06),(2.76,.035),(.5,.09))):put(t,tone(hz(m)*mu,.004,4.2/(1+q*.5),k=5),g,(-.3,.3,.5,0)[q])
    k=int(SR*1.6);y=np.arange(k)/k;put(t+1.6,np.sin(2*np.pi*hz(m+18)*np.arange(k)/SR)*y**3*(1-y)**.3,.05,.5 if k_%2 else -.5)
    if k_ in(1,4,8,12):
        for z in(.9,1.0,1.18):put(t+z,np.sign(np.sin(2*np.pi*60*np.arange(int(SR*.06))/SR))*.5,.05,.1)
# 5. the credits
section('credits');B=228;PR=[([41],[57,60,64,67]),([45],[55,60,64,67]),([46],[57,62,65,69]),([48],[58,62,65,67])]
for b in range(25):
    t=B+b*2.4;ro,vo=PR[b%4] if b<24 else PR[0];pad(t-.2,[ro[0]+12]+vo,2.9,.022);bass(t,ro[0],.3,1.1);bass(t+1.5,ro[0]+7 if b%4!=3 else ro[0]-5,.2,.6)
    for s in range(8):
        if b<24:m=vo[(0,2,1,3,2,3,1,2)[s]]+12+(12 if b%8>=4 and s in(3,5) else 0);mallet(t+s*.3+(.03 if s%2 else 0),m,.12+.03*(s%4==0),-.5+s/7,.7)
    if b>=4 and b<24:kick(t,.3);kick(t+1.2,.24);brush(t+.6,.045);brush(t+1.8,.05)
    if b>=8 and b<24:
        for s in range(8):hat(t+s*.3+(.03 if s%2 else 0),.035+.02*(s%2),.35)
for t,m in((0,72),(1.2,76),(2.4,79),(4.2,76),(4.8,77),(6.6,74),(7.2,72)):
    for r in(2,4): bell(B+9.6*r+t,m,.085,.2,1.8)
for m in(65,69,72,76,79):bell(B+57.6,m,.05,0,2.4)
# 6. after hours
section('late');B=288
for f in range(14):
    pad(B+f*4.8-.3,[CH[f%4][0]]+[y+12 for y in CH[f%4][1:5]],5.6,.02)
    for s in range(32):
        for v,k,m in song(f*32+s):
            t=B+f*4.8+s*.15
            if v=='mallet' and s%2==0:bell(t,m,.075,(((k-160)%26)/13-1)*.6,1.9)
            if v=='bell' and s%4==1:bell(t,m,.03,.5,2.4)
    bass(B+f*4.8,CH[f%4][0]-12,.2,1.6)
for t,m in((67.2,77),(67.95,72),(68.7,69),(69.6,65)):bell(B+t,m,.09,0,2.6)
pad(B+66.9,[41,53,57,60,64],4.6,.02)
# level each part, then the lift between floors
MIX=[np.zeros(n),np.zeros(n)];want=dict(nap=-25,lights=-18.5,hall=-18.5,thirteen=-22.5,credits=-18.5,late=-21)
span=dict(nap=(0,24),lights=(24,96),hall=(96,144),thirteen=(144,228),credits=(228,288),late=(288,360))
for k,(l,r) in SEC.items():
    a,b=(int(q*SR) for q in span[k]);rms=math.sqrt(((l[a:b]**2).mean()+(r[a:b]**2).mean())/2);g=10**(want[k]/20)/rms;print(k,'gain',round(g,2));MIX[0]+=l*g;MIX[1]+=r*g
cur=MIX
for b in(0,96,144,228,288,324): rumble(b-.6);ding(b+.15,.944 if b==144 else 1);rumble(b+1.5)
for k in range(6): bell(288+7.2+4.8*k+.9,(77,79,81,84,86,89)[k],.075,.1,2.2)
for D,g in((.031,.18),(.047,.15),(.073,.11),(.113,.08)): k=int(D*SR);MIX[0],MIX[1]=MIX[0]+np.roll(MIX[1],k)*g,MIX[1]+np.roll(MIX[0],k)*g*.9
y=np.stack(MIX,1);y=np.tanh(y*1.25)/1.25;pk=np.abs(y).max();y=y/pk*.84;print('peak before',round(pk,2))
w=wave.open('loop.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((np.tile(y,(3,1))*32767).astype('<i2').tobytes());w.close()
subprocess.run('ffmpeg -y -loglevel error -i loop.wav -c:a aac -profile:a aac_low -b:a 128k -f adts three.aac',shell=True,check=True)
d=open('three.aac','rb').read();fr=[];i=0
while i<len(d): z=((d[i+3]&3)<<11)|(d[i+4]<<3)|(d[i+5]>>5);fr.append(d[i:i+z]);i+=z
K=T*SR//1024;assert T*SR%1024==0;open('loop.aac','wb').write(b''.join(fr[K+1:2*K+1]));print('frames',len(fr),'kept',K)
