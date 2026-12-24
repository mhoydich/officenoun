"""the happy dance, marked out on the floor.   python3 happydance.py dance|list OUT.jpg"""
import os, sys, math, base64
os.environ.setdefault('SHOTDIR', '/tmp/wk/notus/shot'); sys.path[:0] = ['/tmp/live/renderer']
import cv2
from punch import FACE, b64, noun, Shot, CA
W, H = 1200, 900
NAVY, DEEP, CREAM, SUN, CORAL, MINT, PINK, RED, PAPER, VIO, SKY = '#13204d', '#0b1533', '#ffeecb', '#ffb81f', '#ff5f3f', '#79d3bd', '#ff9fb0', '#c92c12', '#fbf8f0', '#b79bff', '#8fb4ff'
YT = '<style>@font-face{font-family:Yellowtail;src:url(data:font/ttf;base64,' + base64.b64encode(open('/home/claude/pc-two/public/printer/type/yellowtail.ttf', 'rb').read()).decode() + ')}</style>'
T = lambda x, y, z, t, fill=NAVY, w=700, an='start', fam='J', ex='': f'<text x="{x}" y="{y}" font-size="{z}" font-weight="{w}" fill="{fill}" text-anchor="{an}" font-family="{fam}" {ex}>{t}</text>'
him = lambda x, y, s, k: f'<ellipse cx="{x + 17 * s}" cy="{y + 32 * s}" rx="{12 * s}" ry="{1.5 * s}" fill="#0b1533" opacity=".25"/><image x="{x}" y="{y}" width="{32 * s}" height="{32 * s}" href="{b64(noun(k, s))}" style="image-rendering:pixelated"/>'
def shoe(x, y, a, n, c, left):
    m = -1 if left else 1
    return f'<g transform="translate({x} {y}) rotate({a}) scale({m} 1)"><path d="M-20 -62C-26 -20 -24 4 -18 18C-12 30 14 30 20 16C30 -8 34 -40 20 -66C10 -84 -14 -84 -20 -62Z" fill="{c}"/><path d="M-15 36C-18 60 -10 76 3 76C17 76 22 58 18 36C8 44 -6 44 -15 36Z" fill="{c}"/></g>' + f'<circle cx="{x}" cy="{y - 26}" r="19" fill="{CREAM}"/>' + T(x, y - 16, 28, n, NAVY, 700, 'middle')
def dance():
    o = ''.join(f'<rect x="{i * 100}" y="{j * 100}" width="100" height="100" fill="{["#33488f", "#2b3e80"][(i + j) % 2]}"/>' for i in range(12) for j in range(9))
    o += T(48, 120, 112, 'the happy dance.', CREAM, ex='letter-spacing="-5"') + T(52, 176, 36, 'follow the numbers. there’s no wrong foot.', SUN, 700)
    P = [(190, 640, -8, SUN, 1), (300, 560, 6, CORAL, 0), (400, 660, -14, SUN, 1), (520, 540, 12, CORAL, 0), (640, 650, -100, SUN, 1), (690, 480, 170, CORAL, 0), (560, 350, 60, SUN, 1), (770, 330, 20, CORAL, 0)]
    o += '<path d="M190 640Q240 540 300 560T400 660T520 540T640 650Q800 600 690 480T560 350Q640 230 770 330" fill="none" stroke="#8fb4ff" stroke-width="6" stroke-dasharray="4 18" stroke-linecap="round"/>'
    o += ''.join(shoe(x, y, a, i + 1, c, l) for i, (x, y, a, c, l) in enumerate(P)) + '<path d="M742 566a86 86 0 1 0 -30 72" fill="none" stroke="#79d3bd" stroke-width="13" stroke-linecap="round"/><path d="M700 604l10 44l38 -22z" fill="#79d3bd"/>'
    o += him(852, 408, 10, ('red', 'pipe', 'square-black')) if False else him(850, 404, 10, ('computerblue', 'boombox', 'square-red')) + ''.join(T(x, y, z, '♪', SUN, 700, ex=f'transform="rotate({a} {x} {y})"') for x, y, z, a in ((846, 420, 62, -12), (1130, 380, 74, 10), (1010, 372, 54, -6)))
    return o + '<rect y="812" width="1200" height="88" fill="#0b1533"/>' + T(48, 868, 38, 'then cake.', CREAM, 700) + T(1152, 868, 34, '@officenoun', CREAM, 700, 'end')
def lst():
    o = f'<rect width="{W}" height="{H}" fill="{MINT}"/>' + '<g transform="rotate(-2.2 470 470)"><rect x="74" y="66" width="720" height="860" rx="10" fill="#0b1533" opacity=".22" transform="translate(12 16)"/><rect x="74" y="66" width="720" height="860" rx="10" fill="#fbf8f0"/>' + ''.join(f'<path d="M74 {y}H794" stroke="#b9cdf5" stroke-width="3"/>' for y in range(270, 900, 92)) + '<path d="M168 66V926" stroke="#ff9fb0" stroke-width="4"/>' + ''.join(f'<circle cx="120" cy="{y}" r="17" fill="{MINT}"/>' for y in (170, 480, 790))
    o += T(200, 180, 66, 'christina’s list', NAVY, ex='letter-spacing="-2.4"') + T(202, 228, 32, 'places that opened, so the art kept going', '#5a6386', 500)
    for i, t in enumerate(('mederu', 'aleatory', 'the tezcity one', 'the small one for haikus')): o += f'<text x="204" y="{350 + i * 92}" font-family="Yellowtail" font-size="66" fill="#1b3fa0">{t}</text>'
    o += '<path d="M214 654Q420 640 640 652" stroke="#c92c12" stroke-width="6" fill="none" stroke-linecap="round"/>' + T(300, 716, 38, 'typed.art, maybe?', RED, 700) + '<path d="M262 664Q250 700 286 706" stroke="#c92c12" stroke-width="5" fill="none" stroke-linecap="round"/></g>'
    return o + him(826, 454, 11, ('red', 'pencil-tip', 'square-black')) + T(1152, 60, 34, '@officenoun', NAVY, 700, 'end')
if __name__ == '__main__':
    o = {'dance': dance, 'list': lst}[sys.argv[1]]()
    with Shot() as h: cv2.imwrite(sys.argv[2], h.svg(W, H, '<defs>' + FACE + YT + '</defs>' + o, 'hd', False)[..., :3], [1, 90])
