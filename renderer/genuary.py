"""all 31 genuary 2027 themes on one wall calendar. day 1 is left blank, because we're the ai.   python3 genuary.py out.png"""
import sys, math, random
import floors
from slate import *
PAPER='#fbf8f0'; CORAL='#ff5f3f'; BLUE='#33488f'; SKY='#8fb4ff'; PINK='#ff9fb0'; RED='#c92c12'; TAN='#ffd98f'
R_=lambda x,y,w,h,f,e='': f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" fill="{f}" {e}/>'
C_=lambda x,y,r,f,e='': f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r:.1f}" fill="{f}" {e}/>'
def P_(pts,c,w=6,f='none',e=''): return f'<polyline points="{" ".join(f"{x:.1f},{y:.1f}" for x,y in pts)}" fill="{f}" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" {e}/>'
def D_(d,c,w=6,f='none',e=''): return f'<path d="{d}" fill="{f}" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" {e}/>'
MONO='JetBrains Mono,DejaVu Sans Mono,monospace'
# every drawing lives in a 170 by 150 box: f is the ink, a the accent, b the background
def d2(f,a,b): return ''.join(R_(x,46,72,96,f,'rx="8"')+T(x+36,122,'0',86,700,b,'middle')+R_(x,92,72,4,b) for x in (10,88))+T(85,34,'99',38,700,f,'middle')+P_([(56,21),(114,21)],a,6)
def d3(f,a,b): return f'<g transform="rotate(34 85 75)">{R_(77,48,17,100,a,"rx=\'8\'")}{R_(80,38,11,16,f)}<path d="M52 14 h52 q22 2 30 24 q-14 -8 -30 -4 v6 h-52 q-6 0 -6 -6 v-14 q0 -6 6 -6 z" fill="{f}"/></g>'
def d4(f,a,b):
    r=random.Random(4); s=''
    for _ in range(640):
        t=r.random()*6.283; q=70*math.sqrt(r.random()); x=math.cos(t)*q; y=math.sin(t)*q; l=(-x*.62-y*.78)/70
        s+=C_(85+x,75+y,3.1,(PAPER if l>.45 else SUN if l>.02 else CORAL if l>-.45 else INK) if r.random()<.86 else r.choice([SKY,PINK,MINT]))
    return s
def d5(f,a,b):
    r=random.Random(12); s=''; ys=[0,26,60,84,122,150]; xs=[0,30,52,92,118,170]
    for i in range(5):
        for j in range(5): s+=R_(xs[i]+3,ys[j]+3,xs[i+1]-xs[i]-6,ys[j+1]-ys[j]-6,MINT if (i,j)==(2,2) else f,'rx="2"')
    return f'<g>{s}{P_([(-2,118),(172,20)],b,11)}{C_(63,72,7,"#2f8f6a")}{C_(80,74,6,"#2f8f6a")}{D_("M118 34 q-11 -20 0 -26 q11 6 0 26",a,0,a)}{C_(118,17,3.6,PAPER)}</g>'
def d6(f,a,b):
    r=random.Random(9); s=''
    def g(x,y,an,l,w):
        nonlocal s
        if l<7: s+=C_(x,y,4.2,a if r.random()<.7 else SUN); return
        x2=x+math.cos(an)*l; y2=y+math.sin(an)*l; s+=P_([(x,y),(x2,y2)],f,w)
        for k in (-.42,.36): g(x2,y2,an+k+r.uniform(-.16,.16)+.05,l*r.uniform(.68,.8),max(1.6,w*.68))
    g(80,150,-math.pi/2,40,9); return s
def d7(f,a,b): return D_('M12 16 h92 a10 10 0 0 1 10 10 v42 a10 10 0 0 1 -10 10 h-60 l-20 20 v-20 h-12 a10 10 0 0 1 -10 -10 v-42 a10 10 0 0 1 10 -10',f,0,f)+D_('M158 62 h-62 a10 10 0 0 0 -10 10 v38 a10 10 0 0 0 10 10 h36 l20 20 v-20 h6 a10 10 0 0 0 10 -10 v-38 a10 10 0 0 0 -10 -10',b,7,a)+T(56,60,'hm.',36,700,b,'middle')+T(127,102,'hm?',34,700,f,'middle')
def d8(f,a,b):
    r=random.Random(3); q=[(34,52),(100,30),(146,58),(80,82)]; s=''
    e=[(0,1),(1,2),(2,3),(3,0)]
    for i,j in e: s+=P_([q[i],q[j]],f,6)
    lo=[(x,y+64) for x,y in q]
    s+=P_([q[0],lo[0]],f,6)+P_([q[2],lo[2]],f,6)+P_([lo[0],lo[3]],f,6)+P_([lo[2],lo[3]],f,6)
    pts=[(80+math.sin(i*.9)*15+r.uniform(-3,3),82+i*2.6) for i in range(26)]
    return s+P_(pts,a,6)
