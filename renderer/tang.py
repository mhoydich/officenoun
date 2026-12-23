"""335 of us and one skewer. for ann nguyen's tanghulu site.   python3 tang.py out.png"""
import sys, json
import floors
from slate import *
from folk import IMGS, grid
STICK='#c9964f'
def ball(cx,cy,r,c,d): return f'<ellipse cx="{cx}" cy="{cy+r*.06}" rx="{r*1.02}" ry="{r}" fill="{d}"/><circle cx="{cx}" cy="{cy}" r="{r}" fill="{c}"/>'
def glaze(cx,cy,r): return f'<path d="M{cx-r*.62},{cy-r*.28} A{r*.7},{r*.7} 0 0 1 {cx-r*.08},{cy-r*.7}" fill="none" stroke="#fff" stroke-width="{r*.16}" stroke-linecap="round" opacity=".92"/><circle cx="{cx-r*.66}" cy="{cy+r*.02}" r="{r*.075}" fill="#fff" opacity=".9"/><path d="M{cx+r*.7},{cy+r*.2} A{r*.74},{r*.74} 0 0 1 {cx+r*.16},{cy+r*.74}" fill="none" stroke="#fff" stroke-width="{r*.06}" stroke-linecap="round" opacity=".55"/>'
def tanghulu(x,y0,r):
    s=[f'<rect x="{x-9}" y="{y0-r*1.75}" width="18" height="{742-10-(y0-r*1.75)}" rx="8" fill="{STICK}"/>']; y=y0; gap=r*1.86
    s.append(ball(x,y,r*.86,'#3f56b8','#2c3f92')+f'<path d="M{x-r*.24},{y-r*.72} l{r*.12},{-r*.2} l{r*.12},{r*.12} l{r*.12},{-r*.12} l{r*.12},{r*.2} z" fill="#22336f"/>'+glaze(x,y,r*.86)); y+=gap
    s.append(f'<path d="M{x-r*.8},{y-r*.5} L{x-r*.72},{y-r*1.24} L{x-r*.2},{y-r*.92} Z M{x+r*.8},{y-r*.5} L{x+r*.72},{y-r*1.24} L{x+r*.2},{y-r*.92} Z" fill="#fff7ec"/><path d="M{x-r*.66},{y-r*.76} L{x-r*.62},{y-r*1.06} L{x-r*.38},{y-r*.9} Z M{x+r*.66},{y-r*.76} L{x+r*.62},{y-r*1.06} L{x+r*.38},{y-r*.9} Z" fill="#ff9fb0"/>'+ball(x,y,r,'#fff7ec','#e8d6bd')
        +f'<circle cx="{x-r*.34}" cy="{y+r*.02}" r="{r*.09}" fill="{INK}"/><circle cx="{x+r*.34}" cy="{y+r*.02}" r="{r*.09}" fill="{INK}"/><path d="M{x-r*.15},{y+r*.22} q{r*.075},{r*.12} {r*.15},0 q{r*.075},{r*.12} {r*.15},0" fill="none" stroke="{INK}" stroke-width="{r*.055}" stroke-linecap="round"/><circle cx="{x-r*.58}" cy="{y+r*.26}" r="{r*.12}" fill="#ff9fb0"/><circle cx="{x+r*.58}" cy="{y+r*.26}" r="{r*.12}" fill="#ff9fb0"/>'+glaze(x,y,r)); y+=gap
    s.append(ball(x,y,r,'#ff9a2e','#e07a14')+''.join(f'<path d="M{x},{y-r*.9} Q{x+k*r},{y} {x},{y+r*.9}" fill="none" stroke="#e07a14" stroke-width="{r*.05}"/>' for k in (-1.1,-.45,.45,1.1))+f'<circle cx="{x}" cy="{y-r*.86}" r="{r*.1}" fill="#5c8a3a"/>'+glaze(x,y,r)); y+=gap*.98
    s.append(ball(x,y,r*.94,'#b9dc63','#94bb42')+glaze(x,y,r*.94)); y+=gap*1.02
    s.append(f'<path d="M{x},{y+r*1.18} C{x-r*1.5},{y+r*.2} {x-r*1.12},{y-r*.94} {x},{y-r*.8} C{x+r*1.12},{y-r*.94} {x+r*1.5},{y+r*.2} {x},{y+r*1.18} Z" fill="#e8322c"/>'+''.join(f'<ellipse cx="{x+a*r}" cy="{y+b*r}" rx="{r*.04}" ry="{r*.075}" fill="#ffd97a"/>' for a,b in [(-.55,-.2),(0,-.28),(.55,-.2),(-.3,.12),(.3,.12),(-.52,.34),(.52,.34),(0,.42),(-.2,.72),(.2,.72)])
        +f'<path d="M{x-r*.62},{y-r*.84} L{x-r*.3},{y-r*.5} L{x-r*.06},{y-r*.74} L{x+r*.18},{y-r*.48} L{x+r*.36},{y-r*.78} L{x+r*.66},{y-r*.8} L{x+r*.2},{y-r*1.02} L{x-r*.2},{y-r*1.02} Z" fill="#4e9a45"/>'+glaze(x-r*.05,y-r*.02,r*.95))
    return ''.join(s)
def scene(q):
    W,H=1600,900; fl=742
    s=[R(0,0,W,H,'#ffd6cc'),''.join(R(x,0,40,fl,'#ffc4b8') for x in range(0,W,80)),R(0,fl,W,H-fl,INK),R(0,fl-10,W,10,CREAM)]
    s.append(T(500,150,'one lick each,',124,700,INK,sp=-6)+T(500,262,'in order of height.',124,700,INK,sp=-6))
    s.append(tanghulu(250,132,63)); z=6.25
    n=len(q); x0=366; step=(W-x0-14-32*z)/(n-1)
    for i,(u,t) in enumerate(q): s.append(f'<image href="{u}" x="{x0+i*step}" y="{fl-32*z}" width="{32*z}" height="{32*z}" {PIX}/>')
    s.append(T(62,846,"there are 335 of us and one skewer.",60,700,SUN,sp=-1.8)+T(1538,844,'for ann, from the office',38,500,CREAM,'end'))
    return svg(''.join(s),W,H)
if __name__=='__main__':
    q=[(N(h,'body-'+b,a,g),0) for h,b,a,g in [('pirateship','teal','tie-red','square-red'),('bonsai','orange','tee-yo','square-yellow-saturated'),('chicken','computerblue','safety-vest','square-black'),('duck','purple','bling-gold-ingot','hip-rose'),('panda','red','pocket-pencil','square-blue'),('frog','yellow','oldshirt','square-magenta'),('mailbox','teal','txt-cc','square-red'),('stapler','peachy-B','grease','square-black'),('paperclip','orange','tie-purple-on-white','square-frog-green')]]
    shoot([(scene(q),1600,900,'/tmp/t.png')]); Image.open('/tmp/t.png').convert('RGB').quantize(200,dither=0).save(sys.argv[1])
