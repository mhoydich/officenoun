"""the badge everybody gets with their desk.   python3 deskbadge.py [N ...]"""
import os, sys
os.environ.setdefault('SHOTDIR', '/tmp/wk/badges/shot'); os.makedirs(os.environ['SHOTDIR'], exist_ok=True); sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/train', '/tmp/wk/badges']
import cv2, numpy as np, random, textwrap
from punch import FACE, b64, noun, Shot, CA
from list import L
W, H = 1200, 760; INK = '#13204d'
WALL = [('#ff7a5c', '#c92c12'), ('#ffb81f', '#d98500'), ('#79d3bd', '#2f8f78'), ('#8fb4ff', '#33488f'), ('#ff9fb0', '#d4506a'), ('#b79bff', '#6b48c8'), ('#13204d', '#33488f'), ('#ffe08a', '#e0a24a')]
BODY = ['teal', 'red', 'computerblue', 'gold', 'grayscale-7', 'darkbrown', 'purple', 'green', 'peachy-B', 'hotbrown', 'blue-sky', 'magenta']; GL = ['square-black', 'square-red', 'square-blue', 'square-magenta', 'square-orange', 'square-green', 'square-smoke', 'square-watermelon', 'square-frog-green', 'square-yellow-orange-multi']
T = lambda x, y, z, t, fill=INK, w=700, an='start', fam='J', ex='': f'<text x="{x}" y="{y}" font-size="{z}" font-weight="{w}" fill="{fill}" text-anchor="{an}" font-family="{fam}" {ex}>{t}</text>'
def look(i):
    r = random.Random(i * 77 + 5); a = L[i][0]
    for _ in range(40):
        k = (r.choice(BODY), a, r.choice(GL))
        try: return noun(k, 13), k
        except Exception: continue
    raise SystemExit('no noun for ' + a)
def badge(h, i):
    a, head, job = L[i]; bg, dk = WALL[(i * 5) % 8]; im, k = look(i); r = random.Random(i); o = []; p = o.append; tilt = r.uniform(-2.2, 2.2)
    p('<defs>' + FACE + '</defs>' + f'<rect width="{W}" height="{H}" fill="{bg}"/>')
    p(f'<g transform="rotate({tilt:.2f} 600 0)"><path d="M520 -60L586 96H614L680 -60H640L600 40L560 -60Z" fill="{dk}"/><rect x="574" y="70" width="52" height="60" rx="10" fill="#c9cede"/><rect x="586" y="112" width="28" height="42" rx="8" fill="#8a92ad"/>')
    p(f'<rect x="112" y="128" width="976" height="560" rx="34" fill="#000" opacity=".2" transform="translate(9 14)"/><rect x="112" y="128" width="976" height="560" rx="34" fill="#fbf8f0"/><rect x="540" y="146" width="120" height="22" rx="11" fill="{bg}"/>')
    p(f'<rect x="150" y="196" width="416" height="416" fill="{"#d5d7e1" if i % 2 else "#e1d7d5"}"/><image x="150" y="196" width="416" height="416" href="{b64(im)}" style="image-rendering:pixelated"/>')
    first, _, rest = head.partition(' '); glued = first + '\u00a0' + rest if first in ('a', 'an', 'the') else head; hl = [t.replace('\u00a0', ' ') for t in textwrap.wrap(glued, 11, break_long_words=False, break_on_hyphens=False)] if i >= 9 else [head]; z1 = 28 if len(hl) > 2 else 32 if i >= 99 else 34
    p(T(606, 238, 34, 'office noun', dk) + T(1048, 238, 34, 'desk', INK, 500, 'end') + T(1052, 404 if i < 99 else 382, 182 if i < 99 else 150, str(i + 1), INK, 700, 'end', ex='letter-spacing="-8"') + T(606, 300, 30, 'head', '#8a8fa6', 500) + ''.join(T(606, 340 + n * (z1 + 3), z1, t, INK, 700) for n, t in enumerate(hl)))
    lines = textwrap.wrap(job, 19); z = 48 if len(lines) < 3 else 41; p(T(606, 470, 30, 'job', '#8a8fa6', 500) + ''.join(T(606, 518 + n * (z + 5), z, t, INK, 700) for n, t in enumerate(lines)))
    p(T(150, 654, 19, 'serial no. ' + CA, '#8a7a66', 500, fam="'IBM Plex Mono'") + T(1048, 656, 28, '@officenoun', dk, 700, 'end') + '</g>')
    q = h.svg(W, H, ''.join(o), 'b', False)[..., :3]; cv2.imwrite(f'/tmp/wk/badges/out/badge-{i + 1:03d}.jpg', q, [1, 82]); return q
if __name__ == '__main__':
    N = [int(x) - 1 for x in sys.argv[1:]] or range(len(L))
    with Shot() as h:
        for i in N: badge(h, i)
