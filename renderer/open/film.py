# python3 film.py stills t,t,t   |   python3 film.py run OUT.264 [from to]
import sys, subprocess, random, math, os
from script import *; from PIL import ImageFont
F=lambda w,s:ImageFont.truetype(f'{os.environ.get("FONTS",".")}/jost-{w}.ttf',s)
BASE=still(); WIN=[(x,y,w,h) for x,y,w,h in PANES]
d0=ImageDraw.Draw(BASE)
for x,y,w,h in WIN: R(d0,x-2,y-2,w+4,h+4,'deep'); R(d0,x-2,y+h,w+4,2,'wall2')
for x,y,w,h in WIN:
    for j in range(26):
        for i in range(w):
            X,Y=x+i-j,152+j
            if 0<=X<W and Y<H: r,g,b=BASE.getpixel((X,Y)); BASE.putpixel((X,Y),(min(255,r+24),min(255,g+22),min(255,b+13)))
rnd=random.Random(11); BITS=[(rnd.uniform(-34,46),rnd.uniform(-46,-24),rnd.uniform(0,1.2)) for _ in range(18)]
OPEN=box(26,48,lambda d:(R(d,0,0,26,48,'wood3'),R(d,2,2,22,46,'#ffe6ab'),R(d,2,2,22,3,'#fff6dc'),R(d,2,2,3,46,'wood')))
def view(t):
    v=OUT.copy()
    for k,(x0,y,s) in enumerate(((20,5,.42),(150,11,.3),(262,3,.5))): X=int(x0+t*s)%(W+24)-20; v.paste(CLOUD,(X,y),CLOUD)
    X=int(-12+t*.23); v.paste(SHIP,(X,33),SHIP)
    for f in FX:
        if f[0]=='plane' and f[1]<=t<f[2]: q=(t-f[1])/(f[2]-f[1]); v.paste(PLANE,(int(-14+q*(W+28)),int(16-q*9)),PLANE)
    if 980<=t<1010 or 330<=t<352:
        a=980 if t>=980 else 330
        for k in range(5): v.paste(PAR[int(t*5+k)%2],(int(W-(t-a)*13+k*9),12+(k*5)%9),PAR[int(t*5+k)%2])
    for p,x in PALMS: v.paste(p,(x,46-p.height),p)
    return v
