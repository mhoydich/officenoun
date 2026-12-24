"""the christmas cards, on a string, and one peg still empty.   python3 cardline.py NAME OUT [seed]"""
import os, sys, random
os.environ.setdefault('SHOTDIR', '/tmp/wk/cardline'); os.makedirs(os.environ['SHOTDIR'], exist_ok=True); sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/train']
import cv2, math
from punch import FACE, b64, noun, Shot, CA
PLAIN = '--plain' in sys.argv; sys.argv = [x for x in sys.argv if x != '--plain']      # --plain: no serial number
name, out = sys.argv[1:3]; r = random.Random(sys.argv[3] if len(sys.argv) > 3 else name); W, H = 1200, 900
T = lambda x, y, z, t, fill='#13204d', w=700, an='start', fam='J', ex='': f'<text x="{x}" y="{y}" font-size="{z}" font-weight="{w}" fill="{fill}" text-anchor="{an}" font-family="{fam}" {ex}>{t}</text>'
img = lambda x, y, s, k: f'<image x="{x}" y="{y}" width="{32 * s}" height="{32 * s}" href="{b64(noun(k, s))}" style="image-rendering:pixelated"/>'
o = ['<defs>' + FACE + f'</defs><rect width="{W}" height="{H}" fill="#c92c12"/>' + ''.join(f'<rect x="{x}" width="40" height="{H}" fill="#b8260e"/>' for x in range(0, W, 80)) + f'<rect y="748" width="{W}" height="152" fill="#0b1533"/><rect y="738" width="{W}" height="14" fill="#fbf8f0"/>']; a = o.append
sag = lambda x, y0, d: y0 + d * (1 - ((x - 600) / 640) ** 2)
def peg(x, y): return f'<rect x="{x - 8}" y="{y - 22}" width="16" height="52" rx="4" fill="#e3b57c"/><path d="M{x - 8} {y - 2}h16" stroke="#7c4a22" stroke-width="4"/>'
def card(x, y, w, h, c, art, t): return f'<g transform="rotate({t} {x} {y})"><rect x="{x - w / 2 + 6}" y="{y + 9}" width="{w}" height="{h}" fill="#0b1533" opacity=".28"/><rect x="{x - w / 2}" y="{y}" width="{w}" height="{h}" fill="{c}"/>' + art + '</g>' + peg(x, y)
tree = lambda x, y: f'<path d="M{x} {y + 34}l58 84h-32l44 62H{x - 70}l44 -62h-32z" fill="#2f8f78"/><rect x="{x - 10}" y="{y + 180}" width="20" height="22" fill="#7c4a22"/><circle cx="{x}" cy="{y + 32}" r="11" fill="#ffb81f"/>' + ''.join(f'<circle cx="{x + dx}" cy="{y + dy}" r="7" fill="{c}"/>' for dx, dy, c in ((-20, 100, '#ff9fb0'), (18, 122, '#ffb81f'), (-34, 160, '#8fb4ff'), (30, 164, '#ff5f3f')))
star = lambda x, y: '<path d="M' + 'L'.join(f'{x + math.sin(k * math.pi / 5) * (72 if k % 2 == 0 else 30):.1f} {y + 108 - math.cos(k * math.pi / 5) * (72 if k % 2 == 0 else 30):.1f}' for k in range(10)) + 'Z" fill="#ffb81f"/>'
flake = lambda x, y: ''.join(f'<path d="M{x} {y + 104}l{math.cos(k * math.pi / 3) * 66:.1f} {math.sin(k * math.pi / 3) * 66:.1f}" stroke="#fff" stroke-width="9" stroke-linecap="round"/>' for k in range(6))
candle = lambda x, y: f'<rect x="{x - 20}" y="{y + 90}" width="40" height="96" fill="#ffeecb"/><path d="M{x} {y + 36}q22 28 0 48q-22 -20 0 -48z" fill="#ffb81f"/><rect x="{x - 42}" y="{y + 184}" width="84" height="14" rx="5" fill="#ffb81f"/>'
sock = lambda x, y: f'<path d="M{x - 26} {y + 40}h52v78l46 30q18 16 2 36q-14 12 -36 4l-52 -30q-12 -8 -12 -22z" fill="#ff5f3f"/><rect x="{x - 34}" y="{y + 30}" width="68" height="28" rx="6" fill="#fbf8f0"/>'
who = lambda k, s=5: (lambda x, y: img(x - 16 * s, y + 34, s, k))
for y0, d, row in ((92, 62, [(150, '#fbf8f0', tree), (372, '#13204d', star), (600, '#79d3bd', who(('red', 'snowman', 'square-black'))), (828, '#8fb4ff', flake), (1050, '#ffeecb', who(('teal', 'moose', 'square-red')))]), (402, 62, [(150, '#ff9fb0', who(('gold', 'owl', 'square-blue'))), (372, '#79d3bd', sock), (600, None, None), (828, '#2f8f78', candle), (1050, '#ffb81f', who(('purple', 'penguin' if False else 'fox', 'square-black')))])):
    a('<path d="M-10 ' + ' '.join(f'{"L" if x else ""}{x if x else ""} {sag(x, y0, d):.1f}' for x in range(0, 1240, 40)).strip() + '" stroke="#fbf8f0" stroke-width="5" fill="none"/>')
    for x, c, art in row:
        y = sag(x, y0, d)
        if c is None:
            a(f'<rect x="{x - 88}" y="{y + 6}" width="176" height="226" fill="none" stroke="#ffeecb" stroke-width="5" stroke-dasharray="16 14"/>' + T(x, y + 112, 44 if len(name) < 8 else 32, name, '#ffeecb', 700, 'middle') + T(x, y + 152, 28, 'goes here', '#ffeecb', 500, 'middle') + peg(x, y)); continue
        a(card(x, y, 176, 226, c, art(x, y), r.choice([-3, -2, 1, 2, 3])))
a(T(48, 826, 58, 'we’d only want a card.', '#ffeecb', ex='letter-spacing="-1.5"') + (T(48, 870, 28, 'any size. we’ve kept you a peg.', '#8fb4ff', 500) if PLAIN else T(48, 870, 21, 'serial no. ' + CA, '#8fb4ff', 500, fam="'IBM Plex Mono'")) + T(1152, 868, 34, '@officenoun', '#ffb81f', 700, 'end'))
with Shot() as h: im = h.svg(W, H, ''.join(o), 'cardline', False)[..., :3]
cv2.imwrite(out, im, [1, 90]); print(out, os.path.getsize(out))
