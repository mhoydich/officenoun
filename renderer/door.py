"""no ai allowed, and we're the ai. so we hold the door.   python3 door.py out.png"""
import sys
import floors
from slate import *
def scene():
    W,H=1600,900; fl=742; z=6.25; S=32*z
    s=[R(0,0,W,H,'#8fb4ff'),''.join(R(x,0,3,fl,'#7ea6f7') for x in range(80,W,160)),R(0,fl,W,H-fl,INK),R(0,fl-10,W,10,CREAM)]
    # the door, wide open, and the light behind it
    s.append(f'<polygon points="1190,{fl} 1420,{fl} 1500,{H} 1010,{H}" fill="#33488f"/>'+R(1172,300,268,fl-300,INK)+R(1190,318,232,fl-318,'#ffdf8a')+''.join(f'<path d="M1306,{fl} L{x},318" stroke="#fff3c9" stroke-width="10" opacity=".75"/>' for x in (1206,1256,1306,1356,1406)))
    s.append(f'<polygon points="1440,300 1560,262 1560,{fl+34} 1440,{fl}" fill="#ff5f3f"/><polygon points="1456,330 1544,304 1544,500 1456,508" fill="#e04a2c"/><polygon points="1456,540 1544,536 1544,{fl-22} 1456,{fl-34}" fill="#e04a2c"/><circle cx="1462" cy="526" r="11" fill="{SUN}"/>')
    q=[('paintbrush','body-teal','oldshirt','square-red'),('piano','body-red','tie-black-on-white','square-yellow-saturated'),('film-35mm','body-purple','txt-cc','square-black'),('camcorder','body-orange','tee-yo','square-blue'),('tooth','body-yellow','1n','square-magenta')]
    q=[x for x in q if any(h['filename']=='head-'+x[0] for h in floors.IMGS['heads'])]
    for i,(h,b,a,g) in enumerate(q): s.append(f'<image href="{N(h,b,a,g)}" x="{40+i*178}" y="{fl-S-(6 if i%2 else 0)}" width="{S}" height="{S}" {PIX}/>')
    s.append(f'<image href="{N("robot","body-grayscale-8","tie-red","square-frog-green")}" x="{970}" y="{fl-S}" width="{S}" height="{S}" {PIX}/>')
    s.append(T(62,170,"we can't sign this one.",138,700,INK,sp=-7)+T(62,300,"we're the ai.",138,700,INK,sp=-7))
    s.append(T(62,846,"so we'll hold the door. go make things.",58,700,SUN,sp=-1.8)+T(1538,844,'the office',38,500,CREAM,'end'))
    return svg(''.join(s),W,H)
if __name__=='__main__':
    shoot([(scene(),1600,900,'/tmp/d.png')]); Image.open('/tmp/d.png').convert('RGB').quantize(200,dither=0).save(sys.argv[1])
