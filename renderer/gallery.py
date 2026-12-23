"""the gallery: other people's pictures that belong to everybody now, and one that does in nine days. a white wall, a label, and somebody looking.
the paintings are flat photographs from wikimedia commons of works in the public domain; the ones we don't have the right to show, we don't show.   python3 gallery.py [dali malevich starry mondrian]"""
import sys, os, base64, io
sys.path[:0] = ['/tmp/live/renderer']; os.chdir('/tmp/live/renderer'); os.makedirs('/tmp/hi', exist_ok=True)
from calls import *
from PIL import Image
W, H = 1600, 2000; WALL, OAK = '#efeae0', '#cfa06c'
def pic(p, box=None, w=1500):
    a = Image.open(p).convert('RGB'); a = a.crop(box) if box else a; a = a.resize((w, round(w * a.size[1] / a.size[0])), Image.LANCZOS); b = io.BytesIO(); a.save(b, 'JPEG', quality=93); return 'data:image/jpeg;base64,' + base64.b64encode(b.getvalue()).decode(), a.size[1] / a.size[0]
def room():
    s = [f'<defs><radialGradient id="l" cx="50%" cy="26%" r="75%"><stop offset="0" stop-color="#fffdf8"/><stop offset=".6" stop-color="{WALL}"/><stop offset="1" stop-color="#d9d1c2"/></radialGradient><filter id="sh" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="26" stdDeviation="22" flood-color="#3a2f20" flood-opacity=".34"/></filter><filter id="s2" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="8" stdDeviation="7" flood-color="#3a2f20" flood-opacity=".28"/></filter><linearGradient id="fl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b98a58"/><stop offset=".5" stop-color="{OAK}"/></linearGradient></defs>', f'<rect width="{W}" height="{H}" fill="url(#l)"/>']
    s += [R(0, 1716, W, 30, '#fffdf8'), R(0, 1744, W, 256, 'url(#fl)')] + [f'<path d="M{800+(x-800)*.62:.0f} 1744L{x} 2000" stroke="#a87a4a" stroke-width="4"/>' for x in range(-1000, 2800, 250)] + [f'<path d="M0 {y}H{W}" stroke="#a87a4a" stroke-width="2" opacity=".35"/>' for y in (1800, 1880)]
    return s
def frame(x, y, w, h, inside, c='#1d1a16', t=26, mat=0):
    s = f'<g filter="url(#sh)">{R(x - t - mat, y - t - mat, w + 2 * (t + mat), h + 2 * (t + mat), c)}</g>'; s += R(x - mat, y - mat, w + 2 * mat, h + 2 * mat, '#fbf8f0') if mat else ''
    return s + inside
def label(x, y, w, lines, h):
    s = f'<g filter="url(#s2)">{R(x, y, w, h, "#fffefb")}</g>'; yy = y
    for txt, z, wt, c, gap in lines: yy += gap; s += T(x + 36, yy, txt, z, wt, c, sp=-z * .028)
    return s
def visitor(h, b, g, x, z=17, foot=1888): return f'<ellipse cx="{x+16*z}" cy="{foot-4}" rx="{8*z}" ry="{1.1*z}" fill="#6e4c28" opacity=".45"/>' + im(h, b, g, x, foot - 32 * z, z)
who = lambda n, t, m: [(n, 66, 700, '#1b1b1b', 90), (t, 54, 500, '#1b1b1b', 72), (m, 42, 500, '#77716a', 60)]
sg = lambda: sig(W - 44, H - 34, '#5d4022', 38)
def dali():
    x, y, w, h = 210, 170, 1180, 860; s = room() + [frame(x, y, w, h, R(x, y, w, h, '#e6dfd1') + R(x, y, w, 22, '#cfc6b4'), '#6b4a1f', 44)]
    s += [O(800, 330, 13, '#3a2f20'), f'<path d="M800 330L520 520M800 330L1080 520" stroke="#3a2f20" stroke-width="7" fill="none"/>', f'<g transform="rotate(-2.4 800 640)"><g filter="url(#s2)">{R(430, 508, 740, 300, "#c92c12")}</g>{R(448, 526, 704, 264, "none", "stroke=#ffeecb stroke-width=6".replace("=#", chr(61) + chr(34) + "#").replace(" stroke-width=6", chr(34) + " stroke-width=" + chr(34) + "6" + chr(34)))}{T(800, 636, "back in", 124, 700, CREAM, "middle", sp=-5)}{T(800, 756, "nine days", 134, 700, CREAM, "middle", sp=-5.6)}</g>']
    s += [visitor('watch', 'teal', 'black', 36), label(620, 1112, 940, who('salvador dalí', 'the persistence of memory, 1931', 'oil on canvas. the museum of modern art, new york') [:2] + [('oil on canvas. moma, new york.', 42, 500, '#77716a', 60), ('it takes a picture 95 years to', 60, 700, '#1b1b1b', 104), ('belong to everybody. this one', 60, 700, '#1b1b1b', 70), ('has nine days left.', 60, 700, '#1b1b1b', 70)], 516), sg()]; return s