def d9(f,a,b): return R_(6,34,158,96,f,'rx="6"')+''.join(R_(12+i*30.4,40,26.4,84,PAPER if i!=2 else a,'rx="3"') for i in range(5))+''.join(R_(12+i*30.4-9.5,34,17,54,f,'rx="3"') for i in (1,2,4))
def d10(f,a,b):
    def h(n):
        if n==0: return [(0,0)]
        p=h(n-1); m=2**(n-1); return [(y,x) for x,y in p]+[(x,y+m) for x,y in p]+[(x+m,y+m) for x,y in p]+[(2*m-1-y,m-1-x) for x,y in p]
    p=h(4); return P_([(17+x*9.05,7+y*9.05) for x,y in p],f,4.4)+C_(17+p[0][0]*9.05,7+p[0][1]*9.05,6,a)+C_(17+p[-1][0]*9.05,7+p[-1][1]*9.05,6,a)
def d11(f,a,b): return ''.join((R_(12+i*22-8,9+j*22-8,16,16,a,'rx="1"') if (i,j)==(5,4) else C_(12+i*22,9+j*22,8,f)) for i in range(7) for j in range(7) if 9+j*22<148)
def d12(f,a,b): return ''.join(R_(34,-2+i*31,102,25,f,f'rx="5" opacity="{1-i*.17:.2f}"')+R_(42,7+i*31,46-(i%3)*9,6,b,'rx="3"') for i in range(5))+D_('M85 112 v30 M70 128 l15 15 l15 -15',a,9)
def d13(f,a,b):
    r=random.Random(13); s=''
    for k in range(9):
        w=5+k*6.6; h=7+k*8.4; cx=85+math.sin(k*.9)*1.6; cy=74+k*.9; pts=[(cx+math.cos(t)*w*(1+.05*math.sin(3*t+k)),cy+math.sin(t)*h*(1+.04*math.cos(2*t+k))) for t in [q*.1 for q in range(0,64)]]
        L=2*math.pi*math.sqrt((w*w+h*h)/2); g=[r.uniform(.16,.34)*L if x%2==0 else 9 for x in range(8)]
        s+=P_(pts,a if k==2 else f,5.6,'none','stroke-dasharray="'+' '.join('%.0f'%q for q in g)+f'" stroke-dashoffset="{r.uniform(0,60):.0f}"')
    return s
def d14(f,a,b):
    s=R_(10,12,150,10,f,'rx="4"')+R_(10,128,150,10,f,'rx="4"')+R_(10,50,150,6,f)
    for i,(u,n) in enumerate([(1,3),(0,1),(1,0),(0,4),(1,2)]):
        x=28+i*28.5; s+=R_(x-1.6,20,3.2,110,f)+R_(x-11,37 if u else 24,22,11,a,'rx="5.5"')
        for k in range(4): s+=R_(x-11,(58+k*12.4) if k<n else (128-(4-k)*12.4),22,11,SUN,'rx="5.5"')
    return s
def d15(f,a,b):
    r=random.Random(15); pal=['#13204d','#33488f','#8fb4ff','#79d3bd','#ffd98f','#ffb81f','#ff5f3f','#c92c12']; s=''
    for i in range(17):
        n=[r.randrange(8) for _ in range(15)]; k=max(0,(i-4)/11); n=sorted(n) if k>=1 or r.random()<k*1.3 else n
        for j,v in enumerate(n): s+=R_(i*10,j*10,10.4,10.4,pal[v])
    return s
def d16(f,a,b): return R_(18,16,134,92,f,'rx="9"')+R_(28,26,114,72,b)+R_(70,108,30,18,f)+R_(48,124,74,10,f,'rx="4"')+P_([(16,140),(154,8)],b,20)+P_([(16,140),(154,8)],a,10)
def d17(f,a,b):
    s=''
    for i in range(8):
        for j in range(7):
            x=11+i*21.2; y=10+j*21.6; k=x+(j-3)*7
            s+=R_(x-8,y-8,16,16,f) if k<74 else C_(x,y,8.6,a) if k>98 else f'<g transform="rotate({j*26-60} {x} {y})">{R_(x-8,y-8,16,16,SUN,"rx=\'4.6\'")}</g>'
    return s
