"""one picture per floor, for posts that make sense on any day; and the office's own round one"""
import sys
from floors import *
from folk import spr
from PIL import Image
out = sys.argv[1]; W, H = 1280, 720; big = lambda s: s.replace(f'width="{W}" height="{H}">', f'width="{W * 2}" height="{H * 2}">', 1); jobs = []
for f in FLOORS[:-1]:
    fg = f['fg']; b = f'<rect width="{W}" height="{H}" fill="{f["bg"]}"/>' + T(1232, 590, f['n'], 470, 700, fg, 'end', sp=-16).replace('<text ', '<text opacity=".16" ') + f'<rect y="600" width="{W}" height="120" fill="{INK}"/><rect y="600" width="{W}" height="7" fill="{CREAM}"/><g transform="translate(500 270) scale(1.65)">{prop(f["prop"])}</g>' + T(56, 140, f['name'], 122, 700, fg, sp=-4) + T(62, 200, f['line'], 46, 500, fg, sp=-.5) + T(60, 682, f['url'], 62, 700, SUN, sp=-1.5) + f'<image href="{uri(sprite(f))}" x="96" y="248" width="352" height="352" style="image-rendering:pixelated"/>'
    jobs.append((big(svg(b, W, H)), W * 2, H * 2, f'/tmp/floor{f["n"]}.png'))
P = lambda a: uri(Image.fromarray(a[:, :, [2, 1, 0, 3]])); A, B = 'zabo_Lasagesse', 'paraxenod'; pix = 'style="image-rendering:pixelated"'
o = f'<rect width="1200" height="1500" fill="{SUN}"/><rect x="50" y="250" width="1100" height="1040" fill="{INK}"/><rect x="66" y="266" width="1068" height="446" fill="{CREAM}"/><rect x="66" y="822" width="526" height="334" fill="{MINT}"/><rect x="608" y="822" width="526" height="334" fill="{PINK}"/><image href="{ROOF}" x="392" y="296" width="416" height="416" {pix}/><image href="{P(spr(A))}" x="185" y="868" width="288" height="288" {pix}/><image href="{P(spr(B))}" x="727" y="868" width="288" height="288" {pix}/>'
o += T(600, 780, 'office noun', 62, 700, CREAM, 'middle') + T(329, 1234, '@' + A, 52, 700, CREAM, 'middle') + T(871, 1234, '@' + B, 52, 700, CREAM, 'middle') + T(44, 196, 'tell two.', 190, 700, INK, sp=-9) + T(1150, 190, 'round 0', 60, 700, INK, 'end') + T(50, 1390, 'officenoun.xyz/two', 74, 700, INK, sp=-2) + T(52, 1448, 'you get a noun. they each get a noun. then they tell two.', 38, 500, INK)
jobs.append((svg(o, 1200, 1500), 1200, 1500, '/tmp/round.png')); shoot(jobs)
import os; os.makedirs(out, exist_ok=True)
for n in '654321': Image.open(f'/tmp/floor{n}.png').convert('RGB').resize((1920, 1080), Image.LANCZOS).quantize(128, dither=0).save(f'{out}/floor-{n}.png')
Image.open('/tmp/round.png').convert('RGB').quantize(128, dither=0).save(f'{out}/round-0.png')
