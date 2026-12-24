"""the twelve days of christmas, as deliveries.   python3 days.py DAY out.png   (or: heads out.png)"""
import sys, base64
A = sys.argv[1:]; sys.argv = ['x']; sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/fifteen', '/tmp/live/renderer/receipts']
import numpy as np, cv2
from show import PART, folk
from playwright.sync_api import sync_playwright
W, H = 1600, 2000; INK, CREAM, WOOD, WOOD2, WOOD3, RED, SUN = '#0f1c36', '#ffeecb', '#e0ad70', '#bf8748', '#8f5f2e', '#c92c12', '#ffb81f'
# day: what was ordered, what came, the heads, label on each, stamp (two lines), wall, disc, floor
DAYS = {
    1: ('a partridge in a pear tree', '1 and 1', ['raven', 'fir'], ['partridge', 'pear tree'], ('close', 'enough'), ('#e9573f', '#f2705a', '#a8331f')),
    2: ('2 turtle doves', '2', ['duck', 'ducky'], ['turtle dove'] * 2, ('close', 'enough'), ('#2b5bd0', '#3f70e4', '#1d3f9c')),
    3: ('3 french hens', '3', ['chicken'] * 3, ['french hen'] * 3, ("they won't", 'say'), ('#1f8a70', '#2fa186', '#125b49')),
    4: ('4 calling birds', '4', ['cordlessphone'] * 4, ['calling bird'] * 4, ('they', 'call'), ('#7b5cc9', '#9074dc', '#523a94')),
    5: ('5 gold rings', '5', ['onion'] * 5, ['gold ring'] * 5, ('look', 'inside'), ('#13204d', '#1f3170', '#0b1533')),
    6: ('6 geese a-laying', '6', ['egg'] * 4 + ['faberge', 'egg'], ['goose'] * 6, ('geese to', 'follow'), ('#ff9fb0', '#ffb5c2', '#d9657c')),
    7: ('7 swans a-swimming', '7', ['goldfish'] * 7, ['swan'] * 7, ('they', 'swim'), ('#0f7f9c', '#1f96b4', '#0a556a')),
    8: ('8 maids a-milking', '8', ['milk'] * 8, ['maid'] * 8, ('saves', 'a step'), ('#d8842c', '#e79a48', '#9c5a14')),
    9: ('9 ladies dancing', '9', ['highheel'] * 9, ['lady'] * 9, ('about', 'half'), ('#c2356b', '#d64f82', '#851f46')),
    10: ('10 lords a-leaping', '10', ['frog'] * 10, ['lord'] * 10, ('they', 'leap'), ('#ffb81f', '#ffc84d', '#c9860a')),
    11: ('11 pipers piping', '11', ['bagpipe'] * 11, ['piper'] * 11, ('no', 'pipers'), ('#33488f', '#4860b0', '#212f63')),
    12: ('12 drummers drumming', '12', ['washingmachine'] * 12, ['drummer'] * 12, ('has', 'a drum'), ('#c92c12', '#dd472d', '#861a07')),
}
BODY = ['teal', 'redpinkish', 'computerblue', 'orange', 'green', 'purple', 'blue-sky', 'gold', 'magenta', 'gunk', 'rust', 'slimegreen']; GLASS = ['red', 'black', 'blue', 'yellow-saturated', 'magenta', 'teal', 'orange', 'frog-green', 'watermelon', 'honey', 'black-eyes-red', 'pink-purple-multi']
def png(b, h, g, z):
    gr = folk.grid([PART['bodies']['body-' + b], PART['heads']['head-' + h], PART['glasses']['glasses-square-' + g]]); im = np.zeros((32, 32, 4), np.uint8)
    for j in range(32):
        for i in range(32):
            if gr[j][i]: im[j, i] = [int(gr[j][i][k:k + 2], 16) for k in (4, 2, 0)] + [255]
    return base64.b64encode(cv2.imencode('.png', cv2.resize(im, (32 * z, 32 * z), interpolation=cv2.INTER_NEAREST))[1]).decode()
def noun(b, h, g, x, y, z, flip=False):
    s = 32 * z; x, y = int(x), int(y); return f'<g transform="translate({x + (s // 2 if flip else -(s // 2))} {y - s}){" scale(-1 1)" if flip else ""}"><image href="data:image/png;base64,{png(b, h, g, z)}" width="{s}" height="{s}" style="image-rendering:pixelated"/></g>'