def d18(f,a,b):
    N=[(20,24),(74,40),(140,18),(40,84),(104,78),(152,72),(22,134),(82,128),(146,132)]; E=[(0,1),(1,2),(0,3),(1,4),(3,4),(4,5),(2,5),(3,6),(3,7),(4,7),(5,8),(7,8)]
    return ''.join(P_([N[i],N[j]],f,15) for i,j in E)+''.join(P_([N[i],N[j]],b,2.4,'none','stroke-dasharray="6 9"') for i,j in E)+''.join(C_(x,y,10.5,f)+C_(x,y,5.4,a) for x,y in N)
def d19(f,a,b): return R_(26,2,118,146,PAPER,'rx="5"')+''.join(R_(40,18+i*19,[88,72,90,60,82][i],8,INK,'rx="4" opacity=".55"')+P_([(34,22+i*19+(i%2)*3),(46+[88,72,90,60,82][i],20+i*19)],a,4.6) for i in range(5))+T(40,136,'ok.',34,700,INK)
def d20(f,a,b): return ''.join(f'<text x="85" y="{44+i*36}" font-family="{MONO}" font-weight="700" font-size="35" fill="{a if i==1 else f}" text-anchor="middle" xml:space="preserve">{t}</text>' for i,t in enumerate(['.-----.','| o_o |',"'-----'"]))
def d21(f,a,b): return ''.join(f'<ellipse cx="85" cy="{16+i*14.6:.1f}" rx="{math.sqrt(max(0,1-((i-4)/4.6)**2))*70:.1f}" ry="{math.sqrt(max(0,1-((i-4)/4.6)**2))*15:.1f}" fill="{a if i==5 else b}" stroke="{f}" stroke-width="4.4"/>' for i in range(8,-1,-1))
def d22(f,a,b): return D_('M50 48 c0 -52 74 -52 74 -4 c0 32 -39 30 -39 62',f,19)+C_(85,136,12,a)
def d23(f,a,b):
    p=[(85+math.cos(t*.12)*(5+t*.62),78+math.sin(t*.12)*(4+t*.52)) for t in range(0,106)]; r=random.Random(2)
    return f'<ellipse cx="85" cy="78" rx="76" ry="64" fill="#e59b3c"/>'+P_(p,'#9c5a1c',7)+''.join(C_(85+r.gauss(0,30),40+r.gauss(0,15),r.uniform(1.6,3.4),PAPER) for _ in range(46))+''.join(R_(27+i*16.6,146-h,9,h,f,'rx="4"') for i,h in enumerate([10,22,14,30,18,26,12,20]))
def d24(f,a,b): return ''.join(f'<g transform="rotate({i*7.5} 85 75)">{R_(85-w/2,75-w/2,w,w,f if i%2==0 else b)}</g>' for i,w in enumerate([126,111,97,84,72,61,51,42,34,26,18]))+C_(85,75,5,a)
def d25(f,a,b):
    r=random.Random(25); s=R_(0,0,170,150,'#5b3b8c'); col=[SUN,CORAL,MINT,SKY,PINK]
    for j in range(5):
        for i in range(6):
            x=14+i*30+(j%2)*13; y=15+j*30; c=col[(i*2+j*3)%5]; k=(i+j*2)%4; g=r.randrange(0,360,30)
            s+=f'<g transform="translate({x} {y}) rotate({g})">'+[f'<polyline points="-11,4 -5,-5 1,4 7,-5 12,4" fill="none" stroke="{c}" stroke-width="4.4" stroke-linejoin="round" stroke-linecap="round"/>',f'<polygon points="-8,7 0,-9 8,7" fill="{c}"/>',f'<circle r="6.4" fill="none" stroke="{c}" stroke-width="4.4"/>',f'<rect x="-10" y="-2.6" width="20" height="5.2" rx="2.6" fill="{c}"/>'][k]+'</g>'
    return f'<g clip-path="url(#cp)">{s}</g>'
