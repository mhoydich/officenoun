"""how to get the holiday special, as an airline safety card.   python3 card.py out.png"""
import sys, base64, math
OUT = sys.argv[1]; sys.argv = ['x']
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/fifteen', '/tmp/live/renderer/receipts']
import numpy as np, cv2
from show import PART, folk
from playwright.sync_api import sync_playwright
W, H = 1600, 2000
NAVY, DEEP, CREAM, SUN, CORAL, MINT, PINK, RED, PAPER, SKY, BLUE = '#13204d', '#0b1533', '#ffeecb', '#ffb81f', '#ff5f3f', '#79d3bd', '#ff9fb0', '#c92c12', '#fbf8f0', '#8fb4ff', '#33488f'
CA = '8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UKu'
def noun(h, b, g, x, y, z, flip=False, acc=None):
    """a whole Noun with its feet at y and its middle at x"""
    parts = [PART['bodies']['body-' + b]] + ([PART['accessories']['accessory-' + acc]] if acc else []) + [PART['heads']['head-' + h], PART['glasses']['glasses-square-' + g]]
    gr = folk.grid(parts); a = np.zeros((32, 32, 4), np.uint8)
    for j in range(32):
        for i in range(32):
            if gr[j][i]: a[j, i] = [int(gr[j][i][k:k + 2], 16) for k in (4, 2, 0)] + [255]
    u = base64.b64encode(cv2.imencode('.png', cv2.resize(a, (32 * z, 32 * z), interpolation=cv2.INTER_NEAREST))[1]).decode(); s = 32 * z
    im = f'<image href="data:image/png;base64,{u}" width="{s}" height="{s}" style="image-rendering:pixelated"/>'
    return f'<g transform="translate({x + s/2} {y - s}) scale(-1 1)">{im}</g>' if flip else f'<g transform="translate({x - s/2} {y - s})">{im}</g>'
def t(x, y, s, size, fill=NAVY, w=700, a='start', sp=0, extra=''): return f'<text x="{x}" y="{y}" font-size="{size}" font-weight="{w}" fill="{fill}" text-anchor="{a}" letter-spacing="{sp}" {extra}>{s}</text>'
def rect(x, y, w, h, f, r=0, e=''): return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{f}" {e}/>'
def arrow(x0, y0, x1, y1, c=RED, w=20):
    a = math.atan2(y1 - y0, x1 - x0); L = w * 2.3; bx, by = x1 - math.cos(a) * L, y1 - math.sin(a) * L; n = (-math.sin(a), math.cos(a))
    return f'<line x1="{x0}" y1="{y0}" x2="{bx}" y2="{by}" stroke="{c}" stroke-width="{w}"/><path d="M{x1} {y1}L{bx+n[0]*w*1.35} {by+n[1]*w*1.35}L{bx-n[0]*w*1.35} {by-n[1]*w*1.35}z" fill="{c}"/>'
def window(x, y, w=92, h=128, sky=NAVY, moon=False): return rect(x - 12, y - 12, w + 24, h + 24, '#fff', 48) + rect(x, y, w, h, sky, 38) + (f'<circle cx="{x+w*.58}" cy="{y+h*.4}" r="{w*.24}" fill="#fff3cf"/>' if moon else '')
def seat(x, y, w=250, h=250, c=BLUE): return rect(x, y, w, h + 60, c, 44) + rect(x + 26, y + 20, w - 52, 74, '#fff', 20, 'opacity=".9"')
def panel(x, y, w, h, bg, i, body):
    return f'<clipPath id="p{i}"><rect x="{x}" y="{y}" width="{w}" height="{h}" rx="26"/></clipPath><g clip-path="url(#p{i})">{rect(x, y, w, h, bg)}{body}</g><rect x="{x}" y="{y}" width="{w}" height="{h}" rx="26" fill="none" stroke="{NAVY}" stroke-width="7"/>'
