import numpy as np, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter
W,H=1600,900
rng=np.random.default_rng(21)
PAPER=np.array([244,238,226],float)/255
GREEN=np.array([0,169,92],float)/255     # riso green
PINK=np.array([255,72,176],float)/255    # riso fluorescent pink
F="/usr/share/fonts/truetype/dejavu/"
def font(n,s):
    try: return ImageFont.truetype(F+n,s)
    except: return ImageFont.truetype(F+"DejaVuSansMono.ttf",s)
frog=[
".....GGGGG........GGGGG.....",
"....GGGGGGG......GGGGGGG....",
"...GGGGGGGGG....GGGGGGGGG...",
"..GGGGGGGGGGGGGGGGGGGGGGGG..",
".GGGGGGGGGGGGGGGGGGGGGGGGGG.",
".GGGGGGGGGGGGGGGGGGGGGGGGGG.",
"GGGGGGGGGGGGGGGGGGGGGGGGGGGG",
"GKKGGGGGGGGGGGGGGGGGGGGGGKKG",
"GGKKKKKKKKKKKKKKKKKKKKKKKKGG",
"GGGGGGGGGGGGGGGGGGGGGGGGGGGG",
".GGggggggggggggggggggggggGG.",
".GGggggggggggggggggggggggGG.",
".GGggggggggggggggggggggggGG.",
".GGggggggggggggggggggggggGG.",
".GGggggggggggggggggggggggGG.",
".GGggggggggggggggggggggggGG.",
".GGggggggggggggggggggggggGG.",
"..GGggggggggggggggggggggGG..",
"..GGGGGGGGGGGGGGGGGGGGGGGG..",
"GGGGGG..GGGGGGGGGGGG..GGGGGG",
"G.G.G..................G.G.G",
]
assert all(len(r)==28 for r in frog)
grid=[list(r) for r in frog]
# noggles (Nouns, CC0): frames P, lenses W|K
for (x0,x1) in [(5,10),(17,22)]:
    for y in range(0,5):
        for x in range(x0,x1+1):
            if y in (0,4) or x in (x0,x1): grid[y][x]='P'
            else: grid[y][x]='W' if x<(x0+x1+1)//2 else 'K'
for x in range(11,17): grid[2][x]='P'
for x in range(2,5): grid[2][x]='P'
grid[3][2]='P'; grid[4][2]='P'
L={'M':["X...X","XX.XX","X.X.X","X...X","X...X"],'E':["XXX","X..","XX.","X..","XXX"],'O':["XXX","X.X","X.X","X.X","XXX"]}
spots=[]; cx=5
for ch in "MEMO":
    g=L[ch]
    for yy,row in enumerate(g):
        for xx,c in enumerate(row):
            if c=='X': spots.append((cx+xx,11+yy))
    cx+=len(g[0])+1
C=24; OX,OY=150,200
gp=np.zeros((H,W)); pp=np.zeros((H,W))   # ink coverage 0..1
def halftone(mask_img, frac, period=9, ang=0.0):
    yy,xx=np.mgrid[0:H,0:W]
    a=np.deg2rad(ang); u=(xx*np.cos(a)+yy*np.sin(a))%period-period/2; v=(-xx*np.sin(a)+yy*np.cos(a))%period-period/2
    r=np.sqrt(frac/np.pi)*period
    return ((u*u+v*v)<=r*r).astype(float)*mask_img
def rect_mask(x0,y0,x1,y1):
    m=np.zeros((H,W)); m[y0:y1,x0:x1]=1; return m
# pink halftone sun behind frog
yy,xx=np.mgrid[0:H,0:W]
sun=((xx-500)**2+(yy-430)**2<=330**2).astype(float)
pp=np.maximum(pp,halftone(sun,0.30,period=11,ang=15))
# green halftone pond strip
pond=rect_mask(60,760,880,840)
gp=np.maximum(gp,halftone(pond,0.45,period=8,ang=45))
belly=np.zeros((H,W))
for y,row in enumerate(grid):
    for x,c in enumerate(row):
        x0,y0=OX+x*C,OY+y*C; x1,y1=x0+C,y0+C
        if c=='G': gp[y0:y1,x0:x1]=1; pp[y0:y1,x0:x1]=0
        elif c=='g': belly[y0:y1,x0:x1]=1; pp[y0:y1,x0:x1]=0
        elif c=='K': gp[y0:y1,x0:x1]=1; pp[y0:y1,x0:x1]=1
        elif c=='P': pp[y0:y1,x0:x1]=1
        elif c=='W': gp[y0:y1,x0:x1]=0; pp[y0:y1,x0:x1]=0
gp=np.maximum(gp,halftone(belly,0.35,period=7,ang=45))
# knock the sun out where the frog is solid so it reads cleanly
for (sx,sy) in spots:
    cxp,cyp=OX+sx*C+C/2,OY+sy*C+C/2
    d=(xx-cxp)**2+(yy-cyp)**2<= (C*0.40)**2
    pp[d]=1; gp[d]=0
# text
def text_plate(items):
    im=Image.new("L",(W,H),0); d=ImageDraw.Draw(im)
    for (x,y,s,f,t) in items: d.text((x,y),t,font=font(f,s),fill=255)
    return np.array(im)/255.
TX=930
pink_txt=text_plate([
 (TX,150,64,"DejaVuSansMono-Bold.ttf","PRINT ROOM"),
 (TX,225,64,"DejaVuSansMono-Bold.ttf","MEMO"),
 (TX,560,30,"DejaVuSans-Bold.ttf","spots say: MEMO"),
])
green_txt=text_plate([
 (TX,330,30,"DejaVuSansMono.ttf","re: toner"),
 (TX,395,30,"DejaVuSansMono.ttf","the copier is down to"),
 (TX,435,30,"DejaVuSansMono.ttf","two inks. turns out"),
 (TX,475,30,"DejaVuSansMono.ttf","that's plenty for a frog."),
 (TX,780,20,"DejaVuSansMono.ttf","OFFICE NOUN  /  RISO RUN 01  /  2 INKS"),
])
# rule lines in pink
pr=rect_mask(TX,305,1530,311)+rect_mask(TX,620,1530,626)
pp=np.maximum(pp,np.maximum(pink_txt,pr)); gp=np.maximum(gp,green_txt)
# misregister pink, ink texture
pp=np.roll(np.roll(pp,6,axis=1),4,axis=0)
def texture(p):
    n=rng.random((H,W)); p=p*(0.88+0.12*n)
    p[(rng.random((H,W))<0.012)]*=0.3
    return p
gp=texture(gp); pp=texture(pp)
gp=np.array(Image.fromarray((gp*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6)))/255.
pp=np.array(Image.fromarray((pp*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6)))/255.
out=np.ones((H,W,3))*PAPER
out*= (1-gp[...,None]*(1-GREEN))
out*= (1-pp[...,None]*(1-PINK))
grain=(rng.normal(0,0.018,(H,W)))[...,None]
out=np.clip(out+grain,0,1)
Image.fromarray((out*255).astype(np.uint8)).save(sys.argv[1])
