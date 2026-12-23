"""the reviews are in: what people said while they waited for the holiday special. every word is theirs, from their public replies of december 22 and 23.
python3 highlights.py -> /tmp/hi/reviews.png"""
import sys, os
sys.path[:0] = ['/tmp/live/renderer']; os.chdir('/tmp/live/renderer'); os.makedirs('/tmp/hi', exist_ok=True)
from calls import *
from PIL import Image
W, H = 1600, 2000
def star(x, y, r, c): return '<path d="M' + 'L'.join(f'{x+(r if k%2==0 else r*.42)*math.sin(k*math.pi/5):.1f} {y-(r if k%2==0 else r*.42)*math.cos(k*math.pi/5):.1f}' for k in range(10)) + f'Z" fill="{c}"/>'
def stars(x, y, r=26, c=SUN, n=5): return ''.join(star(x + r + i * r * 2.25, y, r, c) for i in range(n))
JP = lambda x, y, s, z, c, a='start': f'<text x="{x}" y="{y}" font-family="Jost,Noto Sans CJK JP" font-weight="700" font-size="{z}" fill="{c}" text-anchor="{a}">{s}</text>'
def reviews():
    s = [R(0, 0, W, H, '#c92c12')] + [f'<path d="M800 2100L{800+3000*math.cos(a):.0f} {2100+3000*math.sin(a):.0f}L{800+3000*math.cos(a+math.pi/26):.0f} {2100+3000*math.sin(a+math.pi/26):.0f}Z" fill="#d63a1f"/>' for a in [math.pi + k * math.pi / 13 for k in range(13)]]
    s += [R(48, 48, W - 96, 300, INK), R(48, 336, W - 96, 14, '#7d1a0a')]
    for i in range(37): s += [O(84 + i * 39.8, 78, 11, (SUN, '#fff')[i % 2]), O(84 + i * 39.8, 318, 11, ('#fff', SUN)[i % 2])]
    for j in range(1, 6): s += [O(84, 78 + j * 40, 11, (SUN, '#fff')[j % 2]), O(84 + 36 * 39.8, 78 + j * 40, 11, (SUN, '#fff')[j % 2])]
    s += [T(800, 254, 'the reviews are in.', 160, 700, CREAM, 'middle', sp=-7)]
    def q(x, y, w, z, c, who, right=False, zz=46):
        o = T(x, y, w, z, 700, c, 'end' if right else 'start', sp=-z * .045); yy = y + z * .17 + zz * 1.05
        return o + (JP(x - 8, yy, who, zz, '#ffd1b8', 'end') if right else stars(x + 8, yy - 16, 21) + JP(x + 266, yy, who, zz, '#ffd1b8'))
    s += [q(54, 652, '“real???”', 336, CREAM, 'ルナ アリゾナ, order 104')]
    s += [q(60, 950, '“wow thanks sir”', 196, SUN, 'YouDiet, order 62')]
    s += [q(60, 1200, '“bless me”', 152, CREAM, 'Ransi, order 154'), q(W - 60, 1200, '“i\'m late?”', 152, CREAM, 'Collinskey, order 167', True)]
    s += [q(60, 1450, '“okay and wait…”', 122, PINK, 'gusion lee, order 175'), q(60, 1690, '“done boss”', 122, PINK, 'Bram Louis, order 159')]
    z = 17; s += [O(W - 300, 1900, 350, SUN), im('mug', 'red', 'black', W - 300 - 16 * z, H - 118 - 32 * z + 2, z)]
    s += [R(0, H - 118, W, 118, INK), T(60, H - 40, 'the holiday special. still on.', 54, 700, CREAM, sp=-1.7), sig(W - 56, H - 42, SUN, 42)]
    return s
if __name__ == '__main__':
    shoot([(svg(''.join(reviews()), W, H), W, H, '/tmp/hi/reviews.big.png')]); a = Image.open('/tmp/hi/reviews.big.png').convert('RGB'); a.resize((1080, 1350), Image.LANCZOS).save('/tmp/hi/reviews.png'); a.resize((800, 1000), Image.LANCZOS).save('/tmp/hi/reviews.jpg', quality=88)