def scene(t):
    im=BASE.copy(); d=ImageDraw.Draw(im); v=view(t)
    for x,y,w,h in WIN: im.paste(v.crop((x,0,x+w,h)),(x,y))
    def put(s,x,foot): im.paste(s,(int(round(x)),foot-s.height),s)
    on=lambda k:[f for f in FX if f[0]==k and f[1]<=t<f[2]]
    put(OPEN if any(a<=t<b for a,b in DOORS) else DOOR,288,166); put(PRINTER,6,166); put(COOLER,44,166); put(COUCH,70,168); put(PLANT,264,168); put(TABLE,186,168); put(KETTLE,190,150)
    if on('cup'): put(CUP,206,150)
    for f in on('cakes'): n=[c for a,c in f[3] if a<=t][-1]; put(CAKE[n],203,150)
    for f in on('candles'):
        if int(t*6)%2: R(d,209,139,1,1,'#fff6dc')
    for f in on('steam'):
        for k in range(4): q=((t-f[1])*.7+k/4)%1; R(d,188+int(2*math.sin(q*9+k)),142-int(q*14),2,2,mixc('#dfe9ff',.9-q*.7))
    for f in on('pile'): n=min(12,int((t-f[1])/2)); R(d,14,124-n//3,15,n//3+1,'paper')
    for f in on('sheets'): q=((t-f[1])%2)/2; im.paste(SHEET,(18,int(130-q*8)),SHEET)
    for f in on('jam'):
        if int(t*2)%2: R(d,31,134,3,2,'coral')
    for f in on('bubbles'):
        q=((t-f[1])%1.4)/1.4; R(d,49,142-int(q*8),2,2,'#ffffff')
    for f in on('zz'):
        q=((t-f[1])%3)/3; x,y=owl.x(t)+27+int(q*6),146-int(q*12); R(d,x,y,4,1,'cream'); R(d,x+2,y+1,1,1,'cream'); R(d,x+1,y+2,1,1,'cream'); R(d,x,y+3,4,1,'cream')
    for f in on('chairs'): [put(CHAIR,x,176) for a,x in f[3] if a<=t]
    # the cat, on the floor
    for f in FX:
        if f[0]=='cat':
            a,(x0,x1),sp=f[1],f[2],f[3]; e=a+abs(x1-x0)/sp
            if a<=t<e: s=CAT if int(t*6)%2 else CAT2; s=s if x1<x0 else s.transpose(Image.FLIP_LEFT_RIGHT); put(s,x0+(x1-x0)*(t-a)/(e-a),177)
    for f in on('sit'): put(CATS,f[3],177)
    bx_=on('box')
    if bx_:
        k=bx_[0][3]; x=k[-1][1]
        for (a,x0),(b,x1) in zip(k,k[1:]):
            if a<=t<b: x=x0+(x1-x0)*(t-a)/(b-a)
        if any(f[1]<=t<f[2] for f in FX if f[0]=='shake'): x+=[-1,1][int(t*9)%2]
        if on('head'): q=min(1,(t-974)/.5); im.paste(HEAD,(int(x)+11,int(178-20-q*6)),HEAD) if t<1090 or int(t)%9<6 else im.paste(HEAD,(int(x)+11,178-24),HEAD); put(BOXO,x-3,178)
        else: put(BOX,x,178)
    for f in on('can'):
        q=t-f[1]; a=min(1,q/1.5)*(1 if t<f[2]-1.5 else max(0,(f[2]-t)/1.5)); im.paste(CAN,(256,int(168-a*12)),CAN)
        if a==1:
            for k in range(4): z=((t*1.6+k/4)%1); R(d,266+k%2,int(157+z*9),1,2,'sky')
    for w in sorted((w for w in P.values() if w.seen(t)),key=lambda w:w.n!='owl'):
        foot=172 if w is owl and abs(w.x(t)-92)<.5 else 176; s=CAST[w.n]; im.paste(s,(int(round(w.x(t))),foot-32-w.lift(t)),s)
    for f in on('burst'):
        q=t-f[1]
        for i,(vx,vy,lag) in enumerate(BITS):
            u=q-lag
            if 0<=u: X=24+vx*u; Y=min(170+i%5,128+vy*u+34*u*u); gone=f[2]-4+i*.2; (im.paste(SHEET,(int(X) if Y<170+i%5 else int(24+vx*((-vy+math.sqrt(vy*vy+4*34*(42+i%5)))/68)),int(Y)),SHEET) if t<gone else None)
    k=next((k for a,b,k in LAMPS if a<=t<b),1)
    return im if k==1 else Image.fromarray((np.asarray(im)*np.array([k,k,min(1,k*1.15)])).astype(np.uint8))
def mixc(c,a): p=rgb(c); q=(26,42,96); return '#%02x%02x%02x'%tuple(int(q[i]+(p[i]-q[i])*max(0,a)) for i in range(3))
FIT={}
def fit(s,big,wide,w=700):
    if (s,big) not in FIT:
        z=big
        while F(w,z).getlength(s)>wide: z-=1
        FIT[(s,big)]=F(w,z)
    return FIT[(s,big)]
def wall(t): # the left side of the wall, real size
    im=Image.new('RGB',(632,336),rgb(C['navy'])); d=ImageDraw.Draw(im); line=next((w for a,b,w in SAY if a<=t<b),TITLE); left=max(0,LONG-int(t)); f=F(700,176); m,s=divmod(left,60)
    d.text((38,72),line,font=fit(line,50,566),fill=rgb(C['cream'] if line==TITLE else C['mint']),anchor='ls')
    x=30
    for ch in f'{m}:{s:02d}': # figures the same width, so they don't shuffle about
        w=52 if ch==':' else 106; d.text((x+w/2,236),ch,font=f,fill=rgb(C['sun']),anchor='ms'); x+=w
    d.text((40,282),'then the horses run',font=F(500,34),fill=rgb(C['soft']),anchor='ls'); d.text((40,326),'officenoun.xyz/open',font=F(700,38),fill=rgb(C['cream']),anchor='ls'); return im
M=np.array([[.2126,.7152,.0722]]); 
def yuv(a):
    a=a.astype(np.float32); y=.2126*a[...,0]+.7152*a[...,1]+.0722*a[...,2]; return (np.rint(16+y*219/255).astype(np.uint8),np.rint(128+(a[...,2]-y)/1.8556*224/255).astype(np.uint8),np.rint(128+(a[...,0]-y)/1.5748*224/255).astype(np.uint8))
NAVY=[44,149,120]
class Frame:
    def __init__(s): s.y=np.full((720,1280),44,np.uint8); s.u=np.full((360,640),149,np.uint8); s.v=np.full((360,640),120,np.uint8); s.key=None; y,u,v=yuv(np.asarray(BASE)[0:84,156:160]); s.y[0:336,624:640]=np.repeat(np.repeat(y,4,0),4,1); s.u[0:168,312:320]=np.repeat(np.repeat(u,2,0),2,1); s.v[0:168,312:320]=np.repeat(np.repeat(v,2,0),2,1)
    def at(s,t):
        y,u,v=yuv(np.asarray(scene(t))[84:]); s.y[336:]=np.repeat(np.repeat(y,4,0),4,1); s.u[168:]=np.repeat(np.repeat(u,2,0),2,1); s.v[168:]=np.repeat(np.repeat(v,2,0),2,1)
        k=(int(t),next((w for a,b,w in SAY if a<=t<b),TITLE))
        if k!=s.key: s.key=k; y,u,v=yuv(np.asarray(wall(t))); s.y[:336,:632]=y; c=lambda p:p.reshape(168,2,316,2).astype(np.uint16).sum((1,3))//4; s.u[:168,:316]=c(u); s.v[:168,:316]=c(v)
        q=t/1.0 if t<1 else (LONG-.4-t)/1.0 if t>LONG-1.4 else 1 # out of the navy at the start, and back into it at the end
        if q>=1: return s.y,s.u,s.v
        q=max(0,q); o=[]
        for p,n in zip((s.y,s.u,s.v),NAVY): z=(n+(p.astype(np.float32)-n)*q).astype(np.uint8); z[:p.shape[0]*336//720,p.shape[1]//2:]=n; o.append(z)
        return o
if __name__=='__main__':
    if sys.argv[1]=='stills':
        ts=[float(x) for x in sys.argv[2].split(',')]; ims=[]
        for t in ts: a=Image.new('RGB',(1280,720),rgb(C['navy'])); b=scene(t).resize((1280,720),Image.NEAREST); a.paste(b); a.paste(wall(t),(0,0)); ims.append(a.resize((640,360),Image.LANCZOS))
        n=2; s=Image.new('RGB',(n*650,((len(ims)+n-1)//n)*370),'white'); [s.paste(i,((k%n)*650,(k//n)*370)) for k,i in enumerate(ims)]; s.save(sys.argv[3] if len(sys.argv)>3 else 'stills.png'); print(s.size)
    else:
        out=sys.argv[2]; a,b=(float(sys.argv[3]),float(sys.argv[4])) if len(sys.argv)>4 else (0,LONG); f=Frame()
        p=subprocess.Popen([os.environ.get('X264','x264'),'--quiet','--no-progress','--demuxer','y4m','--profile','high','--level','4.0','--preset','faster','--crf','21','--vbv-maxrate','4000','--vbv-bufsize','8000','--colorprim','bt709','--transfer','bt709','--colormatrix','bt709','--range','tv','--no-cabac','--slice-max-mbs','40','--bframes','0','--ref','1','--weightp','0','--keyint','90','--min-keyint','90','--no-scenecut','--aud','--no-deblock','-o',out,'-'],stdin=subprocess.PIPE)
        p.stdin.write(b'YUV4MPEG2 W1280 H720 F30:1 Ip A1:1 C420jpeg\n'); n0,n1=int(a*10),int(b*10)
        for n in range(n0,n1):
            y,u,v=f.at(n/10); buf=b'FRAME\n'+y.tobytes()+u.tobytes()+v.tobytes(); p.stdin.write(buf*3)
            if n%600==0: print(n//10,flush=True)
        p.stdin.close(); print('done',p.wait())
