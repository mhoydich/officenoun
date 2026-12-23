"""somebody was promised an awesome robot. we found the order.   python3 latebot.py handle out.png"""
import sys
from badge import *
K, G, RED = '#1c2130', '#5b6274', '#c92c12'
def scene(h, W=1600, H=1140):
    P = lambda x, y, s, z, c=K, a='start', sp=0: T(x, y, s, z, 600, c, a, sp=sp, fam='Plex')
    s = [R(0, 0, W, H, '#8fb4ff'), R(74, 72, 1472, 1016, '#13204d', ).replace('/>', ' fill-opacity=".25"/>'), R(56, 52, 1472, 1016, '#fbf8f0')]
    s.append(P(112, 142, 'OFFICE OF ROBOTS', 42, sp=2) + P(1472, 142, 'ORDER 000001', 42, a='end', sp=2) + R(112, 170, 1360, 10, K) + R(112, 188, 1360, 3, K))
    for i, (k, v) in enumerate((('ONE', 'awesome robot'), ('ORDERED BY', '@' + h + ', when small'), ('PROMISED FOR', 'the future'), ('WHAT IT DOES', ''))):
        y = 262 + i * 158; s.append(P(112, y, k, 30, G, sp=1.5) + P(112, y + 70, v, 50) + R(112, y + 94, 850, 3, K))
    s.append(f'<rect x="1040" y="236" width="432" height="470" fill="#e7ecf7" stroke="{K}" stroke-width="5"/>' + f'<g transform="translate(1040 {706-432-2}) scale(13.5)" shape-rendering="crispEdges">{noun(h)}</g>' + P(1256, 756, 'STILL WAITING', 32, G, 'middle', 1.5))
    s.append(f'<g transform="rotate(-9 1180 900)"><rect x="960" y="822" width="470" height="150" fill="none" stroke="{RED}" stroke-width="11"/>' + P(1201, 938, 'LATE', 128, RED, 'middle', 12) + '</g>')
    s.append(P(112, 928, 'sorry about the', 42, G) + P(112, 986, 'humanoid one.', 42, G))
    return svg(''.join(s), W, H), W, H
if __name__ == '__main__':
    a, W, H = scene(sys.argv[1]); shoot([(a, W, H, '/tmp/lb.png')]); Image.open('/tmp/lb.png').convert('RGB').quantize(160, dither=0).save(sys.argv[2])
