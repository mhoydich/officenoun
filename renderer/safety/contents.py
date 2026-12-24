# what's in it, for the second half of the pinned post: the dinner tray (Solana) and the whole Noun with a stack of el segundos (Tezos)
import re, sys, base64
OUT = sys.argv[1]
src = open('card.py').read().split("o = [rect(0, 0, W, H, PAPER)]")[0]; exec(src)
W, H = 1600, 900; BG, DEEP = '#b93b24', '#802417'
tray = open('/tmp/live/renderer/safety/tray.svg').read(); vb = re.search(r'viewBox="([^"]+)"', tray).group(1); inner = tray[tray.index('>') + 1:tray.rindex('</svg>')]
tw = 850; th = tw * 640 / 924
o = [rect(0, 0, W, H, BG), t(60, 142, 'what’s in it.', 128, CREAM, sp=-4), t(W - 60, 100, '@officenoun', 44, CREAM, a='end'), t(W - 60, 150, 'free, one each', 36, '#ffd9b0', 500, 'end')]
o.append(f'<svg x="60" y="196" width="{tw}" height="{th}" viewBox="{vb}">{inner}</svg>')
o += [t(64, 836, 'on solana', 46, SUN), t(290, 836, 'one office noun, one team moon,', 32, CREAM, 500), t(64, 878, 'a hundred cows, two cents in dollars and two in sol.', 32, CREAM, 500)]
fx, fy, fs = 1000, 200, 540
o += [rect(fx + 10, fy + 12, fs, 400, DEEP, 6), rect(fx, fy, fs, 400, NAVY, 6), rect(fx + 16, fy + 16, fs - 32, 368, '#fff'), rect(fx + 34, fy + 34, fs - 68, 332, SUN), noun('baseball-gameball', 'redpinkish', 'blue', fx + fs / 2, fy + 366, 11)]
for dx, n in ((-150, 6), (-50, 9), (50, 7), (150, 4)):
    o += [f'<ellipse cx="{fx+fs/2+dx}" cy="{764-17*k}" rx="46" ry="17" fill="{CORAL if k%2 else PINK}" stroke="{NAVY}" stroke-width="5"/>' for k in range(n)]
o += [t(fx, 836, 'on tezos', 46, SUN), t(fx + 204, 836, 'a whole noun with a job', 32, CREAM, 500), t(fx, 878, 'in town, and a hundred el segundos.', 32, CREAM, 500)]
svg = f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" font-family="Jost">{"".join(o)}</svg>'
F = {w: base64.b64encode(open(f'/tmp/wk/presents/public/lights/jost-latin-{w}-normal.woff2', 'rb').read()).decode() for w in (500, 700)}
html = '<!doctype html><meta charset=utf-8><style>' + ''.join(f'@font-face{{font-family:Jost;font-weight:{w};src:url(data:font/woff2;base64,{b_}) format("woff2")}}@font-face{{font-family:"Jost X";font-weight:{w};src:url(data:font/woff2;base64,{b_}) format("woff2")}}' for w, b_ in F.items()) + f'body{{margin:0}}.steam{{display:none}}</style>{svg}'
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome'); pg = b.new_page(viewport=dict(width=W, height=H)); pg.set_content(html); pg.evaluate('document.fonts.ready'); pg.wait_for_timeout(200); pg.screenshot(path=OUT); b.close(); print(OUT)