def rect(x, y, w, h, f, r=0, e=''): return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{f}" {e}/>'
def t(x, y, s, size, fill=INK, w=700, a='start', sp=0, e=''): return f'<text x="{x}" y="{y}" font-size="{size}" font-weight="{w}" fill="{fill}" text-anchor="{a}" letter-spacing="{sp}" {e}>{s}</text>'
def show(svg, w, h, out):
    F = '/tmp/wk/presents/public/lights/jost-latin-%d-normal.woff2'
    open('/tmp/wk/days.html', 'w').write(f'<style>@font-face{{font-family:J;src:url(file://{F % 700});font-weight:700}}@font-face{{font-family:J;src:url(file://{F % 500});font-weight:500}}body{{margin:0}}svg{{display:block;font-family:J}}</style><svg width="{w}" height="{h}" viewBox="0 0 {w} {h}" xmlns="http://www.w3.org/2000/svg">{svg}</svg>')
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files']); g = b.new_page(viewport={'width': w, 'height': h}); g.goto('file:///tmp/wk/days.html'); g.evaluate('document.fonts.ready'); g.wait_for_timeout(200); g.screenshot(path=out); b.close()
if A[0] == 'heads':
    hs = ['raven', 'fir', 'chicken', 'cordlessphone', 'onion', 'egg', 'faberge', 'goldfish', 'milk', 'highheel', 'frog', 'bagpipe', 'washingmachine']; show(rect(0, 0, 1820, 560, '#8a93a8') + ''.join(noun(BODY[k % 12], h, GLASS[k % 12], 140 + (k % 7) * 256, 250 + (k // 7) * 270, 7) for k, h in enumerate(hs)), 1820, 560, A[1]); sys.exit()
D = int(A[0]); order, came, heads, labels, stamp, (WALL, DISC, FLOOR) = DAYS[D]; n = len(heads); LIGHT = D in (6, 10)
rows = {1: [1], 2: [2], 3: [3], 4: [2, 2], 5: [2, 3], 6: [3, 3], 7: [3, 4], 8: [4, 4], 9: [3, 3, 3], 10: [3, 3, 4], 11: [3, 4, 4], 12: [4, 4, 4]}[n]
z = {1: 18, 2: 13}[len(rows)] if len(rows) < 3 and max(rows) < 4 else 10 if len(rows) == 2 else 8
if rows == [3]: z = 13
S, base = 32 * z, 1010; gap = S + (84 if len(rows) < 3 else 62); o = [rect(0, 0, W, H, WALL), f'<circle cx="800" cy="560" r="470" fill="{DISC}"/>', rect(0, base, W, H - base, FLOOR), f'<ellipse cx="800" cy="1186" rx="760" ry="26" fill="{INK}" opacity=".3"/>']
# racking, when there's more than one shelf
if len(rows) > 1: o += [rect(x, base - gap * (len(rows) - 1) - 40, 34, gap * (len(rows) - 1) + 60, '#3a4562') + ''.join(rect(x + 10, base - gap * (len(rows) - 1) - 20 + 46 * k, 14, 20, '#20293f', 5) for k in range(int(gap * (len(rows) - 1) / 46))) for x in (104, 1462)]
o += [rect(150 + k * 540, 1064, 200, 74, WOOD3) for k in range(3)] + [rect(120, 1138, 1360, 34, WOOD2)]
k = 0
for r, m in enumerate(rows):
    y = base - gap * (len(rows) - 1 - r); last = r == len(rows) - 1
    o += [rect(120, y, 1360, 56 if last else 40, WOOD), rect(120, y + (42 if last else 28), 1360, 14 if last else 12, WOOD2)] + [rect(120 + j * 232, y, 8, 56 if last else 40, WOOD2) for j in range(1, 6)]
    for c in range(m):
        x = 800 + (c - (m - 1) / 2) * min(1300 / m, S * (1.36 if m < 3 else 1.12 if m == 3 else 1.1)); o.append(noun(BODY[(k * 5 + D) % 12], heads[k], GLASS[(k * 7 + D * 3) % 12], x, y, z, (c >= m / 2) if n < 5 else (k * 3 + D) % 5 < 2)); k += 1
def tag(x, y, a, b, r): return f'<g transform="translate({x} {y}) rotate({r})"><path d="M-150 -44L-118 -70L150 -70L150 70L-118 70L-150 44z" fill="{CREAM}" stroke="{INK}" stroke-width="7" stroke-linejoin="round"/><circle cx="-112" cy="0" r="13" fill="{WALL}" stroke="{INK}" stroke-width="6"/>' + t(32, -6, a, 42, INK, 700, 'middle', -1) + t(32, 42, b, 40, RED, 700, 'middle') + '</g>'
NUM = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']
of = lambda i: f'{i} of {n}'
o += [tag(330, 1102, labels[0], of(1) if D > 1 else 'part one', -4), tag(1290, 1106, labels[-1], of(n) if D > 1 else 'part two', 3)]
nx, ny, nw, nh = 190, 1260, 1220, 620; o += [f'<g transform="rotate({-1.2 if D % 2 == 0 else 1.1} 800 1570)">', rect(nx + 14, ny + 16, nw, nh, INK, 0, 'opacity=".35"'), rect(nx, ny, nw, nh, CREAM), rect(nx, ny, nw, 112, SUN if D != 10 else '#8fb4ff'), t(nx + 48, ny + 78, 'delivery note', 66, INK, 700, 'start', -2), t(nx + nw - 48, ny + 76, f'day {NUM[D]}', 46, INK, 500, 'end')]
for q, (a, b) in enumerate((('ordered', order), ('came', came), ('checked by', 'the owl'))):
    y = ny + 214 + q * 104; o += [t(nx + 48, y, a, 44, '#7a6a4a', 500), t(nx + 330, y, b, 60, INK, 700, 'start', -1), rect(nx + 48, y + 32, nw - 96, 4, '#dcc79a')]
sz = 56 if max(map(len, stamp)) < 8 else 45
o += [t(nx + 48, ny + 550, '@officenoun', 40, INK), t(nx + nw - 48, ny + 550, 'officenoun.xyz', 40, INK, 500, 'end'), '</g>', f'<g transform="translate(1210 1640) rotate({-14 if D % 2 == 0 else 11})"><circle r="116" fill="none" stroke="{RED}" stroke-width="10"/><circle r="96" fill="none" stroke="{RED}" stroke-width="4"/>' + t(0, -4, stamp[0], sz, RED, 700, 'middle', -1) + t(0, 46, stamp[1], 50, RED, 700, 'middle', -1) + '</g>']
show(''.join(o), W, H, A[1])
