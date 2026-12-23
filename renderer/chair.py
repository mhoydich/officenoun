"""a chair with somebody's name on it.   python3 chair.py out.png NAME"""
import sys
from badge import *
W, H = 1600, 2000
im = lambda h, b, g, x, y, z, a='none': f'<image href="{N(h, "body-" + b, "accessory-" + a if a != "none" else "none", "square-" + g)}" x="{x:.1f}" y="{y:.1f}" width="{32*z:.1f}" height="{32*z:.1f}" {PIX}/>'
rr = lambda x, y, w, h, r, c, e='': f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{c}" {e}/>'
def scene(name):
    s = [R(0, 0, W, H, '#b8481f'), T(56, 262, 'we kept you', 262, 700, CREAM, sp=-12.6), T(56, 504, 'a chair.', 262, 700, SUN, sp=-12.6), R(0, 1500, W, 500, INK), R(0, 1476, W, 28, '#ffeecb')]
    cx = 800                                                                    # the chair: two legs, a seat, a tall back with a card on it
    s += [f'<path d="M{cx-190} 1210L{cx-226} 1486M{cx+190} 1210L{cx+226} 1486" stroke="#5a2a12" stroke-width="30" stroke-linecap="round"/>', f'<path d="M{cx-150} 1210L{cx-160} 1478M{cx+150} 1210L{cx+160} 1478" stroke="#43200e" stroke-width="22" stroke-linecap="round"/>']
    s += [rr(cx - 214, 640, 428, 560, 60, '#7a3a18'), rr(cx - 184, 670, 368, 500, 44, '#1c7a68'), rr(cx - 236, 1164, 472, 84, 42, '#7a3a18'), rr(cx - 222, 1140, 444, 74, 37, '#79d3bd')]
    z = min(66, 340 / (len(name) * .56)); s += [f'<g transform="rotate(-3 {cx} 880)">{R(cx-186+8, 800+10, 372, 170, "#0b3a30")}{R(cx-186, 800, 372, 170, PAPER)}{T(cx, 866, "reserved", 40, 500, "#8a836f", "middle", sp=-1)}{T(cx, 934, name, z, 700, INK, "middle", sp=-z*.03)}</g>', O(cx, 806, 11, '#c92c12')]
    for h, b, g, x, zz in (('chicken', 'red', 'black', 150, 9.6), ('pie', 'teal', 'blue', 400, 9.6), ('wine', 'gold', 'black', 1200, 9.6), ('cannedham', 'green', 'red', 1450, 9.6)): s.append(im(h, b, g, x - 16 * zz, 1478 - 32 * zz, zz))
    s += [T(60, 1662, 'thanksgiving was four weeks ago.', 98, 700, CREAM, sp=-4.2), T(60, 1772, "nobody's told the kitchen.", 98, 700, SUN, sp=-4.2), sig(1540, 1932, CREAM, 46), T(60, 1932, 'the holiday special, all week', 52, 500, CREAM, sp=-1.4)]
    return svg(''.join(s), W, H)
if __name__ == '__main__': shoot([(scene(sys.argv[2]), W, H, '/tmp/ch.png')]); Image.open('/tmp/ch.png').convert('RGB').quantize(230, dither=0).save(sys.argv[1])
