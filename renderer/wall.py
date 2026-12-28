import json,re,unicodedata,os,subprocess,sys
import numpy as np, cv2
from PIL import Image,ImageDraw,ImageFont,ImageFilter
from fontTools.ttLib import TTFont,TTCollection
Image.MAX_IMAGE_PIXELS=None
W,H,FPS=1280,720,30
L=json.load(open('list.json')); T=json.load(open('tokens.json')); A=json.load(open('artists.json')); LINES={(o['c'],o['t']):o for o in json.load(open('art-lines.json'))['lines']}
WL={(p['c'],p['t']):p for p in json.load(open('/tmp/pieces.json'))['pieces']}; BUY=json.load(open('buys.json'))
NOTES=json.load(open('notes-by-piece.json'))
from order import REELS,WAS
CJK='/usr/share/fonts/opentype/noto/NotoSansCJK-%s.ttc'; EMO='/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf'
FILES={5:['jost-latin-500.ttf','jost-latin-ext-500.ttf',CJK%'Regular'],7:['jost-latin-700.ttf','jost-latin-ext-700.ttf',CJK%'Bold']}
def cover(p):
    f=TTCollection(p).fonts[0] if p.endswith('.ttc') else TTFont(p); return set(f.getBestCmap())
COV={p:cover(p) for ps in FILES.values() for p in ps}; ECOV=set(TTFont(EMO).getBestCmap()); _f={}
def font(p,s):
    if (p,s) not in _f: _f[p,s]=ImageFont.truetype(p,s)
    return _f[p,s]
def clean(s):
    s=unicodedata.normalize('NFKC',s or ''); s=''.join(c for c in s if not ('\u0300'<=c<='\u036f') and c not in '░\u200b'); s=re.sub(r'\s+',' ',s).strip(); return re.sub(r'^(["“”])\s+',r'\1',s)
def runs(s,w):
    out=[]; i=0
    while i<len(s):
        c=s[i]; o=ord(c); k=None
        if o in(0x200d,0xfe0f): k='E' if out and out[-1][0]=='E' else 'skip'
        elif o in ECOV and (o>0x2190) and not any(o in COV[p] for p in FILES[w][:2]): k='E'
        elif i+1<len(s) and ord(s[i+1]) in(0xfe0f,0x20e3) and o in ECOV: k='E'
        elif o==0x20e3: k='E'
        else: k=next((p for p in FILES[w] if o in COV[p]),None)
        if k and k!='skip':
            if out and out[-1][0]==k: out[-1][1]+=c
            else: out.append([k,c])
        i+=1
    return out
def draw_text(im,x,y,s,size,w=5,fill=(255,255,255),dry=False):
    """y is the baseline. returns the width."""
    d=ImageDraw.Draw(im) if im is not None else None; X=x
    for k,t in runs(s,w):
        if k=='E':
            f=font(EMO,109); wd=int(f.getlength(t)); sc=size*1.0/109*1.02
            if not dry:
                g=Image.new('RGBA',(max(1,wd+20),140),(0,0,0,0)); ImageDraw.Draw(g).text((0,0),t,font=f,embedded_color=True); b=g.getbbox()
                if b: g=g.crop((0,0,wd,128)); g=g.resize((max(1,int(wd*sc)),max(1,int(128*sc))),Image.LANCZOS); im.paste(g,(int(X),int(y-size*.93)),g)
            X+=wd*sc
        else:
            f=font(k,size if not k.endswith('ttc') else int(size*.94))
            if not dry: d.text((X,y),t,font=f,fill=fill,anchor='ls')
            X+=f.getlength(t)
    return X-x
def width(s,size,w=5): return draw_text(None,0,0,s,size,w,dry=True)
def wrap(s,size,w,maxw,most=3):
    out=[]; cur=''
    toks=re.findall(r'[\u3000-\u9fff\uac00-\ud7af\uff00-\uffef]|[^\s\u3000-\u9fff\uac00-\ud7af\uff00-\uffef]+|\s+',s)
    for t in toks:
        if width(cur+t,size,w)<=maxw or not cur.strip(): cur+=t
        else: out.append(cur.strip()); cur=t.lstrip()
    if cur.strip(): out.append(cur.strip())
    if len(out)>most:
        out=out[:most]; 
        while width(out[-1]+'…',size,w)>maxw: out[-1]=out[-1][:-1].rstrip()
        out[-1]+='…'
    return out
def cut(s,size,w,maxw):
    if width(s,size,w)<=maxw: return s
    while s and width(s+'…',size,w)>maxw: s=s[:-1].rstrip()
    return s+'…'
