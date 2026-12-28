import sys,os,subprocess,math,time
from wall import *
from order import REELS
F=660; OPEN=240; PAN=36; PW=96                       # frames: one piece, the opener, the walk between two pieces
ease=lambda t:t*t*(3-2*t)
OPENERS=[("everything on our walls,","and who made it."),("we didn’t mean to buy","this many cats."),("seven of our frogs","have the same hat."),("if you made one of these:","hello."),
 ("the owl works nights.","he’s seen them all."),("eleven skeletons.","none of them are in a hurry."),("ten of these were presents.","thank you."),("most of these artists have never met.","they’re neighbors now."),
 ("sixteen more came in on sunday.","the owl stayed late.")]
# --- the guard: standing, blinking, stepping
def pose(blink=False,step=0):
    g=[c for c in GUARD]
    if blink:
        for j in(12,13,14,15):
            for i in range(32):
                if g[j*32+i] in('ffffff','000000','#ffffff','#000000'): g[j*32+i]='eeb78c' if j!=14 else '5d3500'
    a=np.zeros((32,32,4),np.uint8)
    for j in range(32):
        for i in range(32):
            c=g[j*32+i]
            if c: c=c.lstrip('#'); a[j,i]=[int(c[0:2],16),int(c[2:4],16),int(c[4:6],16),255]
    if step==1: a[29:32,9:11]=0
    if step==2: a[29:32,12:23]=0
    return np.kron(a,np.ones((4,4,1),np.uint8))
