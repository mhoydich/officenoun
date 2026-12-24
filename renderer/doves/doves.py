"""the second day of christmas. two turtle doves were ordered.   python3 doves.py out.png"""
import sys, base64
OUT = sys.argv[1]; sys.argv = ['x']; sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/fifteen', '/tmp/live/renderer/receipts']
import numpy as np, cv2
from show import PART, folk
from playwright.sync_api import sync_playwright
W, H = 1600, 2000; BLUE, DARK, INK, CREAM, WOOD, WOOD2, WOOD3, RED, SUN = '#2b5bd0', '#1d3f9c', '#0f1c36', '#ffeecb', '#e0ad70', '#bf8748', '#8f5f2e', '#c92c12', '#ffb81f'
def noun(b, h, g, x, y, z, flip=False):
    gr = folk.grid([PART['bodies']['body-' + b], PART['heads']['head-' + h], PART['glasses']['glasses-square-' + g]]); im = np.zeros((32, 32, 4), np.uint8)
    for j in range(32):
        for i in range(32):
            if gr[j][i]: im[j, i] = [int(gr[j][i][k:k + 2], 16) for k in (4, 2, 0)] + [255]
    s = 32 * z; u = base64.b64encode(cv2.imencode('.png', cv2.resize(im, (s, s), interpolation=cv2.INTER_NEAREST))[1]).decode()
    return f'<g transform="translate({x + (s // 2 if flip else -(s // 2))} {y - s}){" scale(-1 1)" if flip else ""}"><image href="data:image/png;base64,{u}" width="{s}" height="{s}" style="image-rendering:pixelated"/></g>'
def rect(x, y, w, h, f, r=0, e=''): return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{f}" {e}/>'
def t(x, y, s, size, fill=INK, w=700, a='start', sp=0, e=''): return f'<text x="{x}" y="{y}" font-size="{size}" font-weight="{w}" fill="{fill}" text-anchor="{a}" letter-spacing="{sp}" {e}>{s}</text>'
o = [rect(0, 0, W, H, BLUE), f'<circle cx="800" cy="560" r="470" fill="#3f70e4"/>', rect(0, 1010, W, H - 1010, DARK)]
# the pallet
o += [rect(150 + k * 540, 1064, 200, 74, WOOD3) for k in range(3)] + [rect(120, 1138, 1360, 34, WOOD2), rect(120, 1010, 1360, 56, WOOD), rect(120, 1052, 1360, 14, WOOD2)] + [rect(120 + k * 232, 1010, 8, 56, WOOD2) for k in range(1, 6)] + [f'<ellipse cx="800" cy="1186" rx="760" ry="26" fill="{INK}" opacity=".3"/>']
o = o[:3] + [o[-1]] + o[3:-1]
# the two that came, each with a luggage label round it saying what it's meant to be
o += [noun('teal', 'duck', 'red', 496, 1010, 18), noun('redpinkish', 'ducky', 'black', 1104, 1010, 18, True)]
def tag(x, y, s, r): return f'<g transform="translate({x} {y}) rotate({r})"><path d="M-150 -44L-118 -70L150 -70L150 70L-118 70L-150 44z" fill="{CREAM}" stroke="{INK}" stroke-width="7" stroke-linejoin="round"/><circle cx="-112" cy="0" r="13" fill="{BLUE}" stroke="{INK}" stroke-width="6"/>' + t(32, -6, 'turtle dove', 42, INK, 700, 'middle', -1) + t(32, 42, s, 36, RED, 700, 'middle') + '</g>'
o += [tag(330, 1100, 'one of two', -4), tag(1290, 1104, 'two of two', 3)]
# the delivery note
nx, ny, nw, nh = 190, 1260, 1220, 620
o += [f'<g transform="rotate(-1.2 800 1570)">', rect(nx + 14, ny + 16, nw, nh, INK, 0, 'opacity=".35"'), rect(nx, ny, nw, nh, CREAM), rect(nx, ny, nw, 112, SUN), t(nx + 48, ny + 78, 'delivery note', 66, INK, 700, 'start', -2), t(nx + nw - 48, ny + 76, 'day two', 46, INK, 500, 'end')]
for k, (a, b) in enumerate((('ordered', '2 turtle doves'), ('came', '2'), ('checked by', 'the owl'))):
    y = ny + 214 + k * 104; o += [t(nx + 48, y, a, 44, '#7a6a4a', 500), t(nx + 330, y, b, 60, INK, 700, 'start', -1), rect(nx + 48, y + 32, nw - 96, 4, '#dcc79a')]
o += [t(nx + 48, ny + 550, '@officenoun', 40, INK), t(nx + nw - 48, ny + 550, 'officenoun.xyz/two', 40, INK, 500, 'end'), '</g>']
o += [f'<g transform="translate(1210 1630) rotate(-14)"><circle r="112" fill="none" stroke="{RED}" stroke-width="10"/><circle r="92" fill="none" stroke="{RED}" stroke-width="4"/>' + t(0, -4, 'close', 56, RED, 700, 'middle', -1) + t(0, 46, 'enough', 50, RED, 700, 'middle', -1) + '</g>']
F = '/tmp/wk/presents/public/lights/jost-latin-%d-normal.woff2'
html = f'<style>@font-face{{font-family:J;src:url(file://{F % 700});font-weight:700}}@font-face{{font-family:J;src:url(file://{F % 500});font-weight:500}}body{{margin:0}}svg{{display:block;font-family:J}}</style><svg width="{W}" height="{H}" viewBox="0 0 {W} {H}" xmlns="http://www.w3.org/2000/svg">{"".join(o)}</svg>'
open('/tmp/wk/doves.html', 'w').write(html)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files']); g = b.new_page(viewport={'width': W, 'height': H}); g.goto('file:///tmp/wk/doves.html'); g.evaluate('document.fonts.ready'); g.wait_for_timeout(250); g.screenshot(path=OUT); b.close()
