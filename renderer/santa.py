"""five christmas pieces by christina savvatianou, framed.   python3 santa.py out.jpg   (needs /tmp/santa/*.png from objkt)"""
import sys, base64, io
from badge import *
W, H = 1600, 2000
def pic(k, s):
    a = Image.open(f'/tmp/santa/{k}.png').convert('RGB').resize((s, s), Image.LANCZOS); b = io.BytesIO(); a.save(b, 'PNG'); return 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode()
def fr(k, x, y, s, n): return R(x + 9, y + 11, s, s, '#8f70d8') + R(x, y, s, s, CREAM) + f'<image href="{pic(k, s-24)}" x="{x+12}" y="{y+12}" width="{s-24}" height="{s-24}"/>' + T(x + 2, y + s + 44, n, 40 if s > 600 else 34, 700, INK, sp=-1.2)
def scene():
    s = [R(0, 0, W, H, '#b79bff'), T(48, 196, "christina made some", 178, 700, INK, sp=-8.8), T(48, 366, 'more for the tree.', 178, 700, INK, sp=-8.8)]
    s += [fr(53498, 48, 428, 742, 'santa comes to athens'), fr(53501, 810, 428, 742, 'elves plotting in the desert')]
    s += [fr(53499, 48, 1244, 490, 'make a wish and lets be friends'), fr(53500, 555, 1244, 490, 'santa on the beach'), fr(53502, 1062, 1244, 490, 'all cats are beautiful')]
    s += [R(0, 1812, W, 188, INK), T(48, 1892, 'free. reply with a name and your .tez,', 66, 700, CREAM, sp=-2.3), T(48, 1966, 'and she\'ll send it herself. @paraxenod', 66, 700, '#b79bff', sp=-2.3)]
    return svg(''.join(s), W, H)
if __name__ == '__main__': shoot([(scene(), W, H, '/tmp/snt.png')]); Image.open('/tmp/snt.png').convert('RGB').save(sys.argv[1], quality=92, subsampling=0)
