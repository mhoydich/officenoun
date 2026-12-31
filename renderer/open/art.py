# the room: 320 squares across, 180 down, four real pixels each. everything's drawn in here.
import sys, math, random
import draw, numpy as np
from PIL import Image, ImageDraw
W,H,TOP=320,180,84 # the board sits over the top right, 160 by 84
def rgb(h): h=h.lstrip('#'); return tuple(int(h[i:i+2],16) for i in (0,2,4))
C=dict(navy='#13204d',deep='#0b1533',wall='#1a2a60',wall2='#22357a',cream='#ffeecb',sun='#ffb81f',coral='#ff5f3f',mint='#79d3bd',blue='#33488f',sky='#8fb4ff',pink='#ff9fb0',red='#c92c12',paper='#fbf8f0',wood='#8a5632',wood2='#a96d42',wood3='#6d4226',floor='#3a2f55',floor2='#443864',green='#2f9a63',green2='#247a4b',soft='#b9c3e8',grey='#8d93ad',dark='#0a1028')
def noun(head,body,acc='none',glasses='square-black'): return draw.noun({'body':body,'accessory':acc,'head':head,'glasses':glasses})
CAST=dict(
 calc=noun('calculator','foggrey','tie-black-on-white','square-grey-light'), mug=noun('mug','red','stripes-brown','square-black'), owl=noun('owl','bluegrey','lines-45-greens','square-yellow-saturated'),
 cal=noun('calendar','computerblue','checker-spaced-white','square-red'), duck=noun('duck','green','body-gradient-sunset' if False else 'rain','square-blue'), stap=noun('stapler','gold','tie-red','square-teal'),
 fax=noun('fax-machine','purple','collar-sunset','square-orange'), cake=noun('watermelon','peachy-a','woolweave-dirt','square-green-blue-multi'), pie=noun('paperclip','orange','pocket-pencil','deep-teal'))
def pic(rows,key):
    im=Image.new('RGBA',(max(map(len,rows)),len(rows)),(0,0,0,0)); p=im.load()
    for y,r in enumerate(rows):
        for x,k in enumerate(r):
            if k in key: p[x,y]=rgb(key[k])+(255,)
    return im
def box(w,h,paint): im=Image.new('RGBA',(w,h),(0,0,0,0)); paint(ImageDraw.Draw(im)); return im
def R(d,x,y,w,h,c):
    if w>0 and h>0: d.rectangle((x,y,x+w-1,y+h-1),fill=rgb(C.get(c,c)))
K=dict(n='#2f3140',N='#454861',y='#ffc53a',p='#ff9fb0',w='#fffdf4',s='#c9c2b2',r='#e8493a',b='#8a5632',B='#6d4226',c='#c9e9f5',a='#6fb7dd',g='#3fae6d',G='#247a4b',o='#e8734f',O='#b94f33',k='#0b1533',t='#d9a066',T='#b97f48',m='#79d3bd',e='#8d93ad',E='#6a708c')
CAT=pic(['.n....n.......','.nn..nn.......','.nnnnnn.......','.nynnyn.......','.nnpnnn......n','..nnnnnnnnnn.n','..nnnnnnnnnnnn','..nnwwnnnnnnn.','..nnnnnnnnnnn.','..nn.nn.nn.nn.','..nn.nn.nn.nn.'],K)
CAT2=pic(['.n....n.......','.nn..nn.......','.nnnnnn.......','.nynnyn.......','.nnpnnn.......','..nnnnnnnnnnnn','..nnnnnnnnnn.n','..nnwwnnnnnnn.','..nnnnnnnnnnn.','...nnnn...nnnn','...n..n...n..n'],K)
CATS=pic(['.n....n...','.nn..nn...','.nnnnnn...','.nynnyn...','.nnpnnn...','..nnnn....','..nnnnn..n','.nnwwnnn.n','.nnwwnnnnn','.nnnnnnnn.','.nn.nn.n..'],K)
CATZ=pic(['..............','..nn..........','.nnnnnnnnnn...','nnnnnnnnnnnnn.','nnkknnnnnnnnnn','nnnnnnnnnnnnnn','.nnnnnnnnnnnnn'],K)
HEAD=pic(['.n....n.','.nn..nn.','.nnnnnn.','.nynnyn.','.nnpnnn.','..nnnn..'],K)
def couch(d):
    R(d,0,4,54,14,'coral'); R(d,0,4,54,1,'#ff8468'); R(d,3,0,48,8,'#e64f31'); R(d,3,0,48,1,'#ff8468'); R(d,26,1,1,7,'#c8401f'); R(d,0,2,6,14,'#e64f31'); R(d,48,2,6,14,'#e64f31'); R(d,6,9,42,4,'#ff7a5c'); R(d,2,18,3,3,'wood3'); R(d,49,18,3,3,'wood3')
