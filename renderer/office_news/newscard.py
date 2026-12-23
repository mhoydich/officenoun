"""the poster for the office news.   python3 newscard.py -> out/news.png"""
import sys; sys.path.insert(0, '/tmp/wk/news'); from plates import *; import re
build(); D = {os.path.basename(j[3])[:-4]: j for j in J}
def put(n, x, y, w): s, a, b, _ = D[n]; return re.sub(r'^<svg [^>]*>', f'<svg x="{x}" y="{y}" width="{w}" height="{w * b / a:.1f}" viewBox="0 0 {a} {b}">', s, count=1)
k = 1480 / 1280; X, Y = 60, 716; SP = 1480 * 510 / 1280
stage = [f'<clipPath id="tv"><rect x="{X}" y="{Y}" width="1480" height="{SP + 132:.0f}" rx="34"/></clipPath>', rr(X - 16, Y - 16, 1512, SP + 164, 48, INK), '<g clip-path="url(#tv)">', put('wide', X, Y, 1480), f'<clipPath id="win"><rect x="{X + 420 * k:.1f}" y="{Y + 44 * k:.1f}" width="{440 * k:.1f}" height="{280 * k:.1f}" rx="30"/></clipPath><g clip-path="url(#win)">', put('w-cow', X + 420 * k, Y + 44 * k, 440 * k), '</g>']
stage += [nn('bubble-speech', 'computerblue', 'black', X + 46 * k, Y + (402 - 320) * k, 10 * k, 'tie-red'), nn('lips', 'teal', 'yellow-saturated', X + 914 * k, Y + (402 - 320) * k, 10 * k, 'tie-purple-on-white')]
stage += [R(X, Y + 400 * k, 1480, 200, INK), f'<svg x="{X}" y="{Y}" width="1480" height="{SP:.1f}" viewBox="0 0 1280 510">' + P('M0 510V452Q640 404 1280 452V510Z', BLUE) + P('M0 452Q640 404 1280 452V462Q640 414 0 462Z', SUN) + Z(640, 494, 'the office news', 58, CREAM, 'middle') + '</svg>']
stage += [R(X, Y + SP, 1480, 140, RED), Z(X + 40, Y + SP + 92, "a hundred of them. they're very calm.", 78, CREAM), '</g>']
b = [R(0, 0, 1600, 2000, RED), rays(800, 640, 2400, 18, '#d43e22'), Z(50, 296, 'breaking:', 318, CREAM), Z(46, 650, 'cows.', 440, SUN)] + stage
b += [Z(60, 1652, 'the office news.', 164, CREAM), Z(60, 1756, 'fifteen minutes long, and it starts again', 72, CREAM), Z(60, 1840, 'every fifteen minutes. on until 5 pm pacific.', 72, CREAM), Z(60, 1946, 'officenoun.xyz/live', 72, SUN), Z(1540, 1946, '@officenoun', 44, CREAM, 'end')]
shoot([(svg(''.join(b), 1600, 2000), 1600, 2000, '/tmp/wk/news/out/news.png')])
