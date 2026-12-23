"""a pin-back button for somebody who has her own noun.   python3 badge.py out.png"""
import sys, folk
from slate import *
def noun(h):
    a = folk.spr(h); return ''.join(f'<rect x="{x}" y="{y}" width="1.02" height="1.02" fill="#{a[y,x,2]:02x}{a[y,x,1]:02x}{a[y,x,0]:02x}"/>' for y in range(32) for x in range(32) if a[y, x, 3])
def button(h, top, bottom, bg=SUN, face=PINK, rim=INK, W=1600):
    c, r = W / 2, 742; z = 26
    arc = lambda rr, up: f'M{c-rr} {c}A{rr} {rr} 0 0 {1 if up else 0} {c+rr} {c}'
    L = lambda i, s, col, fs, sp: f'<text font-family="Jost" font-weight="700" font-size="{fs}" fill="{col}" letter-spacing="{sp}" text-anchor="middle"><textPath href="#{i}" startOffset="50%">{s}</textPath></text>'
    s = [f'<defs><path id="up" d="{arc(588,True)}"/><path id="dn" d="{arc(692,False)}"/><clipPath id="in"><circle cx="{c}" cy="{c}" r="530"/></clipPath></defs>', R(0, 0, W, W, bg), O(c + 14, c + 20, r, '#d9940f'), O(c, c, r, rim), O(c, c, 530, face)]
    s.append(f'<g clip-path="url(#in)">' + ''.join(f'<path fill="#ffb3c1" d="M{c} {c}L{c+900*math.cos(t):.0f} {c+900*math.sin(t):.0f}L{c+900*math.cos(t+math.pi/16):.0f} {c+900*math.sin(t+math.pi/16):.0f}Z"/>' for t in [k * math.pi / 8 for k in range(16)]) + f'<g transform="translate({c-16*z} {c+530-32*z+4}) scale({z})" shape-rendering="crispEdges">{noun(h)}</g></g>')
    s.append(L('up', top, CREAM, 156, -2) + L('dn', bottom, SUN, 156, -2))
    s.append(f'<path d="M{c-712*math.cos(.95):.0f} {c-712*math.sin(.95):.0f}A712 712 0 0 1 {c-712*math.cos(1.25):.0f} {c-712*math.sin(1.25):.0f}" fill="none" stroke="#5b74c9" stroke-width="16" stroke-linecap="round"/>')
    return svg(''.join(s), W, W)
def sig(x=1540, y=1952, c=INK, z=40, a='end', what='@officenoun'):
    """whose it is. every picture that goes out has this on it somewhere"""
    return T(x, y, what, z, 700, c, a, sp=-z * .02)
if __name__ == '__main__':
    shoot([(button('paraxenod', 'i have my own noun', 'nah nah nah'), 1600, 1600, '/tmp/bd.png')]); Image.open('/tmp/bd.png').convert('RGB').quantize(128, dither=0).save(sys.argv[1])
