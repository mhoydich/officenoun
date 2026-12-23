import sys
from floors import *
from PIL import Image
im = Image.open(sys.argv[1]).convert('RGB').resize((860, 1075), Image.LANCZOS)
b = f'<rect width="1200" height="630" fill="#8fb4ff"/>' + T(52, 190, 'write', 170, 700, INK, sp=-9) + T(52, 340, 'a memo.', 170, 700, INK, sp=-9) + T(58, 420, 'three points,', 46, 500, INK) + T(58, 474, "then you're done.", 46, 500, INK) + T(57, 572, 'officenoun.xyz/memo', 50, 700, '#c92c12', sp=-1) + f'<g transform="translate(690 38) rotate(4)"><rect x="-4" y="-4" width="608" height="758" fill="{INK}"/><image href="{uri(im)}" width="600" height="750"/></g>'
shoot([(svg(b, 1200, 630), 1200, 630, '/tmp/memo_card.png')]); Image.open('/tmp/memo_card.png').convert('RGB').save(sys.argv[2], quality=87)