POSE={(b,s):pose(b,s) for b in(False,True) for s in(0,1,2)}
MASK={k:v[...,3]>0 for k,v in POSE.items()}
def owl(f,n,walk=False,hop=0.):
    """n counts frames"""
    if walk: s=1+(n//6)%2; y=-4 if (n//3)%2 else 0; k=(False,s)
    else: k=(n%131 in(0,1,2,3) or n%131 in(9,10,11),0); y=-2 if (n%64)<32 else 0
    y-=int(round(hop)); p,m=POSE[k],MASK[k]; h,w=p.shape[:2]; Y=H-h-6+y; r=f[Y:Y+h,58:58+w]; r[m]=p[...,:3][m]
# --- moving pictures
def moving(i,w,h):
    x=L[i]; p='mov/'+x['b']+'.a'
    if not os.path.exists(p): return None
    im=None
    try: im=Image.open(p)
    except Exception: pass
    if im is not None and getattr(im,'n_frames',1)>1:
        fr=[]; tot=0; small=min(im.size)<420
        for k in range(im.n_frames):
            im.seek(k); d=im.info.get('duration') or 100; d=100 if d<20 else d; a=im.convert('RGBA'); bg=Image.new('RGBA',a.size,(255,255,255,255)); bg.alpha_composite(a)
            fr.append((tot,np.asarray(bg.convert('RGB').resize((w,h),Image.NEAREST if small else Image.LANCZOS)))); tot+=d
        starts=[a for a,_ in fr]
        import bisect
        return lambda n:fr[bisect.bisect_right(starts,(n*1000/FPS)%tot)-1][1]
    if im is None:
        cmd=['ffmpeg','-v','error','-stream_loop','-1','-i',p,'-an','-vf',f'fps={FPS},scale={w}:{h}:flags=lanczos:in_color_matrix=bt709','-f','rawvideo','-pix_fmt','rgb24','-']
        pr=subprocess.Popen(cmd,stdout=subprocess.PIPE,bufsize=w*h*3*4); st={'n':-1,'f':None}
        def get(n):
            while st['n']<n:
                b=pr.stdout.read(w*h*3)
                if len(b)<w*h*3: return st['f']
                st['f']=np.frombuffer(b,np.uint8).reshape(h,w,3); st['n']+=1
            return st['f']
        get.stop=pr.kill; return get
    return None
def dots(f,s):
    for k in range(16):
        x=44+k*13; cv2.circle(f,(x,30),3,CREAM if k==s else (176,154,118) if k<s else (112,100,94),-1,cv2.LINE_AA)
def pil(h=H):
    a=np.zeros((H,PW,3),np.float32); x=np.linspace(0,1,PW); a[:]=np.array([46,30,24],np.float32)[None,None]*(.55+.5*np.sin(x*np.pi))[None,:,None]; a[:,:3]*=.4; a[:,-3:]*=.4; a[:,18:20]*=1.6; a[:,-20:-18]*=1.6; a+=GRAIN[:,:PW]*.7; a[FY-26:FY]*=1.5; a[FY:]*=.55; a[FY-28:FY-26]*=.4; return np.clip(a,0,255).astype(np.uint8)
PIL=pil()
def opener(r):
    """the hall at night, two big lines and a small one"""
    wall=np.tile(np.array([30,34,66],np.float32)[None,None],(H,W,1))+GRAIN; dim=wall*.42; lit=wall*(.42+1.0*glow(560,290,640,300))+np.array([50,34,10],np.float32)*glow(520,250,520,220); floor(dim); floor(lit); dim[FY:]*=.62; lit[FY:]*=(.7+.5*glow(520,FY+10,520,120)[FY:])
    D=np.clip(dim,0,255).astype(np.uint8); M=np.clip(lit,0,255).astype(np.uint8); a,b=OPENERS[r]; layers=[]
    for k,(t,sz,y) in enumerate(((a,64,262),(b,64,340))):
        im=Image.new('RGBA',(1160,100),(0,0,0,0)); draw_text(im,2,72,t,sz,7,CREAM+(255,)); layers.append((np.asarray(im).astype(np.float32),y-72))
    im=Image.new('RGBA',(1160,60),(0,0,0,0)); draw_text(im,2,40,f'the office walls, part {r+1}. everything here was bought or given.',28,5,(236,206,150,255)); layers.append((np.asarray(im).astype(np.float32),382)); return D,M,layers
def lampstate(t):      # how lit it is, t frames after the click
    return 0. if t<0 else (1. if t in(0,1) else .15 if t in(2,3) else min(1.,.45+.11*(t-4)))
def ramp(n,a,b): return max(0.,min(1.,(n-a)/(b-a)))
def frames(r,only=None):
    D,M,ly=opener(r); prev=scene(REELS[r-1][-1])['dim']; n0=0
    def walk(a,b,k):
        e=int(round(ease(k/(PAN-1))*(W+PW))); f=np.empty((H,W,3),np.uint8); x=0
        for part,off in((a,0),(PIL,W),(b,W+PW)):
            l=max(off,e); q=min(off+part.shape[1],e+W)
            if q>l: f[:,l-e:q-e]=part[:,l-off:q-off]
        return f
    for n in range(OPEN):
        if only is not None and n0+n not in only: continue
        if n<PAN: f=walk(prev,D,n); owl(f,n,walk=True); yield n0+n,f; continue
        v=lampstate(n-45)*(1-ramp(n,OPEN-12,OPEN-4)); f=cv2.addWeighted(M,v,D,1-v,0)
        for (a,y),s in zip(ly,(54,84,120)):
            put_rgba(f,a,64,y,ramp(n,s,s+12)*(1-ramp(n,OPEN-18,OPEN-6)))
        owl(f,n,hop=max(0,8*math.sin((n-46)/9*math.pi)) if 46<=n<=55 else 0); yield n0+n,f
    prev=D; n0=OPEN
    for s,i in enumerate(REELS[r]):
        if only is not None and not any(n0<=q<n0+F for q in only): prev=None; n0+=F; continue
        sc=scene(i); x0,y0,w,h=sc['box']; mv=moving(i,w,h); url(sc['lit'])
        if prev is None: prev=D
        dots(sc['lit'],s); dots(sc['dim'],s); steady=None
        c0,c1=sc['lab']; ch,cw=c0.shape[:2]
        for n in range(F):
            t=n-45
            if only is not None and n0+n not in only:
                continue
            if n<PAN: f=walk(prev,sc['dim'],n); owl(f,n,walk=True); yield n0+n,f; continue
            off=ramp(n,640,646); v=lampstate(t)*(1-off)
            quiet=(t>=12 and n<620)
            card=ramp(n,54,66)*(1-ramp(n,628,640)); more=ramp(n,180,200); la=ramp(n,88,102)*(1-ramp(n,322,334)); lb=ramp(n,336,350)*(1-ramp(n,624,638))
            key=(round(v,3),round(card,3),round(more,3),round(la,3),round(lb,3))
            if steady is None or steady[0]!=key:
                p=sc['lit'].copy() if v>=1 else sc['dim'].copy() if v<=0 else cv2.addWeighted(sc['lit'],v,sc['dim'],1-v,0)
                if card>0: put_card(p,c1 if more>=1 else c0 if more<=0 else cv2.addWeighted(c1,more,c0,1-more,0),card,int(round(18*(1-ease(card)))) if n<200 else 0)
                put_rgba(p,sc['a'],226,H-126,la); put_rgba(p,sc['b'],226,H-126,lb); steady=(key,p)
            f=steady[1].copy()
            if mv is not None and t>=4:
                a=mv(t-4)
                if a is not None:
                    if v>=1: f[y0:y0+h,x0:x0+w]=a
                    elif v>0: f[y0:y0+h,x0:x0+w]=cv2.addWeighted(a,v,f[y0:y0+h,x0:x0+w],1-v,0) if n<600 else cv2.convertScaleAbs(a,alpha=.34+.66*v)
                    if v<=0: f[y0:y0+h,x0:x0+w]=cv2.convertScaleAbs(a,alpha=.34)
                    last=a
            owl(f,n,hop=max(0,8*math.sin(t/9*math.pi)) if 0<=t<=9 else 0); yield n0+n,f
        if mv is not None and hasattr(mv,'stop'): mv.stop()
        prev=sc['dim']
        if mv is not None:
            prev=prev.copy(); prev[y0:y0+h,x0:x0+w]=cv2.convertScaleAbs(last,alpha=.34)
        n0+=F
def render(r,crf='27',preset='veryfast',stop=None,out=None):
    out=out or f'v_w{r+1}.mp4'; tmp=f'part-{r+1}.mp4'
    cmd=['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-an','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-preset',preset,'-crf',crf,'-profile:v','high','-level','3.1','-g','60','-keyint_min','60','-sc_threshold','0','-bf','0','-maxrate','1100k','-bufsize','2200k','-aq-mode','3','-threads','1','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv',tmp]
    p=subprocess.Popen(cmd,stdin=subprocess.PIPE); t=time.time(); k=0
    for n,f in frames(r):
        p.stdin.write(f); k+=1
        if stop and k>=stop: break
        if k%2700==0: print(r+1,k,round(k/(time.time()-t),1),'fps',flush=True)
    p.stdin.close(); assert p.wait()==0; os.rename(tmp,out); print(r+1,'done',k,'frames',round(time.time()-t),'s',os.path.getsize(out)//1000,'kB',flush=True)
if __name__=='__main__':
    if sys.argv[1]=='look':
        r=int(sys.argv[2]); want=set(map(int,sys.argv[3].split(','))); got=[]
        for n,f in frames(r,want): got.append(f)
        rows=[np.hstack(got[k:k+2]+([np.zeros_like(got[0])] if len(got[k:k+2])<2 else [])) for k in range(0,len(got),2)]; cv2.imwrite('look.jpg',cv2.cvtColor(np.vstack(rows),cv2.COLOR_RGB2BGR),[cv2.IMWRITE_JPEG_QUALITY,84])
    elif sys.argv[1]=='time': render(int(sys.argv[2]),stop=int(sys.argv[3]),out='time.mp4')
    else:
        for r in map(int,sys.argv[1:]): render(r)
