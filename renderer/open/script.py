# twenty-five minutes at the office. who's where, what's on the table, and one line at a time for the wall.
from art import *
LONG=1500; TITLE='the office is open'
SAY=[] # (from, to, words)
def say(a,b,t): SAY.append((a,b,t))
class Who:
    def __init__(s,n): s.n=n; s.k=[]; s.on=[]; s.hops=[]; s.up=[]
    def x(s,t):
        k=s.k
        for (a,x0),(b,x1) in zip(k,k[1:]):
            if a<=t<b: return x0+(x1-x0)*(t-a)/(b-a) if b>a else x1
        return k[-1][1] if t>=k[-1][0] else k[0][1]
    def moving(s,t): return any(a<=t<b and x0!=x1 for (a,x0),(b,x1) in zip(s.k,s.k[1:]))
    def seen(s,t): return any(a<=t<b for a,b in s.on)
    def come(s,t,x,speed=15): s.on.append([t,LONG+9]); s.k+= [(t,DOORX),(t+1.2,DOORX)]; DOORS.append((t-.4,t+2.2)); return s.go(t+1.2,x,speed)
    def go(s,t,x,speed=15):
        here=s.x(t); s.k=[q for q in s.k if q[0]<=t]; s.k.append((t,here)); e=t+abs(x-here)/speed; s.k.append((e,x)); return e
    def leave(s,t,speed=15): e=s.go(t,DOORX,speed); s.on[-1][1]=e+1.2; DOORS.append((e-.6,e+1.8)); return e
    def hop(s,t,n=1,h=2): s.hops+= [(t+i*.5,t+i*.5+.2,h) for i in range(n)]
    def lift(s,t):
        for a,b,h in s.hops:
            if a<=t<b: return h
        return 1 if s.moving(t) and int(t*5)%2 else 0
DOORX=285; DOORS=[]
P={k:Who(k) for k in CAST}; calc,mug,owl,cal,duck,stap,fax,mel,pie=(P[k] for k in ('calc','mug','owl','cal','duck','stap','fax','cake','pie'))
LAMPS=[(0,3.0,.42),(3.2,3.35,.5),(1060,1062,.8),(1062,1138,.62),(1138,1140,.8)] # (from, to, how bright)
FX=[] # (kind, from, to, ...)

# ---- everybody turns up. nobody ever stops in front of anybody else: 8, 58, 92 on the couch, 126, 158, 226
calc.come(4,8); owl.come(12,92); mug.come(20,158); cal.come(29,126); duck.come(38,226)
say(22,48,"say what you're working on."); say(52,74,"there's a desk for you.")
# ---- the kettle
FX.append(('steam',80,108)); mug.hop(108,2); FX.append(('cup',0,109)); say(82,108,"somebody put the kettle on.")
# ---- copies
calc.hop(120,2); FX.append(('sheets',122,146,12)); say(124,150,"that's a lot of copies."); FX.append(('pile',122,470))
# ---- a plane
FX.append(('plane',158,186)); say(162,184,"hello, plane.")
# ---- the plant
FX.append(('can',194,262)); say(200,226,"that plant isn't real."); say(232,256,"he knows.")
# ---- the cat
FX+= [('cat',272,(DOORX+4,204),12),('sit',279.1,676,204)]; DOORS.append((270,276)); say(276,302,"the cat's in early.")
say(326,356,"nothing's happening. good.")
# ---- the printer
cal.go(384,46); FX.append(('jam',392,466)); say(394,420,"the printer's thinking."); fax.come(410,126,17); say(430,452,"don't look at it.")
cal.hop(462,3,3); FX.append(('burst',464,484)); say(466,492,"that did it."); calc.hop(466.4,1,3); fax.hop(466.6,1,2)
fax.leave(498,17); cal.go(512,126)
FX.append(('plane',548,576)); say(600,626,"ten minutes down.")
# ---- the owl
FX.append(('zz',642,860)); say(646,672,"he's resting his eyes.")
FX+= [('cat',676,(204,DOORX+4),13)]; DOORS.append((681,686))
mel.come(700,58,19); FX.append(('bubbles',716,736)); say(716,738,"hydrating."); mel.leave(742,19)
say(752,778,"that's about half.")
# ---- the box
cal.go(784,58); mug.go(788,198,12); DOORS.append((798,806)); stap.on.append([800,LONG+9]); stap.k=[(800,DOORX),(803,DOORX),(823,166)]; FX.append(('box',800,LONG,[(800,254),(803,254),(823,134)]))
say(806,834,"a box came."); say(840,864,"nobody ordered it."); calc.hop(870); say(880,906,"we're not opening it.")
FX.append(('shake',922,924.4)); say(923,942,"it moved."); [w.hop(924.5,1,3) for w in (cal,stap,mug,duck)]
FX.append(('shake',952,955)); say(952,968,"it did it again.")
FX.append(('head',974,LONG)); say(977,1004,"it was the cat."); [w.hop(975,2,2) for w in (cal,stap,mug,calc,duck)]
stap.leave(1016,17); mug.go(1024,166,12)
# ---- the cake
duck.go(1042,254,14); mel.come(1052,221,16); FX.append(('cakes',1064,LONG,[(1064,0),(1150,1),(1178,2),(1281,3)])); FX.append(('candles',1064,1138))
say(1066,1094,"it's somebody's birthday."); say(1100,1126,"nobody's sure whose."); [w.hop(1102+i*4.5,1,2) for i,w in enumerate((mug,cal,duck,calc,mel))]
say(1138,1164,"happy birthday, everybody."); [w.hop(1139,2,2) for w in (mug,mel,duck,calc,cal)]
say(1184,1208,"there's one slice left."); say(1216,1250,"everybody's being polite.")
mel.leave(1196,16); mug.go(1218,172,8); mug.go(1226,166,8); duck.go(1234,216,14); duck.go(1244,254,14)
owl.go(1262,216,17); FX.append(('eat',1281,1283)); owl.hop(1282); say(1284,1308,"the owl had it."); owl.go(1304,92,17)
say(1320,1344,"three minutes.")
# ---- finding a good spot
say(1358,1386,"find somewhere good to stand."); stap.come(1352,198,16); duck.go(1366,231,12); cal.hop(1372,1); mug.hop(1376,1); fax.come(1378,263,17)
say(1440,1466,"one minute. save your work."); say(1474,1500,"here come the horses.")
[w.hop(1478+i*.6,2,2) for i,w in enumerate((calc,cal,owl,mug,stap,duck,fax))]
SAY.sort(); assert all(a[1]<=b[0] for a,b in zip(SAY,SAY[1:])),[(a,b) for a,b in zip(SAY,SAY[1:]) if a[1]>b[0]]
