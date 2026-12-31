# one noun, 32 squares across, from the official traits and ours
import json,os
from PIL import Image,ImageDraw
T=json.load(open(os.environ.get('TRAITS','traits.json'))); IDX={k:{n:i for i,(n,*_) in enumerate(T[k])} for k in ('body','accessory','head','glasses')}
BG={n:h for n,h in T['background']}
def noun(picks,bg=None):
    im=Image.new('RGBA',(32,32),(0,0,0,0) if not bg else tuple(int(bg[i:i+2],16) for i in (0,2,4))+(255,)); px=im.load()
    for s in ('body','accessory','head','glasses'):
        n=picks.get(s); 
        if n is None: continue
        h=T[s][IDX[s][n]][1][2:]; b=[int(h[i:i+2],16) for i in range(0,len(h),2)]; top,right,left=b[1],b[2],b[4]; x,y=left,top
        for i in range(5,len(b),2):
            ln,c=b[i],b[i+1]
            while ln>0:
                k=min(ln,right-x)
                if c:
                    v=T['palette'][c]
                    for q in range(k): px[x+q,y]=(int(v[0:2],16),int(v[2:4],16),int(v[4:6],16),255)
                x+=k; ln-=k
                if x>=right: x=left; y+=1
    return im
