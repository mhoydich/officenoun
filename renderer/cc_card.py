import sys
from floors import *
from PIL import Image
im = Image.open(sys.argv[1]).convert('RGB').resize((1000, 1250), Image.LANCZOS)
b = f'<rect width="1200" height="630" fill="#ffb3bf"/>' + T(50, 170, 'every coin', 118, 700, INK, sp=-6) + T(50, 276, 'should have', 118, 700, INK, sp=-6) + T(50, 382, 'a card.', 118, 700, INK, sp=-6) + T(56, 462, 'who made it, what they hold,', 38, 500, INK) + T(56, 508, 'where to go.', 38, 500, INK) + T(55, 588, 'officenoun.xyz/card', 46, 700, '#c92c12', sp=-1) + f'<g transform="translate(676 34) rotate(3)"><rect x="-4" y="-4" width="608" height="758" fill="{INK}"/><image href="{uri(im)}" width="600" height="750"/></g>'
shoot([(svg(b, 1200, 630), 1200, 630, '/tmp/cc_card.png')]); Image.open('/tmp/cc_card.png').convert('RGB').save(sys.argv[2], quality=87)
