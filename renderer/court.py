"""pizza v. pineapple.   python3 court.py attorney out.png"""
import sys
from badge import *
def court(h, W=1600, H=1240):
    fl = 1010; z = 8.6; S = 32 * z; s = [R(0, 0, W, H, '#33488f')]
    s.append(''.join(R(x, 250, 74, fl - 250, '#3d549f') + R(x - 14, 250, 102, 26, '#4a62b3') + R(x - 14, fl - 26, 102, 26, '#4a62b3') for x in (60, 420, 1106, 1466)))
    s.append(R(0, 0, W, 226, INK) + T(56, 166, 'pizza v. pineapple', 158, 700, CREAM, sp=-7.4))
    def stand(x, w, hh, k, d, t, tc=INK): return R(x, fl - hh, w, hh, k) + R(x - 12, fl - hh, w + 24, 24, d) + T(x + w / 2, fl - hh / 2 + 30, t, 50, 700, tc, 'middle', sp=-1.2)
    s.append(stand(40, 610, 168, CREAM, '#e7cf9a', 'the defense') + stand(676, 300, 400, CORAL, '#d8482b', 'the judge', CREAM) + stand(1002, 558, 168, CREAM, '#e7cf9a', 'the pizza'))
    N_ = lambda a, x, base: f'<image href="{a}" x="{x}" y="{base-S}" width="{S}" height="{S}" {PIX}/>'
    s.append(f'<g transform="translate(64 {fl-168-S}) scale({z})" shape-rendering="crispEdges">{noun(h)}</g>')
    s.append(N_(N('pineapple', 'body-teal', 'tie-black-on-white', 'square-blue'), 352, fl - 168) + N_(N('gavel', 'body-grayscale-1', 'bling-gold-ingot', 'square-black'), 826 - S / 2, fl - 400) + N_(N('pizza', 'body-red', 'tie-red', 'square-green-blue-multi'), 1281 - S / 2, fl - 168))
    s.append(R(0, fl, W, H - fl, SUN) + T(56, fl + 160, 'the defense rests.', 158, 700, INK, sp=-7.4))
    return svg(''.join(s), W, H), W, H
if __name__ == '__main__':
    a, W, H = court(sys.argv[1]); shoot([(a, W, H, '/tmp/ct.png')]); Image.open('/tmp/ct.png').convert('RGB').quantize(200, dither=0).save(sys.argv[2])
