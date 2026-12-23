"""a round of tell two, for whoever just played:  python3 round.py N teller told [told2] out.png   (one name short leaves a seat)"""
import sys
from floors import *
from folk import spr
from PIL import Image
n, a, *rest, out = sys.argv[1:]; b = rest[0]; c = rest[1] if len(rest) > 1 else None
P = lambda x: uri(Image.fromarray(x[:, :, [2, 1, 0, 3]])); pix = 'style="image-rendering:pixelated"'
def fit(s, z, w): return min(z, w / (len(s) * .52))
o = f'<rect width="1200" height="1500" fill="{MINT}"/><rect x="50" y="250" width="1100" height="1040" fill="{INK}"/><rect x="66" y="266" width="1068" height="446" fill="{CREAM}"/><rect x="66" y="822" width="526" height="334" fill="{SUN}"/><rect x="608" y="822" width="526" height="334" fill="{PINK}"/><image href="{P(spr(a))}" x="392" y="296" width="416" height="416" {pix}/><image href="{P(spr(b))}" x="185" y="868" width="288" height="288" {pix}/>'
o += f'<image href="{P(spr(c))}" x="727" y="868" width="288" height="288" {pix}/>' if c else f'<path d="M785 916h166v118h-166zM785 1156v-122h166v122" fill="none" stroke="{INK}" stroke-width="8" stroke-dasharray="18 15"/>' + T(868, 1000, '?', 92, 700, INK, 'middle')
o += T(600, 780, '@' + a, fit('@' + a, 62, 1000), 700, CREAM, 'middle') + T(329, 1234, '@' + b, fit('@' + b, 52, 500), 700, CREAM, 'middle') + T(871, 1234, '@' + c if c else 'one seat left', 52, 700, CREAM, 'middle') + T(44, 196, 'tell two.', 190, 700, INK, sp=-9) + T(1150, 190, f'round {n}', 60, 700, INK, 'end') + T(50, 1390, 'officenoun.xyz/two', 74, 700, INK, sp=-2) + T(52, 1448, 'the first one from outside the office.' if n == '1' else 'you get a noun. they each get a noun. then they tell two.', 38, 500, INK)
shoot([(svg(o, 1200, 1500), 1200, 1500, out)])