WALL={'frog':(38,78,64),'cat':(66,48,92),'skeleton':(104,44,72),'dozen':(120,68,36),'animal':(28,78,92),'place':(34,52,88),'thing':(74,58,48),'present':(126,48,48)}
KIND={'frog':('frog',17),'cat':('cat',16),'skeleton':('skeleton',12),'dozen':('one of the dozen',11),'animal':('not a cat,',20),'place':('place',18),'thing':('odd thing',28),'present':('present',8)}
CREAM=(255,240,214); INK=(27,30,46); SUN=(255,190,60)
rng=np.random.default_rng(5); GRAIN=cv2.GaussianBlur(rng.normal(0,1,(H//2,W//2)).astype(np.float32),(0,0),1.2); GRAIN=cv2.resize(GRAIN,(W,H))[...,None]*3.0
FY=584
def floor(img):
    h=H-FY; y=np.linspace(0,1,h)[:,None,None]; base=np.array([40,27,22],np.float32)*(1-.45*y); f=np.repeat(base,W,1)
    for k in range(1,5):
        yy=int(h*(k/5)**1.35); f[max(0,yy-1):yy+1]*=.72
    f+=GRAIN[FY:]*.8; img[FY:]=f; img[FY-10:FY]=img[FY-10:FY]*.55+np.array([24,18,18])*.45; img[FY-12:FY-10]*=1.25
def glow(cx,cy,rx,ry):
    y,x=np.mgrid[0:H//4,0:W//4].astype(np.float32); d=((x*4-cx)/rx)**2+((y*4-cy)/ry)**2; g=np.exp(-d*1.25); return cv2.resize(g,(W,H),interpolation=cv2.INTER_CUBIC)[...,None]
def art_first(i):
    x=L[i]
    if x['k'].startswith('solana'): im=Image.open('/tmp/'+x['b'])
    elif x['name'].startswith('Bluetail'):
        w=WL[tuple(x['k'].split('|'))]; q='/tmp/'+os.path.basename(w['pic'])
        if not os.path.exists(q): subprocess.run(f"cd /home/claude/officenoun && git show origin/main:$(git ls-tree -r --name-only origin/main public/wall | grep {os.path.basename(w['pic'])}) > {q}",shell=True,check=True)
        im=Image.open(q)
    else:
        im=None
        for e in('.d','.t'):
            p='img/'+x['b']+e
            if os.path.exists(p):
                try: im=Image.open(p); im.seek(0); im.load(); break
                except Exception: im=None
        if im is None: raise SystemExit('no picture '+x['name'])
    im=im.convert('RGBA'); bg=Image.new('RGBA',im.size,(255,255,255,255)); bg.alpha_composite(im); return bg.convert('RGB')
MW,MH=640,452; CX,CY=402,300
def fit(w,h):
    k=min(MW/w,MH/h); return max(2,int(round(w*k/2))*2),max(2,int(round(h*k/2))*2)
def handle(who):
    t=(who or {}).get('twitter') or ''; m=re.search(r'(?:x|twitter)\.com/@?([A-Za-z0-9_]{2,15})',t); return '@'+m.group(1) if m else ''
BYFIX={'signed Kuan':'Kuan','?':''}
def maker(i):
    x=L[i]; k=tuple(x['k'].split('|')); n=NOTES.get('|'.join(k)) or {}
    v=T.get(x['k']) or {}; c=[y['creator_address'] for y in v.get('creators') or []]; who=(A.get(c[0]) or {}).get('who') if c else {}
    name={'frog':'drawn by lucas','skeleton':'John Karel','dozen':'Tez Dozen'}.get(LINES[k]['kind']) or (WL.get(k) or {}).get('by') or (who or {}).get('alias') or ''
    name=clean(BYFIX.get(name,name)); h=handle(who)
    if not name and not n.get('name') and c: name,h=c[0][:6]+'…'+c[0][-4:],'signed with a wallet, no name given'
    if n.get('name'): name,h=clean(n['name']),'  '.join('@'+x for x in n['x'])     # the lead checked every one of these on december 27
    if LINES[k]['kind']=='frog': name='drawn by '+name     # the froggos project put them out. lucas did the drawings, and he told us so himself on december 27
    return name,h
def when(i):
    x=L[i]; b=BUY.get(x['k']); d=(b[-1][0] if b else (WL.get(tuple(x['k'].split('|'))) or {}).get('at') or '')[:10]
    import datetime; return datetime.date.fromisoformat(d).strftime('%b %-d').lower() if d else ''
def NEWER(i):
    """what to call the other recent piece on the card. on a dozen cards the one we own is the newest they've made"""
    k=L[i]['k']; v=T.get(k) or {}; c=[y['creator_address'] for y in v.get('creators') or []]; a=(A.get(c[0]) if c else None) or {}; n=(a.get('new') or [{}])[0]
    if n and f"{n.get('fa_contract')}|{n.get('token_id')}"==k: return 'the one before this'
    if (n.get('timestamp') or 'x')[:10]==(v.get('timestamp') or 'y')[:10]: return 'another one'
    return 'something newer'
def GIFT(i): return (NOTES.get(L[i]['k']) or {}).get('how')=='gift'
_n={}
def nth(i):
    if not _n:
        c={}
        for r in REELS:
            for j in (WAS.get(j,j) for j in r): k=LINES[tuple(L[j]['k'].split('|'))]['kind']; c[k]=c.get(k,0)+1; _n[j]=c[k]
    return _n[i]
URL=None
def url(f):
    global URL
    if URL is None:
        im=Image.new('RGBA',(300,40),(0,0,0,0)); w=width('officenoun.xyz/wall',21,5); draw_text(im,300-int(w)-2,28,'officenoun.xyz/wall',21,5,CREAM+(255,)); URL=np.asarray(im).astype(np.float32)
    put_rgba(f,URL,W-300-38,22,.55)
GUARD=json.load(open('guard.json'))
def guard(sc=4):
    g=np.zeros((32,32,4),np.uint8)
    for j in range(32):
        for i in range(32):
            c=GUARD[j*32+i]
            if c: c=c.lstrip('#'); g[j,i]=[int(c[0:2],16),int(c[2:4],16),int(c[4:6],16),255]
    return np.kron(g,np.ones((sc,sc,1),np.uint8))
G=guard()
def label(i):
    """the card, drawn twice: before and after the second half is on it"""
    o=LINES[tuple(L[i]['k'].split('|'))]; x=L[i]; name=clean(x['name']); name={'fluctuation':name}.get(name,name)
    if name.startswith('ƒ') or 'luctuati' in name.lower(): name='fluctuation in latitudes'
    name=re.sub(r'\s*\((1998-;[^)]*)\)','',name); name=re.sub(r'\s*[\|｜]\s*',' ',name); who,h=maker(i); cw=428; pad=26; iw=cw-2*pad
    size=40; ls=wrap(name,size,7,iw,3)
    if len(ls)>2: size=32; ls=wrap(name,size,7,iw,3)
    while max(width(l,size,7) for l in ls)>iw and size>20: size-=1
    y=pad+size; rows=[]
    for l in ls: rows.append((l,y,size,7,INK)); y+=int(size*1.14)
    y+=6
    if who:
        s=28
        while width(who,s,5)>iw and s>20: s-=1
        rows.append((cut(who,s,5,iw),y,s,5,INK)); y+=35
    if h: rows.append((h,y,25,5,(178,68,38)) if h[0]=='@' else (h,y-4,20,5,(112,96,80))); y+=32
    top=y; y+=2; more=[]; more.append(('rule',y-8)); y+=24
    def fact(a,b):
        nonlocal y
        more.append((a,y,19,5,(112,96,80))); y+=27; more.append((cut(b,24,5,iw),y,24,5,INK)); y+=36
    k=o['kind']
    if x.get('set'): fact('the set',x['set'])
    elif k=='frog': fact('the set','850 froggos, one of each')
    elif k=='skeleton': fact('the set','37,807 skeletons, one of each')
    elif k=='dozen': fact('the set','3,360 of them, on 12 teams')
    else:
        for a,key in(('their first piece on tezos','first'),(NEWER(i),'new')):
            z=o.get(key)
            if z and clean(z['name']) and clean(z['name']).lower()!=clean(x['name']).lower(): fact(f"{a}, {z['when']}",clean(z['name']))
    w=when(i); n,tot=KIND[k]
    more.append((f"here since {w}" if x['extra'] is True else f"{x['extra']}  ·  here since {w}",y,19,5,(112,96,80)) if x.get('extra') else (f"a present from the artist, {w}" if k=='present' else f"{n} {nth(i)} of {tot}" + (f"  ·  {'a present,' if GIFT(i) else 'here since'} {w}" if w else ''),y,19,5,(112,96,80))); y+=14
    full=y+8; out=[]
    for second in(False,True):
        im=Image.new('RGB',(cw,full),(250,241,222)); d=ImageDraw.Draw(im)
        for r in rows: draw_text(im,pad,r[1],r[0],r[2],r[3],r[4])
        if second:
            for r in more:
                if r[0]=='rule': d.line((pad,r[1],cw-pad,r[1]),fill=(216,200,172),width=2)
                else: draw_text(im,pad,r[1],r[0],r[2],r[3],r[4])
        out.append(np.asarray(im))
    return out
def caption(s,size=34):
    s=s.replace("'",'’')
    im=Image.new('RGBA',(1010,112),(0,0,0,0)); ls=wrap(s,size,5,1000,2)
    if len(ls)==2 and not ls[1].endswith('…'):
        ws=s.split(' '); best=min(range(1,len(ws)),key=lambda k:max(width(' '.join(ws[:k]),size,5),width(' '.join(ws[k:]),size,5))) if len(ws)>1 else 0
        if best: ls=[' '.join(ws[:best]),' '.join(ws[best:])]
    y=66 if len(ls)==1 else 44
    for l in ls: draw_text(im,2,y,l,size,5,CREAM+(255,)); y+=44
    a=np.asarray(im).astype(np.float32); return a
def scene(i):
    k=LINES[tuple(L[i]['k'].split('|'))]['kind']; a=art_first(i); w,h=fit(*a.size); col=np.array(WALL[k],np.float32)
    small=min(a.size)<420; a=np.asarray(a.resize((w,h),Image.NEAREST if small else Image.LANCZOS))
    x0,y0=CX-w//2,CY-h//2; fr=14
    wall=np.tile(col[None,None],(H,W,1)); wall+=GRAIN; 
    lit=wall*(.34+1.05*glow(CX,CY-30,520,400)+.30*glow(1010,280,330,330))+np.array([46,30,8],np.float32)*glow(CX,y0-30,360,240)
    dim=wall*.30+np.array([0,2,8],np.float32)
    for m in(lit,dim): floor(m)
    lit[FY:]*=(.8+.55*glow(CX,FY+10,420,120)[FY:]); dim[FY:]*=.62
    sh=np.zeros((H//4,W//4),np.float32); cv2.rectangle(sh,((x0-fr)//4+2,(y0-fr)//4+5),((x0+w+fr)//4+3,(y0+h+fr)//4+8),1,-1); sh=cv2.resize(cv2.GaussianBlur(sh,(0,0),5),(W,H))[...,None]
    lit*=1-.55*sh; dim*=1-.3*sh
    for m,b in((lit,1.),(dim,.34)):
        cv2.rectangle(m,(x0-fr,y0-fr),(x0+w+fr-1,y0+h+fr-1),tuple(float(v*b) for v in(34,25,20)),-1); cv2.rectangle(m,(x0-fr,y0-fr),(x0+w+fr-1,y0+h+fr-1),tuple(float(v*b) for v in(92,70,50)),2); cv2.rectangle(m,(x0-4,y0-4),(x0+w+3,y0+h+3),tuple(float(v*b) for v in(212,176,110)),2)
        m[y0:y0+h,x0:x0+w]=a*b
        lx=min(150,w//2); ly=y0-fr-20; cv2.rectangle(m,(CX-lx//2,ly),(CX+lx//2,ly+9),tuple(float(v*(b if b<1 else 1)) for v in(196,158,84)),-1); cv2.rectangle(m,(CX-3,ly-12),(CX+3,ly),tuple(float(v*b) for v in(150,120,64)),-1)
        if b==1.: cv2.rectangle(m,(CX-lx//2+4,ly+9),(CX+lx//2-5,ly+11),(255,236,180),-1)
    return dict(i=i,kind=k,lit=np.clip(lit,0,255).astype(np.uint8),dim=np.clip(dim,0,255).astype(np.uint8),box=(x0,y0,w,h),small=small,lab=label(i),a=caption(LINES[tuple(L[i]['k'].split('|'))]['line']),b=caption(LINES[tuple(L[i]['k'].split('|'))]['know']))
LX,LY=796,96
def put_card(f,c,al,dx=0):
    h,w=c.shape[:2]; y=max(40,min(LY+(400-h)//2,LY+60)); x=LX+dx
    if al<=0: return
    s=f[y+7:y+h+7,x+5:x+w+5]; cv2.addWeighted(s,1-.38*al,np.zeros_like(s),0,0,dst=s); r=f[y:y+h,x:x+w]; cv2.addWeighted(c,al,r,1-al,0,dst=r)
def put_rgba(f,a,x,y,al):
    if al<=0: return
    h,w=a.shape[:2]; r=f[y:y+h,x:x+w]; k=a[...,3:]*(al/255); r[:]=(r*(1-k)+a[...,:3]*k).astype(np.uint8)
def put_guard(f,bob):
    h,w=G.shape[:2]; y=H-h-6+bob; x=58; s=G[:H-y] if y+h>H else G; r=f[y:y+s.shape[0],x:x+w]; m=s[...,3]>0; r[m]=s[...,:3][m]
