"""pick a number. two thirds of the average, on the stairs.   python3 thirds.py out.png"""
import sys, math
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/penny']
from crates import *
from striker import pull
from daypass import N as NN
W8, H8 = 1600, 2000; BL, PKK, CR8, YL, NV8 = '#2541b2', '#ff7f9c', '#fbf3df', '#ffc531', '#13204d'
def T8(x, y, s, z, w=700, f=NV8, a='start', sp=None): return f'<text x="{x}" y="{y}" font-family="Jost" font-weight="{w}" font-size="{z}" fill="{f}" text-anchor="{a}" letter-spacing="{-z*.03 if sp is None else sp}">{html.escape(s, quote=False)}</text>'
STEPS = [(100, ('i like a hundred.',), ('thumbsup', 'red', 'black')), (50, ('i went for', 'the middle.'), ('cone', 'teal', 'red')), (33, ('two thirds of', 'the middle.'), ('mug', 'gold', 'black')),
         (22, ('they’ll all say 33.', 'so, 22.'), ('fox', 'purple', 'black')), (15, ('they’ll all say 22.',), ('owl', 'peachy-a', 'red')), (0, ('0. i’ve done', 'the reading.'), ('brain', 'green', 'black'))]
def art():
    n = len(STEPS); sw = W8 / n; y0, dy = 832, 174; o = [R(0, 0, W8, H8, CR8)]
    d = f'M{W8} {y0}'
    for i in range(n): x = W8 - (i + 1) * sw; d += f'H{x:.1f}' + (f'V{y0+(i+1)*dy}' if i < n - 1 else '')
    o += [f'<path d="{d}V{H8}H{W8}Z" fill="{BL}"/>']
    for i, (v, say, who) in enumerate(STEPS):
        x = W8 - (i + 1) * sw; y = y0 + i * dy; o += [R(x, y, sw, 15, YL)]
        o.append(T8(x + sw / 2, y + 122, str(v), 112, 700, CR8, 'middle'))
        z = 7.1; nx = x + sw / 2 - 16 * z; o.append(f'<image href="{NN(who[0], "body-"+who[1], "none", "square-"+who[2])}" x="{nx:.1f}" y="{y-32*z:.1f}" width="{32*z:.1f}" height="{32*z:.1f}" {PIX}/>')
        lh = 50; w = max(ImageFont.truetype('/tmp/crt/jost.ttf', 44).getlength(s) for s in say) * .98 + (40 if v == 0 else 58); h = lh * len(say) + 34; bx = min(max(18, x + sw / 2 - w * .62), W8 - 18 - w); by = y - 32 * z - h - 26; tipx = x + sw / 2
        o += [f'<rect x="{bx:.0f}" y="{by:.0f}" width="{w:.0f}" height="{h}" rx="26" fill="#fff" stroke="{NV8}" stroke-width="7"/><path d="M{tipx-22:.0f} {by+h-5:.0f}L{tipx+4:.0f} {by+h+27:.0f}L{tipx+24:.0f} {by+h-5:.0f}Z" fill="#fff" stroke="{NV8}" stroke-width="7" stroke-linejoin="round"/><rect x="{tipx-20:.0f}" y="{by+h-12:.0f}" width="42" height="10" fill="#fff"/>'] + [T8(bx + w / 2, by + 52 + k * lh, s, 44, 700, NV8, 'middle') for k, s in enumerate(say)]
    o += [T8(58, 254, 'pick a', 262, 700, '#e23f63', sp=-12), T8(58, 470, 'number.', 262, 700, '#e23f63', sp=-12)]
    o += [T8(1548, 1590, 'everybody picks one, 0 to 100.', 63, 700, CR8, 'end'), T8(1548, 1668, 'whoever’s closest to two thirds', 63, 700, YL, 'end'), T8(1548, 1746, 'of the average wins.', 63, 700, YL, 'end'), T8(1548, 1850, 'how far down do you go?', 52, 500, CR8, 'end'), T8(1548, 1944, '@officenoun', 44, 700, CR8, 'end')]
    return svg(''.join(o), W8, H8)
if __name__ == '__main__':
    if not os.path.exists('/tmp/crt/jost.ttf'):
        from fontTools.ttLib import TTFont
        f = TTFont('/tmp/live/public/lights/jost-latin-700-normal.woff2'); f.flavor = None; f.save('/tmp/crt/jost.ttf')
    shoot([(art(), W8, H8, '/tmp/crt/thirds.png')]); a = cv2.imread('/tmp/crt/thirds.png'); cv2.imwrite(sys.argv[1], cv2.resize(a, (1080, 1350), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_PNG_COMPRESSION, 6])
