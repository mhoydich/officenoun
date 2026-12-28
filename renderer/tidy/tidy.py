"""the owl tidies the walls. a film of every picture we've got, moving house."""
import sys,os,json,math,subprocess,ctypes,time
sys.path.insert(0,'/home/claude/art'); os.chdir('/home/claude/art')
import numpy as np,cv2
from PIL import Image
from wall import draw_text,width,CREAM,L,art_first
from film import POSE
HERE='/home/claude/art/tidy/'; W,H,FPS=1080,1920,30; AX,AY=40,318; CLOTH=bool(os.environ.get('CLOTH')); END=40.4 if CLOTH else 36.6; FLOOR=1560
P=json.load(open(HERE+'plan-tall.json')); N=len(P['pieces']); LAST=P['last']; AW,AH=P['AW'],P['AH']; S=np.array(P['sizes'],np.float32); rng=np.random.default_rng(12)
so=ctypes.CDLL(HERE+'blit.so'); so.blit.argtypes=[ctypes.c_void_p,ctypes.c_int,ctypes.c_int,ctypes.c_void_p,ctypes.c_int,ctypes.c_int]+[ctypes.c_float]*7
def blit(f,t,cx,cy,w,h,r=0.,a=1.,soft=1.): so.blit(f.ctypes.data,W,H,t.ctypes.data if t is not None else None,t.shape[1] if t is not None else 1,t.shape[0] if t is not None else 1,cx,cy,w,h,r,a,soft)
# ---- the pictures ----
IDX={x['k']:i for i,x in enumerate(L)}
def mips(a):
    out=[a]
    while min(out[-1].shape[:2])>70: h,w=out[-1].shape[:2]; out.append(np.ascontiguousarray(cv2.resize(out[-1],(max(1,w//2),max(1,h//2)),interpolation=cv2.INTER_AREA)))
    return out
def still(i):
    p=P['pieces'][i]
    if i<5 or i==LAST:
        im=art_first(IDX[p['c']+'|'+p['t']]); k=1000/max(im.size); im=im.resize((round(im.width*k),round(im.height*k)),Image.NEAREST if max(im.size)<420 else Image.LANCZOS)
    else:
        im=Image.open('/tmp/oo2/public/wall/art/'+p['pic']); im.seek(0); im=im.convert('RGBA'); b=Image.new('RGBA',im.size,(255,255,255,255)); b.alpha_composite(im); im=b
    return mips(np.ascontiguousarray(np.asarray(im.convert('RGB'))))
ART={(p['c'],p['t']):p for p in json.load(open('/tmp/oo2/public/live/walls/art.json'))['pieces']}
def moving(i):
    p=P['pieces'][i]
    if not p['moves']: return None
    a='/home/claude/art/mov/'+(p['c'][3:11]+'-'+p['t'][:12]).lower()+'.a'; src=ART.get((p['c'],p['t']),{}).get('src',''); v='/tmp/oo2/public/live/walls/'+src; f=v if src.endswith('.mp4') and os.path.exists(v) else a if os.path.exists(a) else None
    if not f: return None
    side=640 if i<5 or i==LAST else 300 if i<21 else 190; w,h=P['sizes'][i]; k=side/max(w,h); w,h=max(2,round(w*k/2)*2),max(2,round(h*k/2)*2)
    r=subprocess.run(['ffmpeg','-v','error','-i',f,'-t','6','-vf',f'fps=12,scale={w}:{h}:flags=area','-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True); n=len(r.stdout)//(w*h*3)
    if n<2: return None
    fr=np.frombuffer(r.stdout[:n*w*h*3],np.uint8).reshape(n,h,w,3); return [mips(np.ascontiguousarray(x)) for x in fr]
# ---- the same film with a cloth over everything, for places where the people who made the pictures haven't said yes yet ----
def cloth(w,h,seed,poke=(),sway=0.,loose=False):
    r=np.random.default_rng(seed); x,y=np.meshgrid(np.linspace(0,1,w,dtype=np.float32),np.linspace(0,1,h,dtype=np.float32)); f=np.zeros((h,w),np.float32); wide=w/h
    for k in range(4): n=(r.uniform(2.2,4.2) if k<2 else r.uniform(5,8))*wide; f+=(.62 if k<2 else .24)*np.sin(2*np.pi*(n*x+r.uniform())+.7*np.sin(2.2*y+r.uniform(0,6))+sway*(.5+y)*(1 if k%2 else -1))
    f*=(.30+.70*y)*np.clip(1-6*(.05-y),0,1); px=h
    for a,b,rx,ry,am in poke: f+=am*np.exp(-(((x-a)*wide/rx)**2+((y-b)/ry)**2))
    gx=np.gradient(f,axis=1)*px; gy=np.gradient(f,axis=0)*px; s_=.0092*gx+.0125*gy; light=1+np.where(s_>0,.30*np.tanh(s_*.55),.62*np.tanh(s_*.62)); light*=.925+.055*np.clip(f,-1.2,1.6); light*=1+.10*np.exp(-((y-.022)/.018)**2)-.13*np.exp(-((y-.075)/.022)**2)
    light*=1-.10*np.exp(-(x/.03)**2)-.10*np.exp(-((1-x)/.03)**2)
    c=np.array([226,212,186],np.float32)*light[...,None]*(1+.012*r.normal(0,1,(h,w,1)).astype(np.float32)); hem=.935+.022*np.sin(2*np.pi*(3.1*wide*x+r.uniform())+sway)+.010*np.sin(2*np.pi*(6.3*wide*x+r.uniform())); d=(hem-y)*h
    under=np.array([44,32,28],np.float32)*(1+.5*(y>.985))[...,None]; k=np.clip(d,0,1)[...,None]
    if loose: return np.dstack([np.clip(c,0,255),k*255]).astype(np.uint8)      # just the cloth, with nothing behind it
    sh=np.clip(1+d/(.03*h),.35,1)[...,None]; return np.ascontiguousarray(np.clip(c*k+under*np.where(d[...,None]<0,2-sh-.6*sh,1)*(1-k),0,255).astype(np.uint8))
YES={y['name'] for y in json.load(open('/home/claude/station/renderer/tidy/yes.json'))['yes']} if CLOTH else set()      # who said yes, and the post where they said it
def covered(i):
    """whatever's under there, it keeps still, or it doesn't"""
    p=P['pieces'][i]; w,h=P['sizes'][i]
    if p['by'] in YES: return still(i),moving(i)          # they said yes, so theirs comes off
    big=i<3 or i==LAST; side=620 if big else 300 if i<21 else 200; k=side/max(w,h); w,h=max(2,round(w*k)),max(2,round(h*k)); r=np.random.default_rng(900+i); up=lambda q,a: a*max(0,math.sin(q*2*math.pi*2))*(q<.25)
    if i==0: return None,[mips(cloth(w,h,i,[(.37,.24-up(q/36,.05),.075,.07,3.2),(.63,.24-up(q/36,.05),.075,.07,3.2),(.5,.56-up(q/36,.03),.33,.25,3.0)],.12*math.sin(q/36*2*math.pi))) for q in range(36)]
    if i==1: return None,[mips(cloth(w,h,i,[(.27,.20,.045,.12,3.0),(.73,.20,.045,.12,3.0),(.5+.02*math.sin(q/36*4*math.pi),.50,.17,.26,3.2)],.12*math.sin(q/36*2*math.pi))) for q in range(36)]
    if i==2: return None,[mips(cloth(w,h,i,[(.45,.30,.15,.15,3.4),(.82,.52+.06*math.sin(q/36*6*math.pi),.05,.05,2.6),(.45,.74,.24,.17,2.0)],.12*math.sin(q/36*2*math.pi))) for q in range(36)]
    if i==LAST: return None,[mips(cloth(w,h,i,[(.5,.32-up(q/36,.07),.11,.13,3.0),(.5+.06*math.sin(q/36*4*math.pi),.66,.36,.07,3.2)],.1*math.sin(q/36*2*math.pi))) for q in range(36)]
    if not p['moves']: return mips(cloth(w,h,i,[(r.uniform(.3,.7),r.uniform(.25,.6),r.uniform(.14,.3),r.uniform(.14,.3),r.uniform(.3,.9))])),None
    a,b,n,m=r.uniform(0,6),r.uniform(0,6),int(r.integers(1,4)),int(r.integers(1,4)); return None,[mips(cloth(w,h,i,[(.5+.24*math.sin(2*math.pi*n*q/36+a),.46+.18*math.sin(2*math.pi*m*q/36+b),.13,.13,2.0)],.35*math.sin(2*math.pi*q/36+a))) for q in range(36)]
def tex(i,t,px):
    m=TEX[i] if MOV[i] is None else MOV[i][int(t*12+i*7)%len(MOV[i])]; j=0
    while j+1<len(m) and max(m[j+1].shape[:2])>=px*.96: j+=1
    return m[j]
# ---- where they go. each scene says where everybody should be: x, y, size, turn ----
def center(s,h):
    a=np.zeros((N,4),np.float32); a[:,0]=AX+AW/2; a[:,1]=AY+AH/2
    for i,q in s.items(): a[int(i)]=(AX+q['x'],AY+q['y']+(AH-h)/2,q['k']*.97,q['r'])
    return a
GROW=[center(g['spots'],g['height']) for g in P['grow']]; KS=[g['k'] for g in P['grow']]; SIDE=rng.uniform(-1,1,(N,3)).astype(np.float32)
for a,k in zip(GROW,KS):
    m={8:.06,13:.1,21:.16,34:.3,55:.5,89:.75,LAST:1.}.get(k,0.); a[:,0]+=SIDE[:,0]*70*m; a[:,1]+=SIDE[:,1]*60*m; a[:,3]=SIDE[:,2]*.62*m; a[:,2]*=1+.28*m
COLOR=center(P['color']['spots'],P['color']['height']); FINAL=center(P['end']['spots'],P['end']['height']); SHELF=center(P['shelf']['spots'],P['shelf']['height']); MOVE=center(P['mv']['spots'],P['mv']['height'])
WH=P['wheel']; HX,HY=W/2,AY+AH/2; ANG=np.zeros(N,np.float32); FAR=np.zeros(N,np.float32); WK=np.zeros(N,np.float32); RING=np.zeros(N)
for i,q in WH['put'].items(): ANG[int(i)],FAR[int(i)],WK[int(i)],RING[int(i)]=q['angle'],q['far'],q['k'],q['ring']
T_WHEEL,T_BACK,THUD,T_END=21.5,27.5,30.5,32.5
def speed(t):
    """turns a second. he starts slowly, gets the idea, and then he has to stop"""
    u=t-T_WHEEL-1.3
    return .05 if u<0 else .05+.75*(1-math.cos(min(1,u/2.)*math.pi))/2 if u<2.8 else .8*(1+math.cos(min(1,(u-2.8)/1.8)*math.pi))/2
TURN=[0.]
for q in range(int(END*FPS)+2): TURN.append(TURN[-1]+(speed(q/FPS)/FPS*2*math.pi if q/FPS>=T_WHEEL-.2 else 0))
def turn(t): f=min(len(TURN)-2,max(0,t*FPS)); a=int(f); return TURN[a]+(TURN[a+1]-TURN[a])*(f-a)
def wheel(t): r=turn(t)-ANG; a=np.zeros((N,4),np.float32); a[:,0]=HX+FAR*np.sin(r); a[:,1]=HY-FAR*np.cos(r); a[:,2]=WK; a[:,3]=(r+np.pi)%(2*np.pi)-np.pi; return a
rank=np.array(P['rank'],np.float32)/N; BIG=np.array([W/2,AY+AH/2-10,4.7,.05],np.float32); STEP=[0,2,3,4,4.25,4.5,4.75,5.,5.25,5.5,5.75]
# when, where, how long it takes, who waits, how high they jump
SCENES=[(t,a,.42 if k<34 else .5,np.zeros(N),0. if k<8 else .06) for t,a,k in zip(STEP,GROW,KS)]
SCENES+=[(9.0,COLOR,.72,rank*1.15,.5),(13.5,SHELF,.8,(SHELF[:,1]-AY)/AH*.55+COLOR[:,0]/W*.1,.4),(17.5,MOVE,.8,(MOVE[:,1]-AY)/AH*.45+rng.uniform(0,.12,N),.4),(T_WHEEL,wheel,.95,RING*.07+rng.uniform(0,.1,N),.35),(T_BACK,COLOR,.8,(1-rank)*.8,.45),(T_END,FINAL,.7,np.where(np.arange(N)==LAST,0,.05+.1*COLOR[:,0]/W),.1)]
CAT=next(i for i,p in enumerate(P['pieces']) if p['name']=='Niu-niu meow'); RAT=next(i for i,p in enumerate(P['pieces']) if p['name']=='Rat Race'); PILE=GROW[-1]
def pile(t):
    """the heap. two of them won't stay put"""
    a=PILE.copy(); p=min(1,max(0,(t-7.05)/.27)); a[CAT]+=np.float32([14,74*p**2,0,.62*p**1.5])*(p>0); p=min(1,max(0,(t-7.75)/.22)); a[RAT]+=np.float32([-26*p,52*p**2,0,-.55*p**1.5])*(p>0); return a
SCENES[len(KS)-1]=(STEP[-1],pile)+SCENES[len(KS)-1][2:]
def back(p,c=1.2): p=min(1,max(0,p)); q=p-1; return 1+(c+1)*q**3+c*q**2
class Move:
    def __init__(s): s.k=[-1]*N; s.off=np.zeros((N,4),np.float32); s.t0=[0.]*N
    def place(s,i,k,t,T): u=(t-s.t0[i])/SCENES[k][2]; return T[k][i]+s.off[i]*(1-back(u)),SCENES[k][4]*math.sin(min(1,max(0,u))*math.pi)
    def at(s,t):
        """everybody's place now. when it's your turn to go, what's left of the way shrinks to nothing"""
        T=[a(t) if callable(a) else a for _,a,_,_,_ in SCENES]; out=np.zeros((N,4),np.float32); up=np.zeros(N,np.float32)
        for i in range(N):
            k=s.k[i]
            while k+1<len(SCENES) and t>=SCENES[k+1][0]+SCENES[k+1][3][i]:
                n=k+1; there=T[n][i]
                if there[2]<=0: k=n; continue                      # nobody's bought it yet
                if i==LAST: s.off[i]=BIG-there
                elif n==0: s.off[i]=0
                elif k<0 or T[k][i][2]<=0: s.off[i]=(SIDE[i,0]*260,-AH*.8-SIDE[i,1]*200,there[2]*.6,SIDE[i,2]*2.6) if KS[n]>=34 else (0,0,-there[2],SIDE[i,2]*.5 if n else 0)
                else: o=s.place(i,k,t,T)[0]-there; o[3]=(o[3]+np.pi)%(2*np.pi)-np.pi; s.off[i]=o
                s.t0[i]=t; k=n
            s.k[i]=k
            if k<0 or T[k][i][2]<=0: continue
            out[i],h=s.place(i,k,t,T); out[i,2]*=1+h; up[i]=h
        return out,up
def hit(t,a):
    """another one lands on it, and everybody nearby jumps"""
    if not THUD<=t<THUD+1.2: return
    dx=a[:,0]-BIG[0]; dy=a[:,1]-BIG[1]; d=np.hypot(dx,dy)+1; q=np.clip((t-THUD-d/2600)/.62,0,1); e=np.sin(q*np.pi)*(1-q*.45)*np.exp(-d/520); a[:,0]+=dx/d*70*e; a[:,1]+=dy/d*40*e-95*e; a[:,3]+=SIDE[:,2]*.75*e
def newcomer(t):
    """the one that comes in at the end. it falls, and it bounces"""
    if not THUD-.65<=t<T_END: return None
    b=BIG.copy()
    if t<THUD: q=(t-THUD+.65)/.65; b[1]=-420+(BIG[1]+420)*q*q; b[3]=.5-.45*q
    else: u=t-THUD; b[1]-=60*math.sin(u/.34*math.pi) if u<.34 else 16*math.sin((u-.34)/.18*math.pi) if u<.52 else 0; b[3]=.05+.05*math.exp(-6*u)*math.sin(26*u); b[2]*=1+.05*math.exp(-9*u)*math.cos(30*u)
    return b
# ---- the room, the owl, and what it says ----
def room():
    y,x=np.mgrid[0:H//4,0:W//4].astype(np.float32); g=lambda cx,cy,rx,ry: cv2.resize(np.exp(-(((x*4-cx)/rx)**2+((y*4-cy)/ry)**2)*1.25),(W,H),interpolation=cv2.INTER_CUBIC)[...,None]
    n=cv2.resize(cv2.GaussianBlur(np.random.default_rng(5).normal(0,1,(H//2,W//2)).astype(np.float32),(0,0),1.2),(W,H))[...,None]*3; w=np.array([30,34,66],np.float32)+n; dim=w*.42; lit=w*(.5+1.05*g(W/2,820,760,900))+np.array([44,30,8],np.float32)*g(W/2,520,620,560)
    h=H-FLOOR; base=np.array([40,27,22],np.float32)*(1-.45*np.linspace(0,1,h)[:,None,None]); fl=np.repeat(base,W,1)+n[FLOOR:]*.8
    for k in range(1,6): q=int(h*(k/6)**1.35); fl[max(0,q-1):q+1]*=.72
    for m,b in((dim,.62),(lit,1.25)): m[FLOOR:]=fl*b; m[FLOOR-10:FLOOR]=m[FLOOR-10:FLOOR]*.55+np.array([24,18,18])*.45*b; m[FLOOR-12:FLOOR-10]*=1.25
    return [np.ascontiguousarray(np.clip(m,0,255).astype(np.uint8)) for m in(dim,lit)]
def layer(lines):
    """[(text, x, baseline, size, weight, color)] as one see-through sheet, cut down to what's on it"""
    im=Image.new('RGBA',(W,H),(0,0,0,0))
    for s,x,y,sz,w,c in lines: draw_text(im,x,y,s.replace("'",'’'),sz,w,tuple(c)+(255,))
    b=im.getbbox(); a=np.asarray(im.crop(b)).astype(np.float32); return b[0],b[1],a[...,:3],a[...,3:]/255
def put(f,l,al,dy=0):
    if al<=0: return
    x,y,c,m=l; y+=int(dy); h,w=c.shape[:2]; r=f[y:y+h,x:x+w]; k=m*al; r[:]=(r*(1-k)+c*k).astype(np.uint8)
GOLD=(236,206,150)
def said(t0,t1,*ls,size=84): return t0,t1,layer([(s,44,150+i*92 if len(ls)>1 else 210,size,7,CREAM) for i,s in enumerate(ls)])
def note(t0,t1,x,*ls): return t0,t1,layer([(s,x,1690+i*54,sz,w,c) for i,(s,sz,w,c) in enumerate(ls)])
GLOW=np.full((4,4,3),(255,214,120),np.uint8)
def setup():
    global TEX,MOV,DIM,LIT,SAY,COUNT,TAGS,OWL
    TEX,MOV=(map(list,zip(*[covered(i) for i in range(N)])) if CLOTH else ([still(i) for i in range(N)],[moving(i) for i in range(N)])); DIM,LIT=room(); m=sum(p['moves'] for p in P['pieces'][:LAST])
    SAY=[said(-1,1.9,'in november','we bought a frog.'),said(2.05,2.95,'then a goat.'),said(3.05,3.95,'then a skeleton.'),said(5.9,8.5,'it got a bit','out of hand.'),said(8.75,13.3,'so the owl','tidied up.'),said(13.6,17.3,'then he did it','by who made them.'),said(17.6,21.3,'then by how much','they move.'),said(21.7,27.3,'then he found out','it spins.'),said(27.8,29.9,'then he put it','all back.'),said(30.7,32.3,'and then another','one came in.'),said(32.8,99,f'{N} pictures,',f"by {P['people']} people."),
         note(11.1,13.3,64,('it took him all night.',44,5,GOLD)),note(15.,17.3,372,(f"{P['people']} people, so far.",44,5,GOLD)),note(19.,21.3,64,(f"{m} of them can't sit still.",44,5,GOLD)),note(30.95,32.3,372,('Meow - The Croco Rider,',40,5,GOLD),('by P1.',40,5,GOLD)),note(33.1,99,372,('officenoun.xyz/wall',62,7,CREAM),('tap one, and it says whose it is.',36,5,GOLD))]
    if CLOTH:
        SAY=[x for x in SAY if x[0]<32 and not 30.9<x[0]<31]+[said(32.8,35.9,f'{N} pictures,',f"by {P['people']} people."),said(36.1,99,"if one's yours, say yes",'and the cloth comes off.',size=76),note(30.95,32.3,372,("there's a crocodile in this one.",42,5,GOLD)),note(33.4,35.9,372,("they're not ours to show you.",42,5,GOLD)),note(36.4,99,372,('officenoun.xyz/piece',58,7,CREAM),("find your name. there's a button.",38,5,GOLD))]
        SAY[[q for q,x in enumerate(SAY) if x[0]==11.1][0]]=note(11.1,13.3,64,('by color. it took him all night.',44,5,GOLD))
    COUNT=[layer([(f"{k}",372,1712,96,7,CREAM),('picture.' if k==1 else 'pictures.',372+width(str(k),96,7)+18,1712,48,5,GOLD)]) for k in KS]
    sh=P['shelf']; o=(AH-sh['height'])/2
    if CLOTH: sh=dict(sh,labels=[dict(l,name=n) for l,n in zip(sh['labels'],['somebody','somebody else','somebody else','another one','another one','another one','this one','that one','him over there','her over there','you know who','and somebody','one each'])])
    c=lambda s: s if width(s,32,5)<=252 else next(s[:j].rstrip()+'…' for j in range(len(s),0,-1) if width(s[:j].rstrip()+'…',32,5)<=252)
    TAGS=[(14.3,17.4,layer([(c(l['name']),AX,AY+o+l['y']+11,32,5,CREAM) for l in sh['labels']])),(18.4,21.4,layer([(l['name'],AX,AY+(AH-P['mv']['height'])/2+l['y']-8,38,7,CREAM) for l in P['mv']['labels']]))]
    OWL={k:np.kron(v,np.ones((2,2,1),np.uint8)) for k,v in POSE.items()}
def ramp(t,a,b): return max(0.,min(1.,(t-a)/(b-a)))
ease=lambda p:p*p*(3-2*p)
def owl(t):
    """x and y of his feet, how big he is, and which leg's up"""
    L_,R_=64+128,W-64-128; y=1812; step=0; big=1.; hop=lambda t0,h=46,d=.42: h*math.sin((t-t0)/d*math.pi) if t0<=t<t0+d else 0
    walk=lambda a,b,t0,t1:(a+(b-a)*ramp(t,t0,t1),1+int(t*9)%2 if t0<t<t1 else 0)
    if t<9.05: x=L_
    elif t<13.55: x,step=walk(L_,R_,9.05,11.)
    elif t<17.55: x,step=walk(R_,L_,13.55,15.)
    elif t<T_WHEEL: x,step=walk(L_,R_,17.55,19.)
    elif t<T_BACK+.9:
        a=ease(ramp(t,T_WHEEL,T_WHEEL+.85)); b=ease(ramp(t,T_BACK,T_BACK+.85)); q=a*(1-b); base=L_ if t>=T_BACK else R_; x=base+(HX-base)*q; y=1812+(HY+WH['R']-8-1812)*q-(220*math.sin(a*math.pi)*(a<1)+120*math.sin(b*math.pi)*(b>0 and b<1)); big=1-.2*q; v=speed(t); step=1+int(turn(t)*5.2)%2 if q>=1 and v>.03 else 1
    else: x=L_
    y-=hop(7.29,-18,.2)+hop(8.5)+hop(4.0,16,.2)+hop(4.5,16,.2)+hop(5.,22,.2)+hop(5.5,26,.25)+hop(THUD+.05,90,.5)+hop(34.5,34,.4)
    n=int(t*30); blink=(n%131<4 or 9<=n%131<12 or 6.6<t<6.75 or 6.95<t<7.1 or 7.29<t<7.62 or 31.5<t<31.65 or 31.8<t<31.95) and not step
    return x,y-(2 if n%64<32 else 0),big,(blink,step)
def draw(t,mv):
    v=0. if t<8.56 else 1. if t<8.62 else .2 if t<8.7 else min(1.,.5+(t-8.7)*3); v=.34+.66*v; f=cv2.addWeighted(LIT,v,DIM,1-v,0); a,up=mv.at(t); hit(t,a); nc=newcomer(t)
    if nc is not None: a[LAST]=nc; up[LAST]=0
    w=ramp(t,T_WHEEL+.7,T_WHEEL+1.1)*(1-ramp(t,T_BACK,T_BACK+.25))
    if w>0:
        R=WH['R']-10; g=f.copy(); cv2.circle(g,(int(HX),int(HY)),int(R),(22,20,40),-1,cv2.LINE_AA); cv2.circle(g,(int(HX),int(HY)),int(R),(150,118,84),7,cv2.LINE_AA)
        for k in range(12): q=turn(t)+k*math.pi/6; cv2.line(g,(int((HX+R*math.sin(q))*16),int((HY-R*math.cos(q))*16)),(int((HX+(R-15)*math.sin(q))*16),int((HY-(R-15)*math.cos(q))*16)),(150,118,84),6,cv2.LINE_AA,4)
        f=cv2.addWeighted(g,w,f,1-w,0)
    f=np.ascontiguousarray(f); order=[i for i in np.lexsort((np.arange(N),np.round(up,2))) if a[i,2]>0]
    if LAST in order: order.remove(LAST); order.append(LAST)
    for i in order:
        x,y,k,r=map(float,a[i]); w_,h_=S[i]*k
        if i==LAST and k<1.3: g=ramp(t,T_END+.55,T_END+.75)*(1-ramp(t,T_END+2.6,T_END+3.)); blit(f,GLOW,x,y,w_+16,h_+16,r,g*(.8+.2*math.sin(t*9)),3)
        if up[i]>.02 or (i==LAST and k>2): q=float(up[i]) if i!=LAST or k<2 else .5; blit(f,None,x+10*q+4,y+90*q,w_*.98,h_*.98,r,.34*min(1,q*3),12+24*q)
        blit(f,tex(i,t,max(w_,h_)),x,y,w_,h_,r)
    for t0,t1,l in TAGS: put(f,l,ramp(t,t0,t0+.35)*(1-ramp(t,t1-.2,t1)))
    ox,oy,big,k=owl(t); p=OWL[k]; s=int(round(256*big)); q=p if s==256 else cv2.resize(p,(s,s),interpolation=cv2.INTER_NEAREST); x,y=int(ox-s/2),int(oy-s)
    if big>.98 and oy>1700: sh=f[1778:1800,max(0,int(ox)-92):int(ox)+92]; sh[:]=(sh*.72).astype(np.uint8)
    r=f[y:y+s,x:x+s]; m=q[...,3]>0; r[m]=q[...,:3][m]
    for t0,t1,l in SAY: put(f,l,ramp(t,t0,t0+.16)*(1-ramp(t,t1-.14,t1)),10*(1-ramp(t,t0,t0+.2)))
    if t<8.4: j=max(q for q,z in enumerate(STEP) if t>=z); u=t-STEP[j]; put(f,COUNT[j],1-ramp(t,8.2,8.4),-14*math.sin(min(1,u/.18)*math.pi) if j else 0)
    if THUD<=t<THUD+.5: u=t-THUD; f=cv2.warpAffine(f,np.float32([[1,0,0],[0,1,16*math.exp(-8*u)*math.cos(55*u)]]),(W,H),borderMode=cv2.BORDER_REPLICATE)
    return f
if __name__=='__main__':
    setup(); print('ready',flush=True)
    if sys.argv[1]=='look':
        want=[float(x) for x in sys.argv[2].split(',')]; mv=Move(); got=[]; t0=time.time(); n=0
        for q in range(int(max(want)*FPS)+1):
            t=q/FPS; hot=any(abs(t-x)<.5/FPS for x in want)
            if hot: got.append(cv2.resize(draw(t,mv),(540,960),interpolation=cv2.INTER_AREA)); n+=1
            else: mv.at(t)
        cols=int(sys.argv[3]) if len(sys.argv)>3 else 6; rows=[np.hstack(got[i:i+cols]+[np.zeros_like(got[0])]*(cols-len(got[i:i+cols]))) for i in range(0,len(got),cols)]; cv2.imwrite('/tmp/tw/tidy-look.jpg',cv2.cvtColor(np.vstack(rows),cv2.COLOR_RGB2BGR),[1,86]); print(round(time.time()-t0,1),'s')
    else:
        out=sys.argv[2]; tmp=out.replace('.mp4','.part.mp4'); mv=Move(); t0=time.time(); fr=int(END*FPS)
        p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-an','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-preset','medium','-crf','25','-maxrate','7M','-bufsize','14M','-profile:v','high','-g','60','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',tmp],stdin=subprocess.PIPE)
        for q in range(fr):
            p.stdin.write(draw(q/FPS,mv).tobytes())
            if q%300==299: print(q+1,round((q+1)/(time.time()-t0),1),'fps',flush=True)
        p.stdin.close(); assert p.wait()==0; os.rename(tmp,out); print(out,os.path.getsize(out)//1000,'kB',round(time.time()-t0),'s')
