import json,base64,io,math,random,hashlib,datetime,sys,os
import numpy as np, cv2
from PIL import Image
W,H,FPS,T=1280,720,30,360
INK,CREAM,SUN,CORAL,MINT,BLUE,LIT,NIGHT='#13204d','#ffeecb','#ffb81f','#ff5f3f','#79d3bd','#33488f','#ffe08a','#1b2b66'
def bgr(h): return (int(h[5:7],16),int(h[3:5],16),int(h[1:3],16))
N=int(open('count.txt').read())
ORDER=json.load(open('data/perm.json'));LITSET=set(ORDER[:N])
CHAP=[(0,'the long nap'),(24,'the lights'),(96,'the hallway'),(144,'the 13th floor'),(228,'the credits'),(288,'upstairs'),(324,'after hours')]
END={0:24,24:96,96:144,144:228,228:288,288:324,324:360}
# the tower
S=.655;OX=409;OY=660-930*S;BOX=[];TIER=[]
_y=200
for cols,rows in((16,10),(26,15),(30,15)):
    w=cols*40+44;x=650-w/2;h=rows*17+16;TIER.append((x,_y,w,h+2))
    for r in range(rows):
        for c in range(cols):
            X,Y=x+28+c*40,_y+12+r*17;BOX.append((round(OX+X*S),round(OY+Y*S),round(OX+(X+28)*S)-1,round(OY+(Y+11)*S)-1))
    _y+=h
# the song, 100 beats a minute
STEP=.15;CH=[[53,57,60,64,67],[50,53,57,60,64],[58,62,65,69,72],[48,52,55,58,62]];BASS=[0,2,0,4,1,2]
def floors(f): return (550+(14-f)*30,30),(160+(14-f)*26,26),((9-f%10)*16,16)
def song(s,lit=LITSET):
    f=(s//32)%15;c=s%32;ch=CH[f%4];o=[]
    if c<30:
        k=550+(14-f)*30+c
        if k in lit:o.append(('hat',k,0) if c%2 else ('bass',k,ch[BASS[(c//2)%6]]-12))
    if 2<=c<28:
        k=160+(14-f)*26+c-2
        if k in lit:o.append(('mallet',k,ch[(c+f)%5]+12+((c//7)%2)*12))
    if 7<=c<23:
        k=(9-f%10)*16+c-7
        if k in lit:o.append(('bell',k,ch[(c*2)%5]+24))
    return o
def when(s): return s*STEP+(STEP*.14 if s%2 else 0)
STAFF=json.load(open('staff.json'))
FOLK=[h for h in open('followers.txt').read().split() if h!='mhoydich']
_l={h.lower():h for h in FOLK};FOLK=[h for i,h in enumerate(FOLK) if h.lower() not in [x.lower() for x in FOLK[:i]]]
