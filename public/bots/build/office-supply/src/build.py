import json,sys
sys.path.insert(0,".")
from design import *
T=json.load(open("../../traits.json"))  # the game list: official traits plus this series
PAL=T["palette"]
def rgb(h): return tuple(int(h[i:i+2],16) for i in (0,2,4))
def nearest(h):
    r=rgb(h);best=min(range(1,len(PAL)),key=lambda i:sum((a-b)**2 for a,b in zip(rgb(PAL[i]),r)))
    d=sum((a-b)**2 for a,b in zip(rgb(PAL[best]),r))**.5
    return best,d
def decode(hexs):
    b=bytes.fromhex(hexs[2:]);top,right,bottom,left=b[1],b[2],b[3],b[4]
    g=[[0]*32 for _ in range(32)];x,y=left,top
    for i in range(5,len(b),2):
        n,c=b[i],b[i+1]
        while n>0:
            k=min(n,right-x)
            for j in range(k): g[y][x+j]=c
            x+=k;n-=k
            if x>=right: x=left;y+=1
    return g
def encode(g):
    ys=[y for y in range(32) if any(g[y])];xs=[x for x in range(32) if any(g[y][x] for y in range(32))]
    top,bottom,left,right=ys[0],ys[-1],xs[0],xs[-1]+1
    out=bytearray([0,top,right,bottom,left])
    px=[g[y][x] for y in range(top,bottom+1) for x in range(left,right)]
    i=0
    while i<len(px):
        c=px[i];n=1
        while i+n<len(px) and px[i+n]==c and n<255: n+=1
        out+=bytes([n,c]);i+=n
    return "0x"+out.hex(),(top,right,bottom,left)
drift=[]
def fromart(top,left,rows,cmap,name):
    idx={}
    for k,h in cmap.items():
        i,d=nearest(h);idx[k]=i
        if d>0: drift.append((name,k,h,PAL[i],round(d)))
    g=[[0]*32 for _ in range(32)]
    for r,row in enumerate(rows):
        for c,ch in enumerate(row):
            if ch!=".": g[top+r][left+c]=idx[ch]
    return g
pack={"heads":{},"accessories":{},"bodies":{},"glasses":{}}
for n,(t,l,rows,cm) in HEADS.items(): pack["heads"][n]=fromart(t,l,rows,cm,n)
for n,(t,l,rows,cm) in ACCESSORIES.items(): pack["accessories"][n]=fromart(t,l,rows,cm,n)
src=lambda k,n:dict(T[k])[n]
for n,(base,cm) in BODIES.items():
    g=decode(src("body",base));from collections import Counter
    dom=Counter(c for r in g for c in r if c).most_common(1)[0][0]
    i,d=nearest(cm["*"]);drift.append((n,"*",cm["*"],PAL[i],round(d))) if d else None
    pack["bodies"][n]=[[i if c==dom else c for c in r] for r in g]
for n,base in GLASSES.items():
    g=decode(src("glasses",base));from collections import Counter
    frame=Counter(c for r in g for c in r if c and PAL[c] not in("ffffff","000000")).most_common(1)[0][0]
    i,d=nearest(GLASS_COLORS[n]);drift.append((n,"frame",GLASS_COLORS[n],PAL[i],round(d))) if d else None
    pack["glasses"][n]=[[i if c==frame else c for c in r] for r in g]
LIMITS={"heads":(1,31,1,31),"accessories":(21,31,9,23),"bodies":(21,31,9,23),"glasses":(11,16,7,23)}
# official check: re-encode every official trait and compare bytes
mism=0
for k in ["body","accessory","head","glasses"]:
    for n,d in T[k]:
        g=decode(d)
        if not any(any(r) for r in g): continue
        if encode(g)[0]!=d: mism+=1;ex=(k,n,d[:40],encode(g)[0][:40])
print("example mismatch:",ex if mism else None);print("official traits re-encoded identically:",sum(len(T[k]) for k in ["body","accessory","head","glasses"])-mism,"mismatches:",mism)
res={"heads":[],"accessories":[],"bodies":[],"glasses":[]};ok=True
for k,items in pack.items():
    for n,g in items.items():
        data,(top,right,bottom,left)=encode(g)
        assert decode(data)==g, n+" round-trip failed"
        lt,lb,ll,lr=LIMITS[k]
        inb=top>=lt and bottom<=lb and left>=ll and right<=lr
        if not inb: ok=False;print("OUT OF BOUNDS",k,n,(top,right,bottom,left))
        res[k].append({"filename":{"heads":"head-","accessories":"accessory-","bodies":"body-","glasses":"glasses-"}[k]+n,"data":data})
json.dump({"name":"Office Supply series","version":"1.0.0","license":"CC0-1.0","palette_note":"uses only colors already in the Nouns palette; indices refer to it","bgcolors":list(BACKGROUNDS.values()),"bgnames":list(BACKGROUNDS.keys()),"images":res},open("../office-supply.json","w"),indent=1)
print("parts",{k:len(v) for k,v in res.items()},"backgrounds",len(BACKGROUNDS),"bounds ok",ok)
print("color snaps (name,key,asked,used,distance):")
for d in drift:
    if d[4]>12: print("  ",d)
