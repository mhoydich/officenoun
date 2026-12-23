"""the office shares one stapler.   python3 onestapler.py out.png"""
import sys
from badge import *
W, H = 1600, 2000
im = lambda h, b, g, x, y, z: f'<image href="{N(h, "body-" + b, "none", "square-" + g)}" x="{x:.1f}" y="{y:.1f}" width="{32*z:.1f}" height="{32*z:.1f}" {PIX}/>'
def scene():
    s = [R(0, 0, W, H, '#8fb4ff'), T(48, 224, 'the swarm shares', 200, 700, INK, sp=-10.2), T(48, 420, 'one token.', 200, 700, INK, sp=-10.2), T(48, 664, 'the office shares', 200, 700, CREAM, sp=-10.2), T(48, 860, 'one stapler.', 200, 700, CREAM, sp=-10.2)]
    B = [('fax-machine', 'computerblue', 'red'), ('mug', 'gold', 'blue'), ('panda', 'green', 'black'), ('laptop', 'purple', 'black'), ('calendar', 'teal', 'red'), ('noodles', 'red', 'black')]
    z = 7.9
    for i, (h, b, g) in enumerate(B): s.append(im(h, b, g, 14 + i * 264, 1450 - 32 * z, z))
    s += [R(0, 1450, W, 40, '#0b1533'), R(0, 1490, W, 510, INK), R(0, 1450, W, 12, BLUE)]
    s += [f'<ellipse cx="800" cy="1838" rx="260" ry="20" fill="#0b1533"/>', im('stapler', 'red', 'black', 800 - 16 * 11.4, 1840 - 32 * 11.4, 11.4)]
    s += [T(52, 1944, "there's a sign-up sheet.", 70, 700, SUN, sp=-2.6)]
    return svg(''.join(s), W, H)
if __name__ == '__main__': shoot([(scene(), W, H, '/tmp/os.png')]); Image.open('/tmp/os.png').convert('RGB').quantize(200, dither=0).save(sys.argv[1])