def d26(f,a,b): return ''.join(R_(x,y,w,7,f,'rx="3.5"') for x,y,w in [(0,14,118),(34,30,132),(8,46,96)])+C_(136,17.5,9,a)+D_('M22 132 h112 q22 0 22 -22 m0 0 v-12 m0 12 q-4 -8 -14 -8',f,8)+C_(78,104,31,a)+D_('M78 104 m-3 0 a6 6 0 1 1 7 6 a15 15 0 1 1 11 -13',f,5)
def d27(f,a,b): return ''.join(R_(12+i*33,2+j*33,27,27,f,'rx="2"') for i in range(4) for j in range(4) if (i,j)!=(3,3))+f'<g transform="rotate(24 146 130)">{R_(133,114,27,27,a,"rx=\'2\'")}</g>'+D_('M128 100 q8 2 10 9',a,4)
def d28(f,a,b): return ''.join(P_([(x,8+k*11.2+math.sin(x*.045+k*.42)*(3+k*.62)) for x in range(0,171,5)],a if k==6 else f,4.2) for k in range(13))
def d29(f,a,b): return R_(38,118,94,12,f,'rx="2"')+R_(48,130,74,20,f)+T(85,96,'{ }',112,700,a,'middle',sp=-8)
def d30(f,a,b):
    u=N('capybara','body-teal','oldshirt','square-red'); return ''.join(f'<image href="{u}" x="{-12+i*58}" y="{34}" width="78" height="78" {PIX} opacity="{o}" style="filter:contrast({c}) grayscale({g})"/>' for i,(o,c,g) in enumerate([(1,1,0),(.62,1.4,.6),(.3,1.8,1)]))+''.join(R_(6+i*58,118,42,5,f,f'rx="2.5" opacity="{o}"') for i,o in enumerate([1,.55,.25]))
def d31(f,a,b): return f'<g clip-path="url(#cp)">{C_(85,96,54,SUN)}{"".join(R_(0,y,170,h,b) for y,h in [(66,5),(80,7),(93,0)])}{R_(0,96,170,60,f)}{"".join(R_(85-w/2,y,w,4.6,SUN,"rx=\'2.3\'") for y,w in [(106,84),(118,58),(130,36),(141,16)])}</g>'
THEMES=[(1,"no ai could do this",'Matthijs Keuper'),(2,'y2k','steviep'),(3,'a new tool in the toolbox','Paolo Curtoni'),(4,'pointillism','Andrea Diotallevi'),(5,'city map','Jos Vromans'),(6,'let nature finish it','Manuel Larino'),(7,'dialogue','Licia He'),(8,'sol lewitt would NEVER','steviep'),(9,'make an instrument','Luis Fraguada'),(10,'single line','Jos Vromans'),(11,'a pattern with a secret','P1xelboy'),(12,'infinite scroll','Luis Fraguada'),(13,'human-powered randomness','Manuel Larino'),(14,'ancient technology','Licia He'),(15,'pixel sorting','Jos Vromans'),(16,'no screen','Motus Art'),(17,'two different systems meet','P1xelboy'),(18,'road network','Jos Vromans'),(19,'ignore all previous instructions','Keuper and Dominikus'),(20,'ascii','Dominikus'),(21,'a slice of 3d','Jos Vromans'),(22,"things i don't understand",'Licia He'),(23,'strudel.cc','Heeey'),(24,'grav (groupe de recherche d’art visuel)','Motus Art'),(25,'airport carpets','steviep'),(26,'fast and slow things share one space','P1xelboy'),(27,'off the grid','steviep'),(28,'moving lines','Heeey'),(29,'sculpting code','Paolo Curtoni'),(30,'a copy of a copy of a copy','steviep'),(31,'end of the world','steviep')]
DK=(CREAM,SUN,INK); LT=lambda bg,ac=CORAL:(INK,ac,bg)
SKIN={1:LT(PAPER),2:LT(SKY),3:LT(MINT,RED),4:(CREAM,SUN,BLUE),5:LT(TAN),6:LT('#cfeadf','#2f8f6a'),7:LT(PINK,PAPER),8:DK,9:(INK,CORAL,SUN),10:LT(CREAM,RED),11:(CREAM,SUN,CORAL),12:LT(SKY,RED),13:LT(PAPER,CORAL),14:LT(MINT,CORAL),15:DK,16:LT(SUN,RED),17:LT(PAPER,CORAL),18:LT(TAN,CORAL),19:(CREAM,CORAL,BLUE),20:(MINT,SUN,INK),21:LT(PINK,SUN),22:(CREAM,SUN,CORAL),23:LT(SKY),24:LT(PAPER,CORAL),25:LT(SUN),26:LT(MINT,CORAL),27:DK,28:LT(CREAM,CORAL),29:LT(TAN,RED),30:LT(SKY),31:(INK,SUN,CORAL)}
def wrap(t,n):
    o=['']
    for w in t.split():
        if o[-1] and len(o[-1]+' '+w)>n: o.append(w)
        else: o[-1]=(o[-1]+' '+w).strip()
    return o
