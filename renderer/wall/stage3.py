"""the sound of everybody at once, the last card, and the film."""
import sys, os, json, math, subprocess, numpy as np, soundfile as sf, cv2, wave
sys.path[:0]=['/tmp/wall','/tmp/live/renderer/fifteen','/tmp/live/renderer']; from stage2 import view, frames, W, H, G, N
import sound as A
SR=48000; END=18.2; n=int(END*SR); S='/tmp/fifteen/say'; cells=json.load(open('/tmp/wall/cells.json'))
ts=np.arange(0,15.01,.1); vw=[view(t) for t in ts]; crowd=np.zeros((n,2)); wsum=np.zeros(len(ts)); rng=np.random.default_rng(4)
for k,c in enumerate(cells):
    r,q=divmod(k,G); name=os.path.basename(c)[:-4]
    if name=='58' or not name.isdigit(): continue
    g=np.array([max(0,min(1,(v/2+.25-max(abs(q+.5-cx),abs(r+.5-cy)))/.6)) for v,cx,cy in vw]); wsum+=g*g; pan=max(-1,min(1,(q-6)/7)); t0=.3+rng.uniform(-.05,.05)
    da=sf.info(f'{S}/{name}-a.wav').duration; db=sf.info(f'{S}/{name}-b.wav').duration
    for t,p in ((t0,'a'),(max(1.95,t0+da+.1),'b'),(max(3.7,1.95+db+.3),'c')):
        x=A.voice(f'{S}/{name}-{p}.wav'); a=int(t*SR); x=x[:n-a]; e=np.interp((a+np.arange(len(x)))/SR,ts,g); x=x*e; crowd[a:a+len(x),0]+=x*(1-pan*.7); crowd[a:a+len(x),1]+=x*(1+pan*.7)
norm=np.interp(np.arange(n)/SR,ts,1/np.maximum(1,wsum)**.27); crowd*=norm[:,None]
raw=subprocess.run(['ffmpeg','-loglevel','error','-i','/tmp/live/public/live/fame/58.mp4','-f','f32le','-ac','2','-ar','48000','-'],capture_output=True).stdout; hero=np.frombuffer(raw,np.float32).reshape(-1,2).astype(float)[:15*SR]; y=np.zeros((n,2)); y[:len(hero)]=hero
big=np.interp(np.arange(n)/SR,ts,np.minimum(1,wsum/60)); y=y*(1-.25*big[:,None])+crowd*.85
def add(t,x,g):
    a=int(t*SR); x=x[:n-a]; y[a:a+len(x)]+=x*g
cl=A._claps(11,10.6,15000); e=np.interp(np.arange(len(cl))/SR,(0,2.5,5.5,7.4,8.4,10.6),(0,.22,.55,1,1,0)); add(7.6,cl*e[:,None],.62)
for i,m in enumerate((48,55,60,64,67,72,76,84)): z=A.tone(A.hz(m),.01,2.6,'saw' if m<72 else 'sin',3.2); add(15.02,np.stack([z*(1-(i%3-1)*.3),z*(1+(i%3-1)*.3)],1),.09)
c=A.CR; add(15.02,np.stack([c,c],1),.25)
k=int(.02*SR); y[-int(.5*SR):]*=np.linspace(1,0,int(.5*SR))[:,None]; y=np.tanh(y*1.1)/1.1; y*=.9/np.abs(y).max()
w=wave.open('/tmp/wall/s.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((y*32767).astype('<i2').tobytes()); w.close()
print('loudness by second',[round(20*math.log10(np.sqrt((y[i*SR:(i+1)*SR]**2).mean())+1e-9),1) for i in range(18)])
os.chdir('/tmp/live/renderer'); from calls import *; W, H = 1280, 720
sh=lambda x,y_,s,z,c,a='middle': T(x+z*.035,y_+z*.045,s,z,700,'#0b1533',a,sp=-z*.045)+T(x,y_,s,z,700,c,a,sp=-z*.045)
shoot([(svg(sh(640,270,'everybody gets',172,CREAM)+sh(640,430,'fifteen seconds.',172,SUN),W,H),W,H,'/tmp/wall/t1.png'),(svg(R(0,H-132,W,132,'#0b1533')+T(48,H-48,'that took fifteen seconds.',62,700,CREAM,sp=-2.4)+T(W-48,H-50,'@officenoun',46,700,SUN,'end',sp=-1.2),W,H),W,H,'/tmp/wall/t2.png')])
def ov(p):
    a=cv2.imread(p,cv2.IMREAD_UNCHANGED); assert a.shape[2]==4 and a[:,:,3].min()==0,p; return a[:,:,:3].astype(np.uint16),a[:,:,3:].astype(np.uint16)
t1,t2=ov('/tmp/wall/t1.png'),ov('/tmp/wall/t2.png')
def lay(im,o,k):
    if k<=0: return im.astype(np.uint8)
    a=o[1] if k>=1 else (o[1]*int(k*256))>>8; return ((im*(255-a)+o[0]*a+127)//255).astype(np.uint8)
clip=lambda v:max(0.,min(1.,v))
p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r','30','-i','-','-i','/tmp/wall/s.wav','-vf','scale=out_color_matrix=bt709:out_range=tv','-c:v','libx264','-profile:v','high','-preset','medium','-crf','23','-maxrate','10M','-bufsize','16M','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','192k','-shortest','-movflags','+faststart','/tmp/wall/atonce.tmp.mp4'],stdin=subprocess.PIPE)
last=None
for i,im in frames(): last=im; p.stdin.write(im.tobytes())
for i in range(450,int(END*30)):
    t=i/30-15; im=lay(last.astype(np.uint16),t1,clip(t/.15)); im=lay(im.astype(np.uint16),t2,clip((t-.9)/.2)); im=im if t<END-15-.3 else cv2.addWeighted(im,(END-15-t)/.3,im*0,0,0); p.stdin.write(im.tobytes())
p.stdin.close(); assert p.wait()==0; os.rename('/tmp/wall/atonce.tmp.mp4','/tmp/wall/atonce.mp4'); print(os.path.getsize('/tmp/wall/atonce.mp4'))
