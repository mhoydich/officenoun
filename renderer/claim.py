"""the claims window.   python3 claim.py out.png"""
import sys
from badge import *
SKY, DEEP = '#8fb4ff', '#0b1533'
W, H = 1600, 2000
def scene():
    s = [R(0, 0, W, H, CORAL), T(50, 226, 'nothing to', 262, 700, CREAM, sp=-12.8), T(50, 462, 'claim.', 262, 700, CREAM, sp=-12.8)]
    x, y, w, h = 560, 560, 980, 860; s += [R(x - 30, y - 30, w + 60, h + 30, INK), R(x, y, w, 150, SUN), T(x + w / 2, y + 112, 'claims', 118, 700, INK, 'middle', sp=-5), R(x, y + 150, w, h - 150, '#33488f')]
    s += [R(x, y + 150 + i * 62, w, 10, '#263a7c') for i in range(12)] + [R(x + w / 2 - 70, y + h - 34, 140, 16, SUN)]
    s += [f'<g transform="rotate(-4 {x+w/2} {y+470})">{R(x + 150, y + 330, 680, 290, PAPER)}{T(x + w/2, y + 440, "there\'s never been", 74, 700, INK, "middle", sp=-2.8)}{T(x + w/2, y + 520, "anybody here.", 74, 700, INK, "middle", sp=-2.8)}{T(x + w/2, y + 588, "(it was drawn on)", 46, 500, "#7d7663", "middle", sp=-1)}</g>']
    z = 15; s += [R(0, 1420, W, 580, INK), R(0, 1420, W, 24, CREAM), f'<g transform="translate(40 {1420-32*z}) scale({z})" shape-rendering="crispEdges">{noun("officenoun")}</g>']
    s += [T(50, 1566, 'nothing to vote on. nothing to connect.', 80, 700, CREAM, sp=-3), T(50, 1662, "if somebody says there is, they aren't us.", 80, 700, SUN, sp=-3)]
    s += [T(52, 1794, "there's one address:", 58, 500, CREAM, sp=-1.4), R(50, 1826, 1500, 110, '#1b2b66'), T(800, 1897, '8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UKu', 53, 600, CREAM, 'middle', fam='Plex', sp=-1.6)]
    return svg(''.join(s), W, H)
if __name__ == '__main__': shoot([(scene(), W, H, '/tmp/cl.png')]); Image.open('/tmp/cl.png').convert('RGB').quantize(200, dither=0).save(sys.argv[1])