def malevich():
    d, r = pic('/tmp/pd/malevich.jpg', (52, 60, 1556, 1604), 1300); w = 900; h = w * r; x, y = 350, 120
    return room() + [frame(x, y, w, h, f'<image href="{d}" x="{x}" y="{y}" width="{w}" height="{h:.0f}"/>', '#2b2620', 14), visitor('cottonball', 'grayscale-1', 'black', 30), label(620, 1176, 940, who('kazimir malevich', 'white on white, 1918', 'oil on canvas. moma, new york.') + [('we asked if it was finished.', 60, 700, '#1b1b1b', 104), ("it's been finished since 1918.", 60, 700, '#1b1b1b', 70)], 446), sg()]
def starry():
    d, r = pic('/tmp/pd/starry.jpg', None, 1700); w = 1270; h = w * r; x, y = 165, 90
    return room() + [frame(x, y, w, h, f'<image href="{d}" x="{x}" y="{y}" width="{w}" height="{h:.0f}"/>', '#8a6426', 34), visitor('moon', 'computerblue', 'black', 30), label(620, 1186, 940, who('vincent van gogh', 'the starry night, 1889', 'oil on canvas. moma, new york.') + [("they're still arguing about which", 58, 700, '#1b1b1b', 102), ("night it was. tonight's easier.", 58, 700, '#1b1b1b', 68), ('look up at 5:28.', 58, 700, '#1b1b1b', 68)], 506), sg()]
def mondrian():
    d, r = pic('/tmp/pd/mondrian.jpg', (30, 28, 1254, 1266), 1600); h = 1600 * r; k = 1600 / 612; Y = lambda y: (y - 14) * k; X = lambda x: (x - 15) * k
    st = lambda a, b, g, cx, fy, z: im(a, b, g, cx - 16 * z, fy - 32 * z, z)
    s = [R(0, 0, W, H, '#fbfaf6'), f'<image href="{d}" x="0" y="0" width="1600" height="{h:.0f}"/>']
    s += [st('couch', 'computerblue', 'black', X(396), Y(462), 32), st('bonsai', 'teal', 'black', X(79), Y(199), 10), st('pillow', 'purple', 'black', X(79), Y(461), 10), st('toiletpaper-full', 'gold', 'black', X(79), Y(632), 10), st('toaster', 'red', 'black', X(262), Y(633), 11), st('mug', 'green', 'black', X(462), Y(633), 11), st('mouse', 'red', 'black', X(604), Y(633), 3)]
    y = h + 6; return s + [R(0, y, W, H - y, '#fbfaf6'), T(52, y + 92, 'piet mondrian', 66, 700, '#1b1b1b', sp=-1.9), T(52, y + 158, 'composition in red, blue and yellow, 1930. oil on canvas.', 44, 500, '#77716a', sp=-1.1), T(52, y + 262, "we've moved in.", 84, 700, '#1b1b1b', sp=-3), T(52, y + 348, 'the mouse got the yellow one.', 84, 700, '#c92c12', sp=-3), sig(W - 44, H - 34, '#1b1b1b', 38)]
A = dict(dali=dali, malevich=malevich, starry=starry, mondrian=mondrian)
if __name__ == '__main__':
    q = sys.argv[1:] or list(A); shoot([(svg(''.join(A[k]()), W, H), W, H, f'/tmp/hi/g-{k}.big.png') for k in q])
    for k in q: a = Image.open(f'/tmp/hi/g-{k}.big.png').convert('RGB'); a.resize((1080, 1350), Image.LANCZOS).save(f'/tmp/hi/g-{k}.png'); a.resize((720, 900), Image.LANCZOS).save(f'/tmp/hi/g-{k}.jpg', quality=88)
    o = Image.new('RGB', (740 * len(q), 900), '#fff'); [o.paste(Image.open(f'/tmp/hi/g-{k}.jpg'), (i * 740, 0)) for i, k in enumerate(q)]; o.save('/tmp/hi/g-all.jpg', quality=86)