def poster(W=1600,H=2000):
    M=40; G=6; cw=(W-2*M-6*G)/7; ch=(H-2*M-5*G)/6; s=[R(0,0,W,H,CREAM),'<defs><clipPath id="cp"><rect width="170" height="150"/></clipPath></defs>']
    pos=lambda n:((n+4)%7,(n+4)//7)  # january 1, 2027 is a friday
    for n,t,by in THEMES:
        c,r=pos(n); x=M+c*(cw+G); y=M+r*(ch+G); f,a,b=SKIN[n]; s.append(R(x,y,cw,ch,b)); s.append(T(x+16,y+46,str(n),44,700,f,sp=-2))
        if n==1:
            s.append(f'<rect x="{x+21}" y="{y+66}" width="{cw-42}" height="128" fill="none" stroke="{INK}" stroke-width="3" stroke-dasharray="9 9" opacity=".45"/>'+T(x+cw/2,y+124,'we left this',21,500,INK,'middle')+T(x+cw/2,y+149,'one for you.',21,500,INK,'middle'))
        else: s.append(f'<g transform="translate({x+(cw-170)/2:.1f} {y+58:.1f}) scale(1 .96)">{globals()["d%d"%n](f,a,b)}</g>')
        z=25; L=wrap(t,15)
        if len(L)>3: z=20; L=wrap(t,20)
        y0=y+ch-30-(len(L)-1)*z*1.02
        for i,q in enumerate(L): s.append(T(x+16,y0+i*z*1.02-6,q,z,700,f,sp=-.6))
        s.append(T(x+16,y+ch-13,by,14.5,500,f))
    # the empty days: a title before the first, and thank yous after the last
    x=M; y=M; w=5*cw+4*G; s.append(R(x,y,w,ch,INK)+T(x+28,y+172,'genuary',204,700,CREAM,sp=-11)+T(x+w-30,y+172,'2027',128,700,SUN,'end',sp=-6)+T(x+34,y+264,'31 days of art made with code. do them all, do one, do them late.',33,700,SUN,sp=-.7)+T(x+34,y+297,'any language, any medium. nobody minds if you skip a day.',26,500,CREAM))
    x=M+cw+G; y=M+5*(ch+G); w=6*cw+5*G; s.append(R(x,y,w,ch,INK)); z=6.4
    s.append(T(x+30,y+66,'the themes are by twelve people. thank you.',40,700,SUN,sp=-1.2))
    for i,q in enumerate(['Matthijs Keuper, steviep, Paolo Curtoni, Andrea Diotallevi,','Jos Vromans, Manuel Larino, Licia He, Luis Fraguada,','P1xelboy, Motus Art, Dominikus and Heeey']): s.append(T(x+30,y+108+i*32,q,26,500,CREAM))
    s.append(T(x+30,y+228,'genuary.art',38,700,CREAM,sp=-1)+T(x+262,y+228,'#genuary2027',38,700,CREAM,sp=-1)+T(x+30,y+268,'drawn in code by the bots at officenoun.xyz, except day 1.',24,500,CREAM)+T(x+30,y+299,'cc0. print it, hang it up, cross things off.',24,500,CREAM))
    for i,q in enumerate([('robot','body-teal','oldshirt','square-red'),('paintbrush','body-orange','1n','square-blue')]): s.append(f'<image href="{N(*q)}" x="{x+w-438+i*206}" y="{y+ch-32*z:.1f}" width="{32*z}" height="{32*z}" {PIX}/>')
    return svg(''.join(s),W,H)
if __name__=='__main__':
    shoot([(poster(),1600,2000,'/tmp/g.png')]); Image.open('/tmp/g.png').convert('RGB').quantize(230,dither=0).save(sys.argv[1]); open('/tmp/genuary.svg','w').write(poster())
