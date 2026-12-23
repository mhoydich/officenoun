"""a music box winding upward as the lights come on, then the star. made up here, not a carol."""
import numpy as np, wave
SR=48000; FPS=30; LEAD,RISE,OPEN0,EACH,N,TOTAL=16,150,200,34,4,400; T=TOTAL/FPS+.05; o=np.zeros(int(T*SR)+3*SR); rng=np.random.default_rng(11)
def add(t,x,v=1.): i=int(t*SR); o[i:i+len(x)]+=v*x[:len(o)-i]
hz=lambda k:440*2**((k-69)/12)
def box(k,d=1.6):
    t=np.arange(int(d*SR))/SR; f=hz(k); return sum(a*np.sin(2*np.pi*f*r*t+p)*np.exp(-t*q) for r,a,q,p in ((1,.5,3.0,0),(2.0,.12,5.2,.4),(3.0,.17,8.5,.2),(4.17,.05,13,0)))*np.minimum(1,t*900)
def pad(ks,d,v=.05):
    t=np.arange(int(d*SR))/SR; e=np.minimum(1,t/.5)*np.minimum(1,(d-t)/.9); return v*e*sum(np.sin(2*np.pi*hz(k)*t+i)+.4*np.sin(2*np.pi*hz(k)*2*t+i*2) for i,k in enumerate(ks))
S=[0,2,4,7,9]; deg=lambda n:62+12*(n//5)+S[n%5]
walk=[0,2,4,3,5,4,6,5,7,9,8,7,9,8,10,9,11,10,12,14,13,12,14,13,15,14,16,15,17,16,18,17,19,18,20,19,21,20]
for i,n in enumerate(walk[:37]): add((LEAD+i*4)/FPS,box(deg(n)-(12 if n>15 else 0)),.24+.10*(i%4==0))
for i,(a,b) in enumerate(((50,57),(55,62),(47,54),(52,59),(55,62))): add((LEAD+i*32)/FPS,pad([a,b,b+7],1.7))
s=(LEAD+RISE)/FPS
for i,k in enumerate((74,78,81,86,90,93)): add(s+i*.035,box(k,2.6),.34)
add(s,pad([50,57,62,66],3.0,.06))
for j,k in enumerate((81,86,83,88)):
    t0=(OPEN0+j*EACH)/FPS; n=int(.13*SR); w=(rng.random(n)*2-1)*np.linspace(0,1,n)**2*np.linspace(1,0,n)**.5; add(t0,np.convolve(w,np.ones(9)/9,'same'),.16); add(t0+.13,box(k,1.4),.42); add(t0+.13,box(k-12,1.4),.22)
e=(OPEN0+N*EACH)/FPS
for i,k in enumerate((62,69,74,78,81,86)): add(e+i*.06,box(k,3.0),.34)
add(e,pad([50,57,62,66],2.6,.06)); o=o[:int(T*SR)]; f=int(.6*SR); o[-f:]*=np.linspace(1,0,f); o=np.tanh(o*1.25); o=o/np.abs(o).max()*.84
d=int(.011*SR); L=o+.12*np.roll(o,int(.19*SR)); R=np.roll(o,d)*.96+.12*np.roll(o,int(.27*SR)); s2=np.stack([L,R],1); s2/=np.abs(s2).max()/.86
w=wave.open('/tmp/treefilm/snd.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((s2*32767).astype('<i2').tobytes()); w.close(); print(T)
