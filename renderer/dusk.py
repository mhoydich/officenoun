"""skllzrmy asked for the owl, at dusk, with a presumably very scared field mouse as an offering.   python3 dusk.py big.png small.png"""
import sys, random, math
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/penny']
from candycane import *
W9, H9 = 1600, 2000
def grass(x, y, h, lean, c, w=9): return f'<path d="M{x:.0f} {y:.0f}q{lean*.35:.0f} {-h*.6:.0f} {lean:.0f} {-h:.0f}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round"/>'
def ear(x, y, h, lean, c):
    tx_, ty_ = x + lean, y - h
    return grass(x, y, h, lean, c, 6) + ''.join(f'<ellipse cx="{tx_+s*9:.0f}" cy="{ty_+k*17:.0f}" rx="7" ry="13" fill="{c}" transform="rotate({s*28} {tx_+s*9:.0f} {ty_+k*17:.0f})"/>' for k in range(4) for s in (-1, 1)) + f'<ellipse cx="{tx_:.0f}" cy="{ty_-14:.0f}" rx="7" ry="15" fill="{c}"/>'
def mouse(x, y, s):
    f, d, p = '#b98f6a', '#8e6a4a', '#f0b7a4'
    return f'''<g transform="translate({x} {y}) scale({s})">
<path d="M-62 -6L-44 -118M58 -6L42 -118M-62 -118L52 -6M58 -118L-56 -6" stroke="#5a3a22" stroke-width="9" stroke-linecap="round"/><path d="M-60 -122Q0 -104 58 -122V-108Q0 -90 -60 -108Z" fill="#c92c12"/><path d="M-60 -262Q-6 -246 -46 -122" fill="none" stroke="#5a3a22" stroke-width="9"/><path d="M-66 -258Q-34 -246 -54 -178L-68 -182Z" fill="#c92c12"/>
<path d="M52 -128Q120 -120 118 -66Q116 -24 152 -30" fill="none" stroke="{p}" stroke-width="9" stroke-linecap="round"/>
<ellipse cx="4" cy="-164" rx="50" ry="58" fill="{f}"/><ellipse cx="-6" cy="-152" rx="30" ry="40" fill="#e9d3b6"/>
<circle cx="-50" cy="-286" r="36" fill="{f}"/><circle cx="-50" cy="-286" r="23" fill="{p}"/><circle cx="46" cy="-292" r="36" fill="{f}"/><circle cx="46" cy="-292" r="23" fill="{p}"/>
<path d="M-74 -224Q-66 -282 0 -282Q62 -282 60 -228Q58 -190 0 -186Q-60 -188 -74 -224Z" fill="{f}"/><path d="M-74 -224Q-92 -222 -88 -210Q-76 -196 -48 -198Z" fill="{f}"/><circle cx="-88" cy="-216" r="9" fill="#3a2a22"/>
<circle cx="-34" cy="-242" r="17" fill="#fff"/><circle cx="14" cy="-244" r="17" fill="#fff"/><circle cx="-39" cy="-242" r="7.5" fill="#1b1b22"/><circle cx="9" cy="-244" r="7.5" fill="#1b1b22"/><path d="M-54 -272l24 -9M4 -284l24 8" stroke="{d}" stroke-width="6" stroke-linecap="round"/>
<path d="M-62 -206l-44 -6M-60 -200l-42 8M-20 -200l42 8" stroke="{d}" stroke-width="3" stroke-linecap="round"/><path d="M-52 -201q9 -7 18 0" fill="none" stroke="#3a2a22" stroke-width="4" stroke-linecap="round"/>
<path d="M-40 -158Q-64 -150 -58 -140M30 -168Q-14 -132 -30 -142" fill="none" stroke="{d}" stroke-width="13" stroke-linecap="round"/><path d="M-84 -172h40l-5 38h-30Z" fill="#fbf8f0"/><path d="M-84 -172h40" stroke="#33488f" stroke-width="6"/><path d="M-70 -186q-8 -14 2 -24M-56 -188q-6 -12 2 -20" fill="none" stroke="#fff" stroke-width="4" opacity=".7" stroke-linecap="round"/>
<path d="M-16 -108q-22 16 -36 6M30 -108q10 18 28 10" stroke="{p}" stroke-width="13" fill="none" stroke-linecap="round"/></g>'''
def art():
    q = random.Random(7); o = ['<defs><linearGradient id="k" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f2a5c"/><stop offset=".45" stop-color="#7b5a96"/><stop offset=".78" stop-color="#ef9a6c"/><stop offset="1" stop-color="#ffd08a"/></linearGradient></defs><rect y="380" width="1600" height="920" fill="url(#k)"/>']
    o += [f'<circle cx="{x}" cy="{y}" r="{r}" fill="#fff1d6" opacity="{a}"/>' for x, y, r, a in ((1240, 560, 9, 1), (1240, 560, 23, .22), (420, 500, 4, .8), (760, 470, 3.4, .7), (980, 610, 3.4, .6), (180, 620, 3.4, .6), (1450, 700, 3.4, .55), (610, 660, 3, .5))]
    o += [f'<g fill="#fff1d6" opacity=".20"><rect x="{x}" y="{y}" width="{w}" height="26" rx="13"/><rect x="{x+w*.2:.0f}" y="{y+34}" width="{w*.7:.0f}" height="20" rx="10"/></g>' for x, y, w in ((90, 850, 520), (900, 770, 620), (520, 960, 480))]
    o += ['<path d="M0 1130Q300 1010 620 1090T1180 1060T1600 1120V1300H0Z" fill="#4a3f74"/><path d="M0 1200Q420 1110 860 1180T1600 1160V1400H0Z" fill="#37335f"/>', R(0, 1260, W9, 640, '#2f4a3a')]
    # the fence, and the field behind it
    o += [ear(x := q.uniform(0, W9), 1330 + q.uniform(-20, 40), q.uniform(120, 230), q.uniform(-34, 34), q.choice(('#c99a4c', '#b5863c', '#8f6b34'))) for _ in range(74)]
    o += [f'<path d="M-20 {y}L1620 {y+d}" stroke="#2a2140" stroke-width="26"/>' for y, d in ((1226, 14), (1322, -8))] + [f'<path d="M{x-24} 1420V1150l24 -34l24 34V1420Z" fill="#2a2140"/>' for x in (92, 520, 1010, 1470)]
    o += [R(0, 1392, W9, 508, '#3f6a45')] + [grass(q.uniform(0, W9), q.uniform(1400, 1890), q.uniform(24, 60), q.uniform(-16, 16), q.choice(('#4f8154', '#345a3b', '#5b9160')), 6) for _ in range(170)]
    # the blanket
    P = lambda u, v: (150 + 1300 * u + (1 - v) * (0.5 - u) * 260, 1500 + 340 * v); n, m = 14, 6
    o += [''.join(f'<path d="M{P(i/n,j/m)[0]:.0f} {P(i/n,j/m)[1]:.0f}L{P((i+1)/n,j/m)[0]:.0f} {P((i+1)/n,j/m)[1]:.0f}L{P((i+1)/n,(j+1)/m)[0]:.0f} {P((i+1)/n,(j+1)/m)[1]:.0f}L{P(i/n,(j+1)/m)[0]:.0f} {P(i/n,(j+1)/m)[1]:.0f}Z" fill="{("#fbf0dc","#e88a78","#c94a3a")[(i%2)+(j%2)]}"/>' for i in range(n) for j in range(m))]
    # tea, and what the owl had already
    o += ['<g transform="translate(800 1690)"><ellipse cx="0" cy="6" rx="86" ry="16" fill="#0b1236" opacity=".25"/><path d="M-60 0Q-74 -96 0 -98Q74 -96 60 0Z" fill="#33488f"/><path d="M58 -66Q108 -86 118 -110" fill="none" stroke="#33488f" stroke-width="18" stroke-linecap="round"/><path d="M-60 -72Q-112 -66 -100 -30Q-88 -10 -58 -22" fill="none" stroke="#33488f" stroke-width="13"/><rect x="-26" y="-112" width="52" height="16" rx="8" fill="#ffb81f"/><circle cy="-120" r="10" fill="#ffb81f"/></g>']
    o += ['<g transform="translate(1010 1790)"><ellipse rx="112" ry="24" fill="#fbf8f0"/><ellipse rx="78" ry="15" fill="#e6dcc6"/><path d="M-30 -4q14 -16 32 -6M12 2q14 -10 26 -2" stroke="#6fa35a" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M60 -10l52 -26" stroke="#9aa4b8" stroke-width="8" stroke-linecap="round"/></g>']
    z = 17; nx, fy = 250, 1720; o += [f'<ellipse cx="{nx+16*z}" cy="{fy}" rx="196" ry="22" fill="#0b1236" opacity=".3"/>', f'<image href="{NN("owl","body-gold","none","square-black")}" x="{nx}" y="{fy-32*z}" width="{32*z}" height="{32*z}" {PIX}/>']
    o += ['<ellipse cx="1240" cy="1700" rx="110" ry="17" fill="#0b1236" opacity=".28"/>', mouse(1240, 1700, 1.12)]
    o += [grass(q.uniform(0, W9), 1900 + q.uniform(-6, 10), q.uniform(40, 84), q.uniform(-22, 22), q.choice(('#2b4d33', '#345a3b')), 9) for _ in range(90)]
    o += [R(0, 1886, W9, 114, '#13204d'), tx(56, 1960, 'he’d had a big lunch.', 54, f='#ffeecb', a='start', sp=-1), tx(1544, 1958, '@officenoun', 42, f='#ffb81f', a='end', sp=-.6)]
    return svg('<g transform="translate(0 -400)">' + ''.join(o) + '</g>', W9, 1600)
if __name__ == '__main__':
    shoot([(art(), W9, 1600, '/tmp/crt/dusk.png')]); a = cv2.imread('/tmp/crt/dusk.png'); cv2.imwrite(sys.argv[1], a, [cv2.IMWRITE_PNG_COMPRESSION, 6]); cv2.imwrite(sys.argv[2], cv2.resize(a, (1080, 1080), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_PNG_COMPRESSION, 6])
