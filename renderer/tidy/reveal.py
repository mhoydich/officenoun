"""somebody said yes, so the cloth comes off theirs.   python3 reveal.py <name as it is on their page> [look]
it won't make a film for anybody who isn't in yes.json, because the film says they said yes. "look" draws a few frames to check, and they say it's only pretend."""
import sys,os,math,json,subprocess,wave
os.environ.pop('CLOTH',None); sys.path.insert(0,'/home/claude/art/tidy')
import tidy as T, numpy as np, cv2
from tidy import W,H,FPS,AX,AY,AW,AH,FLOOR,GOLD,CREAM,POSE,blit,layer,put,ramp,ease
WHO=sys.argv[1]; P=json.load(open('/tmp/oo2/data/by.json'))['people']; me=next(p for p in P if p['name']==WHO or p['slug']==WHO); BY={p['slug']:p for p in json.load(open('/tmp/oo2/data/pieces.json'))['pieces']}; mine=[BY[s] for s in me['pieces']]
SAID={y['slug'] for y in json.load(open('/home/claude/station/renderer/tidy/yes.json'))['yes']}; PRETEND=me['slug'] not in SAID
if PRETEND and sys.argv[2:3]!=['look']: raise SystemExit(me['name']+" hasn't said yes yet, so there isn't a film to make")
IDX={p['c']+'|'+p['t']:i for i,p in enumerate(T.P['pieces'])}; ids=[IDX[p['c']+'|'+p['t']] for p in mine]; n=len(ids); END=8.6 if n<8 else 9.6; PULL=1.45; LAMP=2.55 if n<8 else 3.2
# ---- as big as they'll go, in rows ----
def cut(s,longest):
    rows=[[]]; x=0
    for q in s:
        if x+q[0]>longest+.01 and rows[-1]: rows.append([]); x=0
        rows[-1].append(q); x+=q[0]
    return rows
def places(sizes,w,h,gap):
    best=None
    for k in range(1,len(sizes)+1):
        lo,hi=max(s[0] for s in sizes),sum(s[0] for s in sizes)
        for _ in range(40): m=(lo+hi)/2; lo,hi=(lo,m) if len(cut(sizes,m))<=k else (m,hi)
        rows=cut(sizes,hi); r=len(rows); K=min(min((w-gap*(len(q)-1))/sum(s[0] for s in q) for q in rows),(h-gap*(r-1))/(100*r))
        if best is None or K>best[0]: best=(K,rows)
    K,rows=best; out=[]; y=AY+(h-(len(rows)*100*K+gap*(len(rows)-1)))/2
    for q in rows:
        x=AX+(w-(sum(s[0] for s in q)*K+gap*(len(q)-1)))/2
        for a,b in q: out.append((x+a*K/2,y+b*K/2,a*K,b*K)); x+=a*K+gap
        y+=100*K+gap
    return out
EDGE=16 if n<3 else 11 if n<8 else 7; SP=places([T.P['sizes'][i] for i in ids],AW-2*EDGE,AH-40,EDGE*2+(34 if n<8 else 18)); SP=[(x+EDGE,y+30,w,h) for x,y,w,h in SP]
WOOD=[np.full((4,4,3),c,np.uint8) for c in((34,25,20),(92,70,50),(212,176,110))]; BRASS=np.full((4,4,3),(196,158,84),np.uint8)
name=lambda s,z,m: s if T.width(s,z,7)<=m else name(s[:-2].rstrip()+'…' if not s.endswith('…') else s[:-3].rstrip()+'…',z,m)
def setup():
    global TEX,MOV,DIM,LIT,SHEET,SAY,OWL
    TEX=[T.still(i) for i in ids]; MOV=[big(i) for i in ids]; DIM,LIT=T.room(); SHEET=[]
    for q,(i,(x,y,w,h)) in enumerate(zip(ids,SP)):
        k=min(1.,760/max(w,h)); r=np.random.default_rng(40+i); SHEET.append(T.cloth(max(8,round((w+2*EDGE)*k)),max(8,round((h+2*EDGE)*k*1.03)),i,[(r.uniform(.35,.65),r.uniform(.3,.55),.2,.2,2.4)],0.,True))
    z=84
    while T.width(me['name'],z,7)>990 and z>44: z-=2
    url='officenoun.xyz/by/'+me['slug']; u=58
    while T.width(url,u,7)>655: u-=1
    count='one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(); a=T.P['pieces'][ids[0]]['name']
    SAY=[(-1,END-2.65,layer([(me['name'],44,150,z,7,CREAM),('said yes. (pretend)' if PRETEND else 'said yes.',44,242,84,7,CREAM)])),(END-2.45,99,layer([("so the cloth's off.",44,210,84,7,CREAM)])),
         (LAMP+.35,END-2.65,layer([(name(a,52,650) if n==1 else 'both of them.' if n==2 else f'all {count[n-1] if n<=20 else n} of them.',372,1688,52,7,CREAM),('by '+name(me['name'],38,560),372,1742,38,5,GOLD)])),(END-2.45,99,layer([(url,372,1712,u,7,CREAM)]))]
    OWL={k:np.kron(v,np.ones((2,2,1),np.uint8)) for k,v in POSE.items()}