COUCH=box(54,21,couch)
def plant(d):
    R(d,5,26,12,3,'#b94f33'); R(d,6,29,10,9,'#e8734f'); R(d,8,36,6,2,'#b94f33'); R(d,10,8,2,18,'green2')
    for x,y,w in ((3,6,7),(12,3,8),(1,14,9),(12,12,9),(4,1,6),(13,19,7),(2,20,8)): R(d,x,y,w,3,'green'); R(d,x+1,y-1,w-2,1,'#4dbb80'); R(d,x+1,y+3,w-2,1,'green2')
PLANT=box(22,38,plant)
def printer(d):
    R(d,1,10,28,11,'#d8dbe6'); R(d,1,10,28,1,'#f3f4f8'); R(d,4,4,22,6,'#b9becf'); R(d,7,0,16,5,'paper'); R(d,1,20,28,2,'#9aa0b5'); R(d,5,14,16,2,'#4b5069'); R(d,0,22,30,20,'#7a5230'); R(d,2,24,12,16,'#8f6340'); R(d,16,24,12,16,'#8f6340'); R(d,12,31,1,3,'sun'); R(d,17,31,1,3,'sun')
PRINTER=box(30,42,printer)
def table(d): R(d,0,0,46,3,'wood2'); R(d,0,0,46,1,'#c08a55'); R(d,3,3,3,15,'wood3'); R(d,40,3,3,15,'wood3')
TABLE=box(46,18,table)
KETTLE=pic(['....ee....','...eeee...','..wwwwww..','.wwwwwwww.','ewwwwwwwwe','e.wwwwww.e','..wwwwww.e','..wwwwwwe.','..eeeeee..'],K)
CUP=pic(['mmmm.','mmmmm','mmmmm','mmmm.'],K)
CAKE=[pic(['......y......','......r......','...w..w..w...','.ppppppppppp.','.pwpwpwpwpwp.','.bbbbbbbbbbb.','.wwwwwwwwwww.','.bbbbbbbbbbb.','sssssssssssss'],K), pic(['.............','.............','...w..w......','.pppppp......','.pwpwpp......','.bbbbbb......','.wwwwww......','.bbbbbb......','sssssssssssss'],K), pic(['.............','.............','..w..........','.ppp.........','.pwp.........','.bbb.........','.www.........','.bbb.........','sssssssssssss'],K), pic(['.............','.............','.............','.............','.............','.............','.............','..s..s.......','sssssssssssss'],K)]
def bx(d): R(d,0,4,30,20,'#c08a55'); R(d,0,4,30,1,'#d9a873'); R(d,0,4,1,20,'#d9a873'); R(d,29,4,1,20,'#8f6340'); R(d,12,4,6,20,'#d9c39a'); R(d,4,16,6,4,'#8f6340'); R(d,-1,1,16,3,'#a9764a'); R(d,15,1,16,3,'#a9764a')
BOX=box(30,24,bx)
def bxo(d): R(d,3,8,30,20,'#c08a55'); R(d,3,8,30,1,'#5a3c22'); R(d,3,8,1,20,'#d9a873'); R(d,32,8,1,20,'#8f6340'); R(d,15,12,6,16,'#d9c39a'); R(d,7,20,6,4,'#8f6340'); R(d,0,3,6,3,'#a9764a'); R(d,1,6,3,2,'#a9764a'); R(d,30,3,6,3,'#a9764a'); R(d,32,6,3,2,'#a9764a')
BOXO=box(36,28,bxo)
CHAIR=pic(['OO........','OO........','OO........','OO........','OO........','OO........','OOooooooo.','OOooooooo.','.k......k.','.k......k.','.k......k.','.k......k.','.k......k.'],K)
CAN=pic(['..aaaa...a','.aaaaaa.aa','.aaaaaaaa.','.aaaaaaa..','.aaaaaa...'],K)
SHEET=pic(['wwwww','wsssw','wwwww','wsssw','wwwww','wwwww'],K)
def cooler(d): R(d,2,0,8,10,'#a9d3f5'); R(d,3,1,2,8,'#d6ecfb'); R(d,1,10,10,3,'#e9ecf4'); R(d,1,13,10,19,'#c7ccdb'); R(d,3,16,2,3,'#33488f'); R(d,7,16,2,3,'#e8493a'); R(d,1,31,10,2,'#8d93ad')
COOLER=box(12,33,cooler)
def door(d): R(d,0,0,26,48,'wood3'); R(d,2,2,22,46,'wood'); R(d,5,5,16,16,'#ffd98a'); R(d,5,5,16,2,'#fff1c9'); R(d,12,5,1,16,'wood3'); R(d,20,28,2,3,'sun')
DOOR=box(26,48,door)
SKY=['#6aa9ee','#83b9f2','#9dc9f5','#b9d9f8','#d6e8f8','#f3efd9']
def outside(w=320,h=46):
    im=Image.new('RGB',(w,h)); d=ImageDraw.Draw(im); n=len(SKY); sea=36
    for i,c in enumerate(SKY): R(d,0,int(i*sea/n),w,sea//n+1,c)
    for i in range(1,n):
        y=int(i*sea/n)
        for x in range(0,w,2): im.putpixel((x,y-1),rgb(SKY[i])); im.putpixel((x+1 if x+1<w else x,y),rgb(SKY[i-1]))
    R(d,0,sea,w,10,'#2f79c9'); R(d,0,sea,w,1,'#7db6ee')
    r=random.Random(4)
    for _ in range(40): x=r.randrange(w); R(d,x,sea+2+r.randrange(6),2+r.randrange(4),1,'#6aa6e2')
    for a,b in ((210,60),(250,44)): # catalina, on a clear day
        for x in range(b): y=int(4.5*math.sin(math.pi*x/b)+1.2*math.sin(x*.5)); R(d,a+x,sea-max(0,y),1,max(0,y),'#8fa9cf')
    R(d,0,44,w,2,'#e8cf9a'); return im
OUT=outside()
CLOUD=pic(['.....wwwww......','..wwwwwwwwwww...','.wwwwwwwwwwwwww.','wwwwwwwwwwwwwwww'],dict(w='#ffffff'))
PLANE=pic(['ee...........','eee..........','.wwwwwwwwwww.','.wwwwwwwwwwww','....eeee.....','.....eee.....'],K)
SHIP=pic(['.....r....','..rr.rr...','.wwwwwww..','kkkkkkkkkk','.kkkkkkkk.'],K)
PAR=[pic(['g..g.','.gg..','..gg.'],K),pic(['.....','gggg.','..gg.'],K)]
def palm(h):
    im=Image.new('RGBA',(26,h+8),(0,0,0,0)); d=ImageDraw.Draw(im)
    for i in range(h): R(d,12+round(1.6*math.sin(i/h*2)),h+7-i,2,1,'#8a5a3c' if i%4 else '#a5714e')
    for ax,ay,n in ((-1,-.35,12),(1,-.35,12),(-1,.2,10),(1,.2,10),(-.5,-.9,8),(.5,-.9,8)):
        for i in range(n): t=i/n; R(d,round(13+ax*i),round(8+ay*i+t*t*9),1,2,'green' if i<4 else 'green2')
    return im
PALMS=[(palm(30),18),(palm(24),92),(palm(33),150),(palm(26),236),(palm(30),290)]
def still():
    im=Image.new('RGB',(W,H),rgb(C['navy'])); d=ImageDraw.Draw(im)
    R(d,0,TOP,W,H-TOP,'wall'); R(d,158,0,2,TOP+2,'wood3'); R(d,158,TOP,162,2,'wood3'); R(d,0,TOP-1,158,1,'deep') # the frame round the board
    R(d,0,138,W,42,'floor'); R(d,0,138,W,2,'#0f1a40'); R(d,0,136,W,2,'wall2')
    for y in (148,160,172): R(d,0,y,W,1,'floor2')
    for k,y in enumerate((140,149,161,173)):
        for x in range((k*23)%40,W,40): R(d,x,y,1,8,'floor2')
    return im
PANES=[(8+i*52,90,46,44) for i in range(6)]