def badge(x, y, s, c=NAVY, f='#fff'): return f'<circle cx="{x}" cy="{y}" r="42" fill="{c}"/>' + t(x, y + 21, s, 58, f, a='middle')
o = [rect(0, 0, W, H, PAPER)]
# ---- the top
o += [rect(0, 0, W, 344, NAVY), f'<path d="M0 344L{W} 344L{W} 322L0 332z" fill="{SUN}"/>', t(56, 130, 'how to get the', 124, CREAM, sp=-4), t(56, 244, 'holiday special.', 124, SUN, sp=-4), t(60, 311, 'please read this card, even if you’ve flown with us before.', 36, SKY, 500)]
o.append(f'<g transform="translate(1322 168) rotate(-14)"><path d="M-196 6C-196 -30 -150 -40 -110 -40L130 -40C176 -40 206 -18 212 2C206 24 176 34 130 34L-110 34C-160 34 -196 30 -196 6z" fill="#fff"/><path d="M-176 -20L-214 -112L-168 -112L-96 -38z" fill="{RED}"/><path d="M-30 10L-120 118L-66 118L72 14z" fill="{SKY}"/><path d="M-24 -38L-84 -104L-44 -104L60 -38z" fill="{BLUE}"/>' + ''.join(f'<circle cx="{x}" cy="-8" r="9" fill="{NAVY}"/>' for x in range(-84, 130, 34)) + f'<path d="M156 -34C182 -30 200 -18 206 -6L150 -6z" fill="{NAVY}"/></g>')
X0, X1, PW, PH, Y1, Y2 = 44, 814, 742, 404, 376, 806
# ---- 1. reply with your wallet
b = window(X0 + 44, Y1 + 34, 74, 104, moon=True) + seat(X0 + 92, Y1 + 150) + noun('plane', 'computerblue', 'red', X0 + 216, Y1 + 312, 8)
bx, by = X0 + 366, Y1 + 72; b += rect(bx, by, 340, 146, '#fff', 22, f'stroke="{NAVY}" stroke-width="6"') + f'<path d="M{bx+4} {by+88}L{bx-20} {by+114}L{bx+4} {by+122}" fill="#fff" stroke="{NAVY}" stroke-width="6" stroke-linejoin="round"/>' + rect(bx + 2, by + 91, 12, 28, '#fff') + t(bx + 30, by + 48, 'replying to @officenoun', 25, BLUE, 500) + t(bx + 29, by + 106, '7xKp4…Wq9', 45, NAVY)
b += rect(X0, Y1 + 312, PW, 100, '#fff') + rect(X0, Y1 + 308, PW, 7, NAVY) + t(X0 + 118, Y1 + 353, 'reply with your wallet.', 42) + t(X0 + 118, Y1 + 389, 'just the address. solana or tezos.', 29, NAVY, 500) + badge(X0 + 62, Y1 + 358, '1')
o.append(panel(X0, Y1, PW, PH, '#cfe0fb', 1, b))
# ---- never these
b = noun('duck', 'teal', 'blue', X1 + 118, Y1 + 312, 8) + noun('shark', 'grayscale-1', 'black', X1 + 622, Y1 + 312, 8, True)
mx = X1 + 369; b += f'<g transform="rotate(-5 {mx} {Y1+166})">' + rect(mx - 66, Y1 + 86, 132, 160, '#fff', 6, f'stroke="{NAVY}" stroke-width="6"') + ''.join(t(mx - 52 + 62 * (k // 6), Y1 + 114 + 23 * (k % 6), str(k + 1), 17, NAVY, 700) + rect(mx - 30 + 62 * (k // 6), Y1 + 106 + 23 * (k % 6), 26, 7, SKY, 3) for k in range(12)) + '</g>'
b += f'<circle cx="{mx}" cy="{Y1+166}" r="118" fill="none" stroke="{RED}" stroke-width="22"/><line x1="{mx-83}" y1="{Y1+83}" x2="{mx+83}" y2="{Y1+249}" stroke="{RED}" stroke-width="22"/>'
b += rect(X1, Y1 + 312, PW, 100, RED) + rect(X1, Y1 + 308, PW, 7, NAVY) + t(X1 + 118, Y1 + 353, 'never these.', 42, '#fff') + t(X1 + 118, Y1 + 389, 'twelve words, keys, passwords. not even to us.', 29, '#fff', 500) + f'<g stroke="#fff" stroke-width="14" stroke-linecap="round"><line x1="{X1+42}" y1="{Y1+338}" x2="{X1+80}" y2="{Y1+376}"/><line x1="{X1+80}" y1="{Y1+338}" x2="{X1+42}" y2="{Y1+376}"/></g>'
o.append(panel(X1, Y1, PW, PH, '#ffd9df', 2, b))
# ---- 2. we bring it round
b = ''.join(window(X0 + 34 + k * 150, Y2 + 44, 70, 96, SKY) for k in range(5)) + noun('robot', 'gray-scale-9', 'yellow-saturated', X0 + 168, Y2 + 312, 8) if False else ''.join(window(X0 + 40 + k * 146, Y2 + 40, 66, 92, SKY) for k in range(5)) + noun('robot', 'green', 'red', X0 + 170, Y2 + 312, 8)
cx = X0 + 290; b += rect(cx, Y2 + 148, 226, 130, '#e8ebf2', 8, f'stroke="{NAVY}" stroke-width="6"') + ''.join(rect(cx + 14 + 70 * k, Y2 + 164, 58, 98, '#c9d2e4', 5) for k in range(3)) + rect(cx - 10, Y2 + 134, 246, 18, NAVY, 6) + ''.join(f'<circle cx="{cx+x}" cy="{Y2+293}" r="17" fill="{NAVY}"/><circle cx="{cx+x}" cy="{Y2+293}" r="6" fill="#fff"/>' for x in (34, 192))
b += rect(cx + 44, Y2 + 62, 138, 74, '#c99a5f', 4, f'stroke="{NAVY}" stroke-width="6"') + rect(cx + 104, Y2 + 62, 18, 74, RED) + f'<path d="M{cx+113} {Y2+62}c-46 -44 -66 8 0 0c46 -44 66 8 0 0" fill="none" stroke="{RED}" stroke-width="11"/>' + arrow(cx + 254, Y2 + 218, cx + 418, Y2 + 218)
b += rect(X0, Y2 + 312, PW, 100, '#fff') + rect(X0, Y2 + 308, PW, 7, NAVY) + t(X0 + 118, Y2 + 353, 'we bring it round.', 42) + t(X0 + 118, Y2 + 389, 'solana: ten minutes. tezos: by morning.', 29, NAVY, 500) + badge(X0 + 62, Y2 + 358, '2')
o.append(panel(X0, Y2, PW, PH, '#ffeecb', 3, b))
# ---- 3. look in your wallet
b = seat(X1 + 62, Y2 + 150, c=RED) + noun('cow', 'peachy-B', 'black', X1 + 186, Y2 + 312, 8)
wx, wy = X1 + 356, Y2 + 150; b += ''.join(f'<circle cx="{wx+x}" cy="{wy-r_}" r="44" fill="{c}" stroke="{NAVY}" stroke-width="6"/>' + t(wx + x, wy - r_ + 17, s, 46, NAVY, a='middle') for x, r_, c, s in ((62, 24, SUN, 'o'), (164, 44, '#fff3cf', '☾'), (268, 24, MINT, '¢'))) if False else ''.join(f'<circle cx="{wx+x}" cy="{wy-r_}" r="46" fill="{c}" stroke="{NAVY}" stroke-width="6"/>' for x, r_, c in ((62, 14, SUN), (164, 40, '#fff3cf'), (268, 14, '#e0a15c')))
b += f'<circle cx="{wx+176}" cy="{wy-52}" r="10" fill="#ecd9a8"/><circle cx="{wx+148}" cy="{wy-30}" r="14" fill="#ecd9a8"/>' + rect(wx, wy + 14, 330, 148, '#8a5a34', 18, f'stroke="{NAVY}" stroke-width="6"') + rect(wx + 16, wy + 30, 298, 116, 'none', 10, 'stroke="#d9a066" stroke-width="4" stroke-dasharray="12 9"') + rect(wx + 236, wy + 60, 100, 56, '#6b4226', 14, f'stroke="{NAVY}" stroke-width="6"') + f'<circle cx="{wx+266}" cy="{wy+88}" r="11" fill="{SUN}"/>'
b += rect(X1, Y2 + 312, PW, 100, '#fff') + rect(X1, Y2 + 308, PW, 7, NAVY) + t(X1 + 118, Y2 + 353, 'look in your wallet.', 42) + t(X1 + 118, Y2 + 389, 'there’s a receipt too, with your name on it.', 29, NAVY, 500) + badge(X1 + 62, Y2 + 358, '3')
o.append(panel(X1, Y2, PW, PH, '#c9efe5', 4, b))
# ---- what's in it
Y3 = 1236; SW = 926
b = t(X0 + 32, Y3 + 62, 'on solana', 46)
def item(x, art, a_, b_): return art + t(x, Y3 + 232, a_, 34, a='middle') + t(x, Y3 + 268, b_, 27, NAVY, 500, 'middle')
xs = [X0 + 122 + k * 226 for k in range(4)]
b += item(xs[0], f'<circle cx="{xs[0]}" cy="{Y3+140}" r="56" fill="{SUN}" stroke="{NAVY}" stroke-width="6"/>' + noun('calculator', 'grayscale-1', 'black', xs[0], Y3 + 184, 3), 'one', 'office noun')
b += item(xs[1], f'<circle cx="{xs[1]}" cy="{Y3+140}" r="56" fill="#fff3cf" stroke="{NAVY}" stroke-width="6"/>' + ''.join(f'<circle cx="{xs[1]+x}" cy="{Y3+140+y}" r="{r_}" fill="#e4cf98"/>' for x, y, r_ in ((-20, -18, 13), (18, 6, 17), (-12, 24, 9), (22, -28, 7))), 'one', 'team moon')
b += item(xs[2], noun('cow', 'green', 'red', xs[2], Y3 + 196, 4), 'a hundred', 'cows (team moo)')
b += item(xs[3], ''.join(f'<circle cx="{xs[3]+x}" cy="{Y3+140+y}" r="33" fill="{c}" stroke="{NAVY}" stroke-width="5"/>' + t(xs[3] + x, Y3 + 153 + y, '1¢', 34, NAVY, a='middle') for x, y, c in ((-34, -28, '#e0a15c'), (34, -28, '#e0a15c'), (-34, 30, '#9fb7ff'), (34, 30, '#9fb7ff'))), 'four cents', 'usdc and sol')
o.append(panel(X0, Y3, SW, 300, '#fff', 5, b))
X4 = X0 + SW + 30; TW = W - 44 - X4
b = t(X4 + 32, Y3 + 62, 'on tezos', 46); x_ = X4 + 146
b += rect(x_ - 74, Y3 + 82, 148, 118, SUN, 4, f'stroke="{NAVY}" stroke-width="6"') + noun('baseball-gameball', 'redpinkish', 'blue', x_, Y3 + 197, 3) + t(x_, Y3 + 232, 'a whole noun', 34, a='middle') + t(x_, Y3 + 268, 'with a job in town', 25, NAVY, 500, 'middle')
x_ = X4 + 412; b += ''.join(f'<ellipse cx="{x_+dx}" cy="{Y3+186-13*k}" rx="46" ry="16" fill="{CORAL if k%2 else PINK}" stroke="{NAVY}" stroke-width="5"/>' for dx, n in ((-34, 5), (38, 7)) for k in range(n)) + t(x_, Y3 + 232, 'a hundred', 34, a='middle') + t(x_, Y3 + 268, 'el segundos, by hand', 25, NAVY, 500, 'middle')
o.append(panel(X4, Y3, TW, 300, '#fff', 6, b))
# ---- the coin
Y5 = 1568; o += [rect(0, Y5, W, 250, SUN), t(44, Y5 + 62, 'the coin: office noun, on solana.', 42), t(W - 44, Y5 + 62, 'copy it at officenoun.xyz/special', 32, NAVY, 500, 'end'), rect(44, Y5 + 86, W - 88, 92, '#fff', 14, f'stroke="{NAVY}" stroke-width="6"'), t(W / 2, Y5 + 149, CA, 51, NAVY, 700, 'middle', extra=f'textLength="{W-140}" lengthAdjust="spacingAndGlyphs"'), t(44, Y5 + 222, 'we made it, we hold plenty of it, and it promises nothing. you don’t need any to get the special.', 31, NAVY, 500)]
# ---- the bottom
o += [rect(0, 1818, W, 182, NAVY), t(44, 1886, 'free, one each, while they last.', 54, CREAM), t(W - 44, 1886, '@officenoun', 46, CREAM, a='end'), t(44, 1952, 'nothing to sign. we never message you first.', 36, '#8fb4ff', 500), t(W - 44, 1952, 'officenoun.xyz/special', 46, SUN, a='end')]
svg = f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" font-family="Jost">{"".join(o)}</svg>'
F = {w: base64.b64encode(open(f'/tmp/wk/presents/public/lights/jost-latin-{w}-normal.woff2', 'rb').read()).decode() for w in (500, 700)}
html = '<!doctype html><meta charset=utf-8><style>' + ''.join(f'@font-face{{font-family:Jost;font-weight:{w};src:url(data:font/woff2;base64,{b_}) format("woff2")}}' for w, b_ in F.items()) + f'body{{margin:0}}</style>{svg}'
with sync_playwright() as p:
    b_ = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox']); g = b_.new_page(viewport=dict(width=W, height=H)); g.set_content(html); g.evaluate('document.fonts.ready'); g.wait_for_timeout(300); g.screenshot(path=OUT); b_.close()
print(OUT)