def big(i):
    """the moving ones, as sharp as they'll be seen"""
    p=T.P['pieces'][i]
    if not p['moves']: return None
    a='/home/claude/art/mov/'+(p['c'][3:11]+'-'+p['t'][:12]).lower()+'.a'; src=T.ART.get((p['c'],p['t']),{}).get('src',''); v='/tmp/oo2/public/live/walls/'+src; f=v if src.endswith('.mp4') and os.path.exists(v) else a if os.path.exists(a) else None
    if not f: return None
    x,y,w,h=SP[ids.index(i)]; k=min(1.,800/max(w,h)); w,h=max(2,round(w*k/2)*2),max(2,round(h*k/2)*2); q=T.S[i]; small=T.TEXSIZE.get(i,999)<420 if hasattr(T,'TEXSIZE') else False
    r=subprocess.run(['ffmpeg','-v','error','-stream_loop','-1','-i',f,'-t',str(END),'-vf',f'fps={FPS},scale={w}:{h}:flags=lanczos','-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True); m=len(r.stdout)//(w*h*3)
    if m<2: r=subprocess.run(['ffmpeg','-v','error','-i',f,'-t',str(END),'-vf',f'fps={FPS},scale={w}:{h}:flags=lanczos','-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True); m=len(r.stdout)//(w*h*3)
    return np.frombuffer(r.stdout[:m*w*h*3],np.uint8).reshape(m,h,w,3) if m>1 else None
def paste(f,a,x,y,al=1.):
    """a see-through picture, wherever it lands"""
    h,w=a.shape[:2]; x0,y0,x1,y1=max(0,x),max(0,y),min(W,x+w),min(H,y+h)
    if x1<=x0 or y1<=y0: return
    r=f[y0:y1,x0:x1]; q=a[y0-y:y1-y,x0-x:x1-x]; k=q[...,3:].astype(np.float32)*(al/255); r[:]=(r*(1-k)+q[...,:3]*k).astype(np.uint8)
order=sorted(range(n),key=lambda q:SP[q][0]*.6+SP[q][1]); WAIT={q:(j*(.09 if n<8 else .055)) for j,q in enumerate(order)}
def drop(f,q,t):
    """held up by nothing, it goes: it slides, it gathers on the floor, and it stays there"""
    x,y,w,h=SP[q]; w+=2*EDGE; h=h*1.03+2*EDGE; u=t-PULL-WAIT[q]; a=SHEET[q]; tug=ramp(u,-.28,-.05); top=y-(h/1.03)/2-4; base=1900+10*((q*7)%5)/5
    if u<=0: s=1+.018*tug; g=cv2.resize(a,(round(w),round(h*s)),interpolation=cv2.INTER_LINEAR); paste(f,g,round(x-w/2),round(top+6*tug)); return
    y0=top+6+.5*4300*u*u; left=min(h*1.018,base-y0); flat=max(30.,min(88.,h*.10)); done=left<=flat
    if done: left=flat; y0=base-flat
    k=ramp(left,h,flat); wide=w*(1+.10*k); g=cv2.resize(a,(max(4,round(wide)),max(4,round(left))),interpolation=cv2.INTER_AREA if left<h*.6 else cv2.INTER_LINEAR); H_,W_=g.shape[:2]; pad=26; v=np.linspace(0,1,H_,dtype=np.float32)[:,None]; amp=17*min(1,u*5)*(1-.55*k)
    X,Y=np.meshgrid(np.arange(W_+2*pad,dtype=np.float32)-pad,np.arange(H_,dtype=np.float32)); X=X+amp*np.sin(v*7+min(u,.7)*15+q)*(1-.3*k); xx=(np.arange(W_+2*pad,dtype=np.float32)-pad)/W_; hump=((1-np.clip(1-np.abs(xx*2-1),0,1)**.5)*.72+.13*(1+np.sin(xx*21+q*2))+.07*(1+np.sin(xx*47+q)))*flat*k; Y=Y-hump[None]
    g=cv2.remap(g,X,Y,cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT,borderValue=(0,0,0,0)); g[...,:3]=(g[...,:3]*(1-.16*k)).astype(np.uint8); paste(f,g,round(x-wide/2)-pad,round(y0))
def owl(t):
    lo=min(SP[order[0]][0]-SP[order[0]][2]/2-EDGE,300); x=192; y=1812; hop=lambda t0,h=40,d=.4: h*math.sin((t-t0)/d*math.pi) if t0<=t<t0+d else 0
    y-=hop(PULL-.42,64,.42)+hop(LAMP,30,.34)+hop(END-2.4,34,.4); m=int(t*30)+40; blink=m%131<4 or 9<=m%131<12; return x,y-(2 if m%64<32 else 0),(blink,0)
def draw(t):
    v=0. if t<LAMP else 1. if t<LAMP+.06 else .2 if t<LAMP+.14 else min(1.,.5+(t-LAMP-.14)*3.2); f=np.ascontiguousarray(cv2.addWeighted(LIT,v,DIM,1-v,0)); b=.40+.60*v
    for q,(x,y,w,h) in enumerate(SP):
        blit(f,None,x+6,y+16,w+2*EDGE,h+2*EDGE,0,.42,26); blit(f,WOOD[0],x,y,w+2*EDGE,h+2*EDGE)
        if n<8: blit(f,WOOD[1],x,y,w+2*EDGE-4,h+2*EDGE-4); blit(f,WOOD[0],x,y,w+2*EDGE-9,h+2*EDGE-9)
        blit(f,WOOD[2],x,y,w+6,h+6)
        a=MOV[q][min(len(MOV[q])-1,int(t*FPS))] if MOV[q] is not None and len(MOV[q])>=END*FPS-2 else MOV[q][int(t*FPS)%len(MOV[q])] if MOV[q] is not None else TEX[q][0] if max(w,h)>430 or len(TEX[q])<2 else TEX[q][min(len(TEX[q])-1,1 if TEX[q][0].shape[0]>=2*h else 0)]
        a=np.ascontiguousarray(a); blit(f,a,x,y,w,h); 
        if b<1: blit(f,None,x,y,w+2*EDGE,h+2*EDGE,0,1-b,1.)
        if n<8: lw=min(210,w*.5); blit(f,BRASS,x,y-h/2-EDGE-26,lw,12); 
        if n<8 and v>0: blit(f,np.full((4,4,3),(255,236,180),np.uint8),x,y-h/2-EDGE-19,lw-10,3,0,v)
    ox,oy,k=owl(t); p=OWL[k]; s=256; X,Y=int(ox-s/2),int(oy-s); sh=f[1778:1800,int(ox)-92:int(ox)+92]; sh[:]=(sh*.72).astype(np.uint8)
    r=f[Y:Y+s,X:X+s]; m=p[...,3]>0; r[m]=p[...,:3][m]
    for q in sorted(range(n),key=lambda q:SP[q][1]): drop(f,q,t)
    for t0,t1,l in SAY: put(f,l,ramp(t,t0,t0+.18)*(1-ramp(t,t1-.16,t1)),10*(1-ramp(t,t0,t0+.2)))
    return f
def sound(out):
    from sound import tone,add,SR,TUNE; from scipy.signal import fftconvolve,butter,sosfilt
    N=int(END*SR); dry=np.zeros((2,N)); fx=np.zeros((2,N)); r=np.random.default_rng(5); band=lambda d,lo,hi: sosfilt(butter(2,[lo,hi],'band',fs=SR,output='sos'),r.normal(0,1,int(d*SR)))
    def click(at,g=.3): k=int(.03*SR); t=np.arange(k)/SR; add(fx,at,(r.normal(0,1,k)*np.exp(-420*t)+.7*np.sin(2*np.pi*2300*t)*np.exp(-260*t)),g)
    for a,m in((.1,60),(.55,64),(1.0,67)): add(dry,a,tone(m,1.2,'pluck'),.14)
    k=int(.12*SR); t=np.arange(k)/SR; add(fx,PULL-.2,np.sin(2*np.pi*(300+900*t/.12)*t)*np.exp(-22*t)*np.minimum(1,t/.01),.10)
    for q in range(n):
        d=.62; k=int(d*SR); t=np.arange(k)/k; g=.34/max(1,n**.55); add(fx,PULL+WAIT[q],band(d,500,3800)*np.sin(np.pi*t)**1.3*(1-.4*t),g,(SP[q][0]/W*2-1)*.6); k=int(.3*SR); t=np.arange(k)/SR; add(fx,PULL+WAIT[q]+.56,(np.sin(2*np.pi*(90*np.exp(-20*t)+45)*t)+.5*band(.3,200,1200))*np.exp(-22*t),.34/max(1,n**.55))
    click(LAMP,.34); kind=mine[0]['kind']; ins,ch,mel=TUNE[kind]; z=LAMP+.1; B=.42
    for c in range(3):
        at=z+c*4*B
        if at>END-1.4: break
        ns=ch[c%len(ch)]; add(dry,at,tone(ns[0],2.4,'bass'),.24)
        for j,m in enumerate(ns[1:]): add(dry,at+.02*j,tone(m,2.2,'felt'),.07,-.4+.27*j)
    for b,m in mel:
        at=z+b*B*.9
        if at<END-1.: add(dry,at,tone(m,1.8,ins),.17,.1*math.sin(b))
    for j,m in enumerate((60,64,67,72,76)): add(dry,END-1.25+.05*j,tone(m if kind!='skeleton' else m-(1 if m in(64,76) else 0),2.,'box' if j>2 else 'felt'),.10,-.4+.2*j)
    k=int(1.3*SR); t=np.arange(k)/SR; wet=np.zeros_like(dry)
    for c in(0,1): ir=r.normal(0,1,k)*np.exp(-5*t); ir=np.convolve(ir,np.ones(7)/7,'same'); ir/=np.sqrt((ir**2).sum()); wet[c]=fftconvolve(dry[c]+.5*fx[c],ir)[:N]
    o=dry*.9+fx+wet*.2; e=int(.7*SR); o[:,-e:]*=np.linspace(1,0,e)**1.3; o=np.tanh(o*1.3)/1.3; o*=.62/np.abs(o).max(); w=wave.open(out,'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(o.T,-1,1)*32767).astype('<i2').tobytes()); w.close()
if __name__=='__main__':
    setup()
    if sys.argv[2:3]==['look']:
        got=[cv2.resize(draw(t),(432,768),interpolation=cv2.INTER_AREA) for t in(.6,1.3,PULL+.22,PULL+.42,LAMP+1.2,END-.6)]; cv2.imwrite('/tmp/tw/reveal.jpg',cv2.cvtColor(np.hstack(got),cv2.COLOR_RGB2BGR),[1,88])
    else:
        os.makedirs(T.HERE+'yes',exist_ok=True); o=T.HERE+'yes/'+me['slug']; sound(o+'.wav')
        p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-i',o+'.wav','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-preset','medium','-crf','21','-profile:v','high','-g','60','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','160k','-ar','48000','-movflags','+faststart','-shortest',o+'.part.mp4'],stdin=subprocess.PIPE)
        for q in range(int(END*FPS)): p.stdin.write(draw(q/FPS).tobytes())
        p.stdin.close(); assert p.wait()==0; os.rename(o+'.part.mp4',o+'.mp4'); os.remove(o+'.wav'); print(o+'.mp4',os.path.getsize(o+'.mp4')//1000,'kB',END,'s')
