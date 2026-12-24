"""a museum room with a box in it, and a visitor in the box.   python3 box.py out.png"""
import sys
from _a import *
W, H = 1200, 1200; INK = '#241c14'
o = [face('Museum', 'cormorant-garamond', 700, root=G), face('Museum', 'cormorant-garamond', 500, root=G),
 '''<defs><radialGradient id="spot" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff3d6" stop-opacity=".34"/><stop offset="1" stop-color="#fff3d6" stop-opacity="0"/></radialGradient>
<filter id="bl" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="14"/></filter></defs>''']; a = o.append
a(f'<rect width="1200" height="900" fill="#7b2f36"/><ellipse cx="410" cy="520" rx="520" ry="560" fill="url(#spot)"/><path d="M0 92H1200" stroke="#d6ac62" stroke-width="7"/><path d="M0 108H1200" stroke="#d6ac62" stroke-width="2"/>')
# the floor, boards running away from us
a('<rect y="900" width="1200" height="300" fill="#b98b57"/>' + ''.join(f'<path d="M{600 + k*74} 900L{600 + k*150} 1200" stroke="#8d6338" stroke-width="3"/>' for k in range(-9, 10)) + '<rect y="884" width="1200" height="20" fill="#4d1c22"/>')
def poly(p, fill, sw=4): return '<path d="M' + 'L'.join(f'{x} {y}' for x, y in p) + f'Z" fill="{fill}" stroke="#5d3c1c" stroke-width="{sw}" stroke-linejoin="round"/>'
# the plinth
a('<ellipse cx="420" cy="1062" rx="330" ry="34" fill="#000" opacity=".38" filter="url(#bl)"/>')
a('<rect x="190" y="778" width="440" height="280" fill="#efe9dc"/><path d="M630 778L668 754V1030L630 1058Z" fill="#c9c1b0"/><path d="M190 778L228 754H668L630 778Z" fill="#fffaf0"/>')
# the box, lying on its side with its mouth to us
L, R, Tp, B = 220, 600, 420, 764
a(poly([(L, Tp), (L+46, Tp-34), (R+46, Tp-34), (R, Tp)], '#d9ac6c'))
a(poly([(R, Tp), (R+46, Tp-34), (R+46, B-34), (R, B)], '#a5763e'))
a(poly([(L, Tp), (R, Tp), (R, B), (L, B)], '#8a5f30'))
a(poly([(L, Tp), (L+52, Tp+40), (L+52, B-56), (L, B)], '#a8773f', 3) + poly([(R, Tp), (R-52, Tp+40), (R-52, B-56), (R, B)], '#76502a', 3) + poly([(L, B), (L+52, B-56), (R-52, B-56), (R, B)], '#c1925a', 3) + poly([(L+52, Tp+40), (R-52, Tp+40), (R-52, B-56), (L+52, B-56)], '#94683a', 3))
a(poly([(L, Tp), (L-92, Tp+34), (L-92, B-40), (L, B)], '#d3a466'))
a(poly([(R, Tp), (R+86, Tp+26), (R+86, B-50), (R, B)], '#c4945a'))
a(poly([(L, Tp), (R, Tp), (R-26, Tp-96), (L+26, Tp-96)], '#e4bb7d'))
a(poly([(L, B), (R, B), (R-18, B+66), (L+18, B+66)], '#e0b577'))
a(f'<path d="M{L+165} {Tp-96}H{L+215}L{L+218} {Tp}H{L+162}Z" fill="#f0d9ab" opacity=".85"/><path d="M{L+165} {B}H{L+215}L{L+212} {B+66}H{L+168}Z" fill="#f0d9ab" opacity=".85"/>')
a(f'<ellipse cx="410" cy="{B-26}" rx="104" ry="13" fill="#000" opacity=".3"/>')
a(N(('teal', 'capybara', 'square-black'), 410, B - 24, 8))
# the label on the wall
a('<rect x="746" y="388" width="396" height="430" fill="#000" opacity=".32" filter="url(#bl)"/><rect x="738" y="376" width="396" height="430" fill="#fbf8f0"/>')
a(T(772, 484, 108, 'box.', INK, 700, 'start', 'Museum') + T(774, 540, 36, 'cardboard, tape.', '#6a5a48', 500, 'start', 'Museum') + f'<path d="M774 572H900" stroke="#7b2f36" stroke-width="4"/>')
a(''.join(T(774, y, 40, t, INK, 500, 'start', 'Museum') for y, t in ((630, 'on loan from'), (674, 'the kitchen.'), (728, 'visitors keep'), (772, 'getting in it.'))))
a(T(600, 66, 30, 'the office museum · room one', '#f4d9a0', 500, 'middle'))
a(marks(W, H, '#2a1a0a', '#2a1a0a', .85))
render(''.join(o), W, H, sys.argv[1], 2.0)
