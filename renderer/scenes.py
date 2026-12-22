from base import *
import subprocess

def rgba(k): return cv2.imread(f'pl/{k}.png',cv2.IMREAD_UNCHANGED)
def solid(k): return rgba(k)[:,:,:3].copy()
class Over:
    """a lettering plate, trimmed, ready to lay over a frame"""
    def __init__(s,k,x=0,y=0):
        a=rgba(k) if isinstance(k,str) else k;ys,xs=np.where(a[:,:,3]>0);s.y0,s.x0=ys.min(),xs.min();a=a[s.y0:ys.max()+1,s.x0:xs.max()+1];s.y0+=y;s.x0+=x
        s.h,s.w=a.shape[:2];s.a=a[:,:,3:].astype(np.uint16);s.c=a[:,:,:3].astype(np.uint16)
    def on(s,im,k=256,dx=0,dy=0):
        x0,y0=s.x0+dx,s.y0+dy;x1,y1=x0+s.w,y0+s.h;a0,b0=max(0,-x0),max(0,-y0);x0,y0=max(0,x0),max(0,y0);x1,y1=min(W,x1),min(H,y1)
        if x1<=x0 or y1<=y0 or k<=0:return
        a=s.a[b0:b0+y1-y0,a0:a0+x1-x0];c=s.c[b0:b0+y1-y0,a0:a0+x1-x0];r=im[y0:y1,x0:x1]
        if k<256:a=(a*k)>>8
        r[:]=((r*(255-a)+c*a+127)//255).astype(np.uint8)
def rect(im,k,c,g=0): x0,y0,x1,y1=BOX[k];cv2.rectangle(im,(x0-g,y0-g),(x1+g,y1+g),c,-1)
def paint(im,lit,on,off):
    for k in range(1000):rect(im,k,on if k in lit else off)
    return im
ease=lambda p:p*p*(3-2*p)
mix=lambda a,b,p:tuple(int(x+(y-x)*p) for x,y in zip(a,b))
# ---- the long nap
def nap():
    off=bgr('#1a2653');few=set(ORDER[:9]);dark=paint(solid('napsky'),few,bgr('#c9a94f'),off)
    day=paint(solid('sunset'),LITSET,bgr(LIT),bgr(BLUE));plain=day;dates=[Over(f'd{i}') for i in range(39)];z=Over('zzz');lights=Over('t_lights')
    order=sorted(LITSET-few,key=lambda k:(-BOX[k][1],BOX[k][0]))
    def f(i):
        t=i/FPS
        if t<19.2:
            im=dark.copy();dates[min(37,max(0,int((t-2.4)/16.8*38)))].on(im)
            for q in range(3):
                a=(t*.55+q/3)%1;z.on(im,int(200*math.sin(math.pi*a)),int(900+46*a+8*math.sin(6*a)),int(66-62*a))
            return im
        p=min(1,(t-19.2)/2.6);im=dark.copy();m=int(len(order)*p)
        for k in order[:m]:rect(im,k,bgr(LIT))
        for k in order[max(0,m-26):m]:rect(im,k,(255,255,255),1)
        s=ease(max(0,min(1,(t-21.6)/2.1)))
        if s>0:im=cv2.addWeighted(im,1-s,plain,s,0)
        dates[38].on(im,int(256*max(0,min(1,(21.7-t)/.5))));lights.on(im,int(256*max(0,min(1,(t-22.5)/.8))));return im
    return f,24
# ---- the lights
def lights():
    base=paint(solid('sunset'),LITSET,bgr(LIT),bgr(BLUE));Over('t_lights').on(base);ev={}
    for s in range(480):
        for v,k,m in song(s):
            a=int(round(when(s)*FPS))
            for j in range(9):ev.setdefault(a+j,[]).append((k,j,v))
    hi=bgr('#6b97d8')
    def f(i):
        im=base.copy();fl=min(14,int(i/FPS/4.8))
        for a,c in floors(fl):
            for k in range(a,a+c):
                if k not in LITSET:rect(im,k,hi)
        for k,j,v in sorted(ev.get(i,[]),key=lambda e:-e[1]):
            g=round(6*(1-j/9));rect(im,k,(255,255,255) if j<3 else bgr(CREAM),g);rect(im,k,bgr(CORAL) if v!='hat' else (255,255,255))
        return im
    return f,72
# ---- the hallway
def hall():
    wall=solid('wall');pl=[Over(f'n{j}',0,574) for j in range(len(STAFF))];sp=[]
    for e in STAFF:
        a=np.frombuffer(base64.b64decode(e['px']),np.uint8).reshape(32,32,4);a=np.dstack([a[:,:,2],a[:,:,1],a[:,:,0],a[:,:,3]]);sp.append(cv2.resize(a,(256,256),interpolation=cv2.INTER_NEAREST))
    def f(i):
        t=i/FPS;im=wall.copy()
        for j in range(-4,26):
            x=int(round(640+(t-2.4*(j+1))*120))-128
            if x<=-256 or x>=W:continue
            a=sp[j%len(sp)];y=304-int(round(abs(math.sin(math.pi*(t/.6+j*.5)))*14));x0,x1=max(0,x),min(W,x+256);c=a[:,x0-x:x1-x];m=c[:,:,3]>0;im[y:y+256,x0:x1][m]=c[:,:,:3][m]
        im[560:568]=bgr(CORAL);im[568:]=bgr(INK);j=int(math.floor((t+.9)/2.4))-1;pl[j%len(pl)].on(im);return im
    return f,48
# ---- the 13th floor
def thirteen():
    bg=np.full((H,W,3),(20,14,11),np.uint8);led=Over('led',16,196);led2=Over('led',1044,196)
    P=[cv2.resize(cv2.imread(f'../public/13/floor13-{k:02d}.png'),(720,720),interpolation=cv2.INTER_AREA) for k in range(1,14)]
    dim={0:(.9,1.18),3:(.9,1.0,1.18),7:(1.0,1.18),11:(.9,),12:(2.4,3.0,3.3)}
    def f(i):
        t=i/FPS;im=bg.copy()
        if t<6:
            led.on(im,int(256*min(1,t/3)*(1 if int(t*9)%7 else .4)));c=int(70*min(1,max(0,(t-2)/3)));x=640;cv2.rectangle(im,(x-3,0),(x+3,H),(c,c//2,c//2),-1);return im
        k=min(12,int((t-6)/6));u=(t-6)-k*6;p=P[k];a=min(1,u/.5,(6-u)/.4 if k<12 else 1);g=max(0,a)
        for z in dim.get(k,()):
            if z<=u<z+.09:g*=.35
        im[:,280:1000]=p if g>=1 else (p*g).astype(np.uint8)
        led.on(im,256 if (i//3)%23 else 120);return im
    return f,84
# ---- the credits
def credits():
    names=rgba('names');SH=names.shape[0];strip=np.full((SH+240,W,3),bgr(INK),np.uint8);a=names[:,:,3:].astype(np.uint16);strip[:SH]=((strip[:SH]*(255-a)+names[:,:,:3].astype(np.uint16)*a)//255).astype(np.uint8)
    from folk import spr
    for i,h in enumerate(FOLK):
        q=cv2.resize(spr(h),(64,64),interpolation=cv2.INTER_NEAREST);x,y=40+(i%4)*304,(i//4)*84+8;m=q[:,:,3]>0;strip[y:y+64,x:x+64][m]=q[:,:,:3][m]
    you=Over('you');yy=SH+90;hold=int((610+yy-300)/4)
    def f(i):
        o=min(i,hold)*4-610;im=np.full((H,W,3),bgr(INK),np.uint8);a0=max(0,o);b0=max(0,-o);h=min(H-b0,strip.shape[0]-a0)
        if h>0:im[b0:b0+h]=strip[a0:a0+h]
        you.on(im,256,0,yy-o);return im
    print('names end at',hold/30);return f,60
# ---- the rest of the building
def upstairs():
    room=[solid(f'u{i}') for i in range(7)];strip=np.vstack(room);who=[Over(f'un{i}') for i in range(7)];stops=[7.2+4.8*k for k in range(6)]
    def f(i):
        t=i/FPS;y=int(round(720*(6-sum(ease(max(0,min(1,(t-a)/.95))) for a in stops))));im=strip[y:y+720].copy()
        for k in range(7):
            if -720<k*720-y<720:
                hop=0 if k==2 else int(round(13*abs(math.sin(math.pi*t/.6))));lay=np.zeros((0,));who[k].on(im,256,0,k*720-y-hop) if k*720-y-hop+600<=720 else who[k].on(im,256,0,k*720-y)
        # keep the floor slabs in front of anybody mid-hop
        return im
    return f,36
# ---- after hours
def late():
    sky=solid('nightsky');fg=rgba('nightfg');mask=fg[:,:,3]>127;tow=fg[:,:,:3].copy();paint(tow,LITSET,bgr('#ffd873'),bgr('#263a80'));box=np.zeros((H,W),np.uint8)
    for k in range(1000):x0,y0,x1,y1=BOX[k];box[y0:y1+1,x0:x1+1]=1
    mask=mask|(box>0);txt=Over('t_late');bye=Over('t_bye');ev={}
    for s in range(14*32):
        c=s%32
        for v,k,m in song(s):
            if (v=='mallet' and s%2==0) or (v=='bell' and s%4==1):
                a=int(round(s*STEP*FPS))
                for j in range(20):ev.setdefault(a+j,[]).append((k,j))
    pits=((-52,-50,34),(58,-6,24),(-20,66,27),(48,-84,13),(-92,24,12));ys,xs=np.where(mask);y0,x0=ys.min(),xs.min();mk=mask[y0:,x0:];tw=tow[y0:,x0:]
    def f(i):
        t=i/FPS;p=ease(t/36);im=sky.copy();cx,cy=700-400*p,430-250*p;r=92;q=lambda v:int(round(v*16));cv2.circle(im,(q(cx),q(cy)),q(r),bgr(CREAM),-1,cv2.LINE_AA,4)
        for a,b,c in pits:cv2.circle(im,(q(cx+a*r/150),q(cy+b*r/150)),q(c*r/150),bgr('#ecd3a0'),-1,cv2.LINE_AA,4)
        v=im[y0:,x0:];v[mk]=tw[mk]
        for k,j in ev.get(i+36*FPS,[]):rect(im,k,mix((255,255,255),bgr('#ffd873'),j/20),2 if j<5 else 0)
        s=ease(max(0,min(1,(t-30)/.8)));txt.on(im,int(256*(1-s)));bye.on(im,int(256*s));return im
    return f,36
# ---- the lift between them
DOOR=None
def lift(fn,start,length):
    global DOOR
    if DOOR is None:DOOR=solid('doors')
    b0=start in(0,96,144,228,288,324);b1=(start+length)%T in(0,96,144,228,288,324);sg=Over(f's{start}') if b0 else None
    def f(i):
        t=i/FPS;p=None;s=0
        if b0 and t<2.1:p=0 if t<1.5 else ease((t-1.5)/.6);s=min(1,t/.2) if t<1.35 else max(0,1-(t-1.35)/.15)
        elif b1 and t>length-.6:p=1-ease((t-(length-.6))/.6)
        if p==0:im=DOOR.copy()
        else:
            im=fn(i)
            if p is not None:
                d=int(round(640*p));w=640-d
                if w>0:im[:,:w]=DOOR[:,d:640];im[:,640+d:]=DOOR[:,640:640+w]
        if s>0:sg.on(im,int(256*s))
        return im
    return f
ALL={'nap':(nap,0),'lights':(lights,24),'hall':(hall,96),'thirteen':(thirteen,144),'credits':(credits,228),'up':(upstairs,288),'late':(late,324)}
if __name__=='__main__':
    if sys.argv[1]=='check':
        shots=[('nap',(40,330,600,690)),('lights',(400,1500)),('hall',(50,500,1430)),('thirteen',(120,700,2400)),('credits',(30,300,1740)),('up',(150,226,500,640,800,960)),('late',(100,500,1000))];out=[]
        for k,fr in shots:
            fn,st=ALL[k];f,ln=fn();f=lift(f,st,ln);out+=[cv2.resize(f(i),(640,360),interpolation=cv2.INTER_AREA) for i in fr]
        while len(out)%4:out.append(np.zeros((360,640,3),np.uint8))
        cv2.imwrite('chk.jpg',np.vstack([np.hstack(out[i:i+4]) for i in range(0,len(out),4)]));sys.exit()
    import time
    for k in sys.argv[1:]:
        a=time.time();fn,st=ALL[k];f,ln=fn();f=lift(f,st,ln)
        p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r','30','-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv','-c:v','libx264','-profile:v','high','-level','4.0','-preset','veryfast','-crf','19','-maxrate','5M','-bufsize','10M','-bf','0','-g','90','-keyint_min','90','-sc_threshold','0','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',f'v/{k}.tmp.mp4'],stdin=subprocess.PIPE)
        for i in range(ln*FPS):p.stdin.write(f(i).tobytes())
        p.stdin.close();assert p.wait()==0;os.rename(f'v/{k}.tmp.mp4',f'v/{k}.mp4');print(k,ln*FPS,'frames',round(time.time()-a,1),'s',round(os.path.getsize(f'v/{k}.mp4')/1e6,1),'MB',flush=True)
