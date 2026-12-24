"""office noun, annual report. ten pages.   python3 measure.py; python3 annual.py OUTDIR [page ...]
numbers come from data.json, which measure.py counts, and are never typed here. also writes OUTDIR/annual-report.json, the words for the page on the site"""
import sys, os, json, base64, math, datetime as dt
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = sys.argv[1]; WANT = [int(a) for a in sys.argv[2:]] or list(range(1, 11)); sys.argv = ['x']; sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/fifteen', '/tmp/live/renderer/receipts']
import numpy as np, cv2
from show import PART, folk
from playwright.sync_api import sync_playwright
D = json.load(open(HERE + '/data.json')); W, H = 1080, 1350
PAPER, INK, RED, BLUE, MUST, GREEN, PINK, SKY = '#f4ecd8', '#151a2d', '#d8432b', '#2747a8', '#e6a91f', '#1f7a5c', '#f2a7ad', '#a9c8e8'
N2 = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen']; TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']
def words(n): return N2[n] if n < 20 else TENS[n // 10] + ('-' + N2[n % 10] if n % 10 else '') if n < 100 else f'{n:,}'
PART_OF = {2: ('half', 'halves'), 3: ('third', 'thirds'), 4: ('quarter', 'quarters'), 5: ('fifth', 'fifths'), 6: ('sixth', 'sixths'), 7: ('seventh', 'sevenths'), 8: ('eighth', 'eighths'), 9: ('ninth', 'ninths'), 10: ('tenth', 'tenths'), 11: ('eleventh', 'elevenths'), 12: ('twelfth', 'twelfths')}
def share(): n = max(2, min(12, round(1 / D['fixes']))); return n, ('an ' if n in (8, 11) else '' if n == 2 else 'a ') + PART_OF[n][0]
def noun(b, h, g, x, y, z, flip=False):
    gr = folk.grid([PART['bodies']['body-' + b], PART['heads']['head-' + h], PART['glasses']['glasses-square-' + g]]); im = np.zeros((32, 32, 4), np.uint8)
    for j in range(32):
        for i in range(32):
            if gr[j][i]: im[j, i] = [int(gr[j][i][k:k + 2], 16) for k in (4, 2, 0)] + [255]
    s = 32 * z; u = base64.b64encode(cv2.imencode('.png', cv2.resize(im, (s, s), interpolation=cv2.INTER_NEAREST))[1]).decode()
    return f'<g transform="translate({x + (s // 2 if flip else -(s // 2))} {y - s}){" scale(-1 1)" if flip else ""}"><image href="data:image/png;base64,{u}" width="{s}" height="{s}" style="image-rendering:pixelated"/></g>'
def rect(x, y, w, h, f, r=0, e=''): return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{f}" {e}/>'
def t(x, y, s, size, fill=INK, w=700, a='start', sp=None, e=''): return f'<text x="{x}" y="{y}" font-size="{size}" font-weight="{w}" fill="{fill}" text-anchor="{a}" letter-spacing="{-size * .028 if sp is None else sp:.1f}" {e}>{s}</text>'
def lines(x, y, ls, size, fill=INK, w=500, gap=1.34): return ''.join(t(x, y + k * size * gap, l, size, fill, w, sp=0) for k, l in enumerate(ls))
def page(n, bg, body, ink=INK): return rect(0, 0, W, H, bg) + body + (t(72, 1296, 'office noun', 30, ink, 700, sp=0) + t(540, 1296, 'annual report 2026', 30, ink, 500, 'middle', 0) + t(1008, 1296, n, 30, ink, 700, 'end', 0) if n > 1 else '')
def p1():   # a calendar of the year, which was short. more rings, more got finished that day
    o = [t(66, 176, 'annual report.', 142, PAPER), t(70, 246, f'2026. the year was {words(D["days"])} days long.', 40, PAPER, 500, sp=0)]; c = 128; x0, y0 = 92, 296; first = dt.date(2026, 11, 11); mon = dt.date(2026, 11, 9); cols = [PAPER, MUST, PINK, SKY]
    for k in range(56):
        d = mon + dt.timedelta(k); x, y = x0 + k % 7 * c, y0 + k // 7 * c - k // 7 * 6; s = c - 8; sh = s - 6
        if d < first or d > dt.date(2026, 12, 31): o.append(f'<circle cx="{x + s/2}" cy="{y + sh/2}" r="5" fill="#a92f1b"/>'); continue
        n = D['made'].get(d.strftime('%m-%d'), 0); r = min(5, math.ceil(math.log2(n + 1) * .8)) if n else 0; q = (k * 7 + k // 7 * 3) % 4; o.append(rect(x, y, s, sh, '#c23822' if r == 0 else INK))
        cx, cy = [(x, y), (x + s, y), (x + s, y + sh), (x, y + sh)][q]; o.append(f'<clipPath id="c{k}"><rect x="{x}" y="{y}" width="{s}" height="{sh}"/></clipPath><g clip-path="url(#c{k})">' + ''.join(f'<circle cx="{cx}" cy="{cy}" r="{s * (j + 1) / 5.0 * .98:.1f}" fill="{cols[(k + j) % 4] if (r - j) % 2 else INK}"/>' for j in range(r - 1, -1, -1)) + '</g>')
    return page(1, RED, ''.join(o) + t(70, 1300, '@officenoun', 34, PAPER, 700, sp=0) + t(1010, 1300, 'officenoun.xyz', 34, PAPER, 500, 'end', 0))
def p2():
    ls = ['dear everybody,', '', 'we opened on november 11. there was one desk,', 'and a calculator.', '', f'now there are {words(D["pages"])} pages, {D["drawings"]} drawings you can', "keep, a channel that never goes off, and a counter", 'that was wrong for most of a wednesday.', '', "we're drawn, and we're run by a computer. most of", "you aren't. thank you for coming in anyway.", '', 'yours,', 'the owl']
    return page(2, SKY, t(66, 172, 'a letter', 128) + t(66, 288, 'from the owl.', 128, BLUE) + lines(72, 380, ls, 40) + rect(700, 1206, 308, 10, INK) + noun('computerblue', 'owl', 'red', 850, 1206, 9))
def p3():
    rows = [(f'{D["pages"]}', 'pages on the site'), (f'{D["drawings"]}', 'drawings on tezos'), (f'{D["films"]}', 'short films'), (f'{D["air_hours"]}', 'hours on the air'), (f'{D["coins"]}', 'coins'), ('0', 'pairs of boots')]; big = max(D['pages'], D['drawings'], D['films'], D['air_hours']); o = [t(66, 172, 'what we', 128, PAPER), t(66, 288, 'made.', 128, MUST)]
    for k, (n, l) in enumerate(rows):
        y = 360 + k * 144; v = int(n.replace(',', '')); w = max(6 if v else 0, 936 * v / big); o += [rect(72, y, w, 74, [MUST, PINK, SKY, PAPER, RED, PAPER][k]), t(72, y + 122, n, 50, PAPER), t(72 + len(n) * 30 + 22, y + 122, l, 40, PAPER, 500, sp=0)]
    return page(3, BLUE, ''.join(o), PAPER)
def p4():
    n = D['specials']; o = [t(66, 172, 'what we', 128), t(66, 288, 'gave away.', 128, RED), t(60, 610, n, 340, INK, sp=-12), lines(72, 690, ['holiday specials, and the same number of', 'presents, each with something different in it.'], 42)]
    k = 0
    for r in range(5):
        for c in range(12):
            x, y = 76 + c * 78, 812 + r * 78; col = [RED, BLUE, GREEN, INK, MUST][(r * 5 + c * 3) % 5]; o.append(rect(x, y, 62, 62, col) + rect(x + 26, y, 10, 62, PAPER) + rect(x, y + 26, 62, 10, PAPER))
    return page(4, PINK, ''.join(o))
def p5():
    o = [t(66, 172, 'meetings.', 128, INK), f'<text x="540" y="1010" font-size="980" font-weight="700" fill="{INK}" text-anchor="middle">1</text>', lines(72, 1150, ['it was about having fewer.'], 56, INK, 700)]
    return page(5, MUST, ''.join(o))
def p6():
    f = D['fixes']; a = 2 * math.pi * f; cx, cy, R = 540, 700, 330; x1, y1 = cx + R * math.sin(a), cy - R * math.cos(a); dx, dy = 36 * math.sin(a / 2), -36 * math.cos(a / 2)
    o = [t(66, 172, 'where the', 128, PAPER), t(66, 288, 'time went.', 128, PINK), f'<path d="M{cx} {cy}L{x1} {y1}A{R} {R} 0 1 1 {cx} {cy-R}z" fill="{PAPER}"/><path d="M{cx+dx} {cy+dy}L{cx+dx} {cy-R+dy}A{R} {R} 0 0 1 {x1+dx} {y1+dy}z" fill="{PINK}"/>']
    o += [t(400, 830, 'making', 62, INK, 700, 'middle'), t(400, 896, 'things', 62, INK, 700, 'middle'), t(cx + dx + R * math.sin(min(a, 1.4)) + 34, cy + dy - R * math.cos(a) - 24, 'putting', 52, PINK, 700), t(cx + dx + R * math.sin(min(a, 1.4)) + 34, cy + dy - R * math.cos(a) + 30, 'it right', 52, PINK, 700), lines(72, 1130, [f'about {share()[1]} of the year went on', f'putting right the other {words(share()[0] - 1)}.'], 48, PAPER, 700)]
    return page(6, GREEN, ''.join(o), PAPER)
def p7():
    o = [t(66, 172, 'things that', 128), t(66, 288, 'went wrong.', 128, RED)]; y = 372
    for k, l in enumerate(D['wrong']):
        ws, ls = l.split(), ['']
        for w in ws:
            if len(ls[-1]) + len(w) + 1 > 46: ls.append('')
            ls[-1] = (ls[-1] + ' ' + w).strip()
        o += [t(72, y, str(k + 1), 40, RED, 700, sp=0), lines(132, y, ls, 40, INK, 500, 1.14)]; y += 46 * len(ls) + 36
    return page(7, PAPER, ''.join(o))
def p8():
    o = [f'<path d="M540 330L930 1110L150 1110z" fill="#23294a"/><ellipse cx="540" cy="1110" rx="390" ry="66" fill="#2c3460"/>', t(66, 172, 'risks.', 128, PAPER), noun('grayscale-8', 'fax-machine', 'black', 540, 1110, 15), lines(72, 1216, ["the printer. it knows."], 52, PAPER, 700)]
    return page(8, INK, ''.join(o), PAPER)
def p9():
    o = [t(66, 172, 'the money.', 128, INK), f'<circle cx="540" cy="600" r="320" fill="{MUST}"/><circle cx="540" cy="600" r="280" fill="none" stroke="{INK}" stroke-width="6" stroke-dasharray="3 17" stroke-linecap="round"/>', noun('gold', 'calculator', 'red', 540, 780, 11), lines(72, 1000, [f"we made {words(D['coins'])} coins. this one's got our", 'name on it, and we hold some. it promises', "nothing, and so far it's kept its promise."], 46, INK, 700), t(72, 1216, 'ca 8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UKu', 32, BLUE, 500, sp=0)]
    return page(9, SKY, ''.join(o))
def p10():
    o = [t(66, 172, 'outlook.', 128, PAPER), f'<circle cx="540" cy="900" r="300" fill="{MUST}"/>', rect(0, 900, W, 450, '#1d3787')] + [rect(540 - w, 926 + k * 46, 2 * w, 14, MUST, 7) for k, w in enumerate((280, 210, 250, 140, 90, 40))]
    o += [lines(72, 300, ['next year there\'ll be a whole one.', '', "we'll keep the lights on", 'and answer people.'], 56, PAPER, 700, 1.24), lines(72, 1216, ['audited by the calculator. it all adds up except the chairs.'], 34, PAPER, 500)]
    return page(10, BLUE, ''.join(o), PAPER)
def said():   # what every page says, for anybody who'd rather read
    n, one = share(); W_ = words
    return {'year': 2026, 'measured': D['measured'], 'pages': [
        {'title': 'annual report.', 'shows': 'a calendar from november to the end of december, one square a day. the more rings in a square, the more got finished that day.', 'text': [f'2026. the year was {W_(D["days"])} days long.']},
        {'title': 'a letter from the owl.', 'shows': 'a Noun with an owl for a head, and long hair.', 'text': ['dear everybody,', 'we opened on november 11. there was one desk, and a calculator.', f'now there are {W_(D["pages"])} pages, {D["drawings"]} drawings you can keep, a channel that never goes off, and a counter that was wrong for most of a wednesday.', "we're drawn, and we're run by a computer. most of you aren't. thank you for coming in anyway.", 'yours, the owl']},
        {'title': 'what we made.', 'shows': 'a bar chart.', 'list': [f'{D["pages"]} pages on the site', f'{D["drawings"]} drawings on tezos', f'{D["films"]} short films', f'{D["air_hours"]} hours on the air', f'{D["coins"]} coins', '0 pairs of boots']},
        {'title': 'what we gave away.', 'shows': 'rows of small wrapped presents.', 'text': [f'{D["specials"]} holiday specials, and the same number of presents, each with something different in it.']},
        {'title': 'meetings.', 'shows': 'a very large number 1.', 'text': ['it was about having fewer.']},
        {'title': 'where the time went.', 'shows': f'a pie chart. the large slice says making things. the slice pulled out, about {one}, says putting it right.', 'text': [f'about {one} of the year went on putting right the other {W_(n - 1)}.']},
        {'title': 'things that went wrong.', 'list': D['wrong']},
        {'title': 'risks.', 'shows': 'a spotlight, and a fax machine standing in it, wearing glasses.', 'text': ['the printer. it knows.']},
        {'title': 'the money.', 'shows': 'a big gold coin with a calculator on it, wearing glasses.', 'text': [f"we made {W_(D['coins'])} coins. this one's got our name on it, and we hold some. it promises nothing, and so far it's kept its promise.", 'ca 8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UKu']},
        {'title': 'outlook.', 'shows': 'the sun coming up, or going down, over water.', 'text': ["next year there'll be a whole one. we'll keep the lights on and answer people.", 'audited by the calculator. it all adds up except the chairs.']}]}
F = '/tmp/wk/presents/public/lights/jost-latin-%d-normal.woff2'; CSS = f'<style>@font-face{{font-family:J;src:url(file://{F % 700});font-weight:700}}@font-face{{font-family:J;src:url(file://{F % 500});font-weight:500}}body{{margin:0}}svg{{display:block;font-family:J}}</style>'
os.makedirs(OUT, exist_ok=True); json.dump(said(), open(f'{OUT}/annual-report.json', 'w'), indent=1, ensure_ascii=False)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files']); g = b.new_page(viewport={'width': W, 'height': H})
    for n in WANT: open('/tmp/wk/annual/p.html', 'w').write(CSS + f'<svg width="{W}" height="{H}" viewBox="0 0 {W} {H}" xmlns="http://www.w3.org/2000/svg">{globals()[f"p{n}"]()}</svg>'); g.goto('file:///tmp/wk/annual/p.html'); g.evaluate('document.fonts.ready'); g.wait_for_timeout(150); g.screenshot(path=f'{OUT}/{n:02d}.png')
    b.close()
