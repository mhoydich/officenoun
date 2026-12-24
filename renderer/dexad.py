"""the token ad: a square that has to work at 100 pixels, with the same Noun that's on the coin.   python3 dexad.py outdir"""
import sys, os, json
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/fifteen', '/tmp/live/renderer/receipts']
from show import PART, folk
from playwright.sync_api import sync_playwright
OUT = sys.argv[1]; N = '/tmp/wk/tickets/f/node_modules/@fontsource/jost/files/jost-latin-%d-normal.woff2'
ACC = {t['filename']: t for t in json.load(open('/tmp/live/renderer/data/image-data.json'))['images']['accessories']}; TIE = os.environ.get('TIE', 'accessory-tie-black-on-white')
GR = folk.grid([PART['bodies']['body-foggrey'], ACC[TIE], PART['heads']['head-calculator'], PART['glasses']['glasses-square-grey-light']])
him = lambda x, y, s: f'<g transform="translate({x} {y})" shape-rendering="crispEdges">' + ''.join(f'<rect x="{i * s}" y="{j * s}" width="{s}" height="{s}" fill="#{GR[j][i]}"/>' for j in range(32) for i in range(32) if GR[j][i]) + '</g>'
def art(bg, c1, c2, one='at work.', two='上班中。'):
    s = 22; return f'<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000"><rect width="1000" height="1000" fill="{bg}"/><text x="56" y="184" font-family="J" font-weight="900" font-size="186" letter-spacing="-8" fill="{c1}">{one}</text><text x="50" y="338" font-family="Noto Sans CJK SC" font-weight="900" font-size="150" letter-spacing="2" fill="{c2}">{two}</text>{him(222, 1000 - 32 * s, s)}</svg>'
V = {'a': art('#ffc21f', '#13204d', '#c92c12'), 'b': art('#ff5f3f', '#fff6df', '#13204d'), 'c': art('#13204d', '#ffc21f', '#ffffff')}
if __name__ == '__main__':
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files']); g = b.new_page(viewport={'width': 1000, 'height': 1000})
        for k, s in V.items():
            open(OUT + '/p.html', 'w').write(f'<meta charset="utf-8"><style>@font-face{{font-family:J;src:url(file://{N % 900});font-weight:900}}body{{margin:0}}svg{{display:block}}</style>' + s); g.goto(f'file://{OUT}/p.html'); g.evaluate('document.fonts.ready'); g.wait_for_timeout(120); g.screenshot(path=f'{OUT}/ad-{k}.png'); print(k, os.path.getsize(f'{OUT}/ad-{k}.png'))
        b.close()
