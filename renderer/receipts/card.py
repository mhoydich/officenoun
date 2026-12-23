"""the picture for the page itself.   python3 card.py out.png"""
import sys, base64
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/receipts']
from calls import *
from PIL import Image
C = '/tmp/live/public/live/cards/receipt-%03d.png'; u = lambda n: 'data:image/png;base64,' + base64.b64encode(open(C % n, 'rb').read()).decode()
pic = lambda n, x, y, w, r: f'<g transform="translate({x} {y}) rotate({r})"><rect x="{-w/2+12}" y="{-w*.625+14}" width="{w}" height="{w*1.25}" fill="#c98a00"/><image href="{u(n)}" x="{-w/2}" y="{-w*.625}" width="{w}" height="{w*1.25}"/></g>'
s = [R(0, 0, 1600, 840, SUN), pic(104, 1010, 470, 420, -9), pic(147, 1430, 480, 420, 8), pic(100, 1216, 430, 470, -1.5), R(0, 716, 1600, 124, INK), T(52, 208, 'find', 214, 700, INK, sp=-10), T(52, 396, 'your', 214, 700, INK, sp=-10), T(52, 584, 'receipt.', 214, 700, RED, sp=-10), T(56, 798, '153 people. $0.00.', 72, 700, CREAM, sp=-2.6), sig(1546, 796, SUN, 48)]
shoot([(svg(''.join(s), 1600, 840), 1600, 840, '/tmp/rcard.png')]); Image.open('/tmp/rcard.png').convert('RGB').resize((1200, 630), Image.LANCZOS).quantize(160, dither=0).save(sys.argv[1])
