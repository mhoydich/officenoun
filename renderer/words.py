"""four more things the machine sells.   python3 words.py rate|receipt|mood|kudos spec.json out.png
rate    {"thing", "stars" (halves ok), "why", "noun"}
receipt {"name", "items": [["what", "0.00"], ...], "note", "noun"}
mood    {"name", "mood", "noun"}
kudos   {"to", "from", "word", "say", "ticks": [bool x4]}"""
import json, math, os, random, sys, textwrap
os.environ['SHOTDIR'] = '/tmp/wk/vend/o'; sys.path[:0] = ['/tmp/live/renderer']
import cv2, numpy as np
from punch import FACE, b64, noun, Shot, CA
from PIL import ImageFont
KIND, J, OUT = sys.argv[1], json.load(open(sys.argv[2])), sys.argv[3]; W, H = 1200, 900; R3 = '/tmp/wk/streets3-fonts/node_modules/@fontsource/'; INK = '#13204d'; r = random.Random(json.dumps(J))
JF = ImageFont.truetype('/tmp/wk/presents/public/lights/jost-latin-700-normal.woff2', 200); wide = lambda t, z: JF.getlength(t) / 200 * z
def lay(t, w, zs, n): return next(((l, z) for z in zs for c in range(8, 60) for l in [textwrap.wrap(t, c)] if len(l) <= n and max(wide(x, z) for x in l) <= w), (textwrap.wrap(t, 40)[:n], zs[-1]))
esc = lambda t: str(t).replace('&', '&amp;').replace('<', '&lt;')
T = lambda x, y, z, t, fill=INK, w=700, an='start', fam='J', ex='': f'<text x="{x}" y="{y}" font-size="{z}" font-weight="{w}" fill="{fill}" text-anchor="{an}" font-family="{fam}" {ex}>{esc(t)}</text>'
N = lambda g, x, y, z: f'<ellipse cx="{x}" cy="{y}" rx="{z * 12}" ry="{z * 1.5:.0f}" fill="#000" opacity=".38"/><image x="{x - 16 * z}" y="{y - 32 * z}" width="{32 * z}" height="{32 * z}" href="{b64(noun(tuple(g), z))}" style="image-rendering:pixelated"/>'
M = "'IBM Plex Mono'"; o = [FACE + f'<style>@font-face{{font-family:Hand;src:url(file://{R3}caveat/files/caveat-latin-700-normal.woff2);font-weight:700}}</style><defs><filter id="bl" x="-20%" y="-20%" width="140%" height="150%"><feGaussianBlur stdDeviation="13"/></filter></defs>']; a = o.append
foot = lambda bg, c1, c2, tag: a(f'<rect y="852" width="1200" height="48" fill="{bg}"/>' + T(28, 884, 21, 'serial no. ' + CA, c1, 700, 'start', M) + T(1172, 885, 28, '@officenoun', c2, 700, 'end') + T(866, 884, 22, tag, c2, 700, 'middle', ex='opacity=".75"'))
if KIND == 'rate':
    bg, bd = r.choice([('#79d3bd', '#5fbfa6'), ('#ff9fb0', '#ef8399'), ('#8fb4ff', '#779fef'), ('#ffd45a', '#f2c03a')]); a(f'<rect width="1200" height="900" fill="{bg}"/>' + ''.join(f'<rect x="{x + 2}" y="{y + 2}" width="96" height="96" fill="none" stroke="{bd}" stroke-width="5"/>' for x in range(0, 1200, 100) for y in range(0, 900, 100)))
    a('<rect x="58" y="52" width="800" height="764" rx="22" fill="#000" opacity=".35" filter="url(#bl)" transform="translate(10 18)"/><rect x="58" y="52" width="800" height="764" rx="22" fill="#13204d"/><rect x="82" y="76" width="752" height="716" rx="8" fill="#fffdf6"/>' + ''.join(f'<circle cx="{x}" cy="{y}" r="8" fill="#9aa0ad"/>' for x in (74, 842) for y in (68, 800)))
    a('<rect x="82" y="76" width="752" height="86" fill="#ffb81f"/>' + T(458, 134, 45, 'inspected by the office', INK, 700, 'middle')); L, z = lay(J['thing'], 690, (112, 100, 88, 78, 68, 58, 50), 2); y0 = 262 if len(L) == 1 else 236
    for i, l in enumerate(L): a(T(458, y0 + i * z * .98, z, l, INK, 700, 'middle', ex='letter-spacing="-2"'))
    star = lambda x, y, s: 'M' + 'L'.join(f'{x + s * (1 if k % 2 == 0 else .46) * math.sin(k * math.pi / 5):.1f} {y - s * (1 if k % 2 == 0 else .46) * math.cos(k * math.pi / 5):.1f}' for k in range(10)) + 'Z'
    for i in range(5):
        x, y = 184 + i * 137, 452; f = max(0, min(1, J['stars'] - i)); a(f'<path d="{star(x, y, 66)}" fill="#efe8d6" stroke="{INK}" stroke-width="7" stroke-linejoin="round"/>' + (f'<clipPath id="s{i}"><rect x="{x - 70}" y="{y - 80}" width="{140 * f:.0f}" height="160"/></clipPath><path d="{star(x, y, 66)}" fill="#ffb81f" stroke="{INK}" stroke-width="7" stroke-linejoin="round" clip-path="url(#s{i})"/>' if f else ''))
    L, z = lay(J['why'], 676, (46, 43, 40, 37, 34), 3)
    for i, l in enumerate(L): a(T(458, 592 + (3 - len(L)) * z * .4 + i * z * 1.14, z, l, INK, 700, 'middle'))
    a('<path d="M112 736H804" stroke="#d9d0b6" stroke-width="3"/>' + T(112, 772, 25, 'dec 24, 2026', '#5a6488', 700) + T(804, 774, 34, 'the inspector', '#33488f', 700, 'end', 'Hand') + '<g transform="rotate(-9 758 700)"><rect x="690" y="674" width="136" height="50" rx="8" fill="none" stroke="#c92c12" stroke-width="5"/>' + T(758, 709, 30, 'final', '#c92c12', 700, 'middle') + '</g>')
    a(N(J['noun'], 1018, 808, 11)); foot(INK, '#ffd45a', '#ffeecb', '')
if KIND == 'receipt':
    b1, b2 = r.choice([('#33488f', '#2a3c7a'), ('#c92c12', '#b0240d'), ('#2c8f7c', '#247a69'), ('#b06fd0', '#9d5cbe')]); a(f'<rect width="1200" height="900" fill="{b1}"/>' + ''.join(f'<path d="M{x} 0L{x - 300} 900H{x - 240}L{x + 60} 0Z" fill="{b2}"/>' for x in range(0, 1600, 120)))
    zz = lambda y, d: ''.join(f'L{110 + (i + .5) * 28.5:.1f} {y + d}L{110 + (i + 1) * 28.5:.1f} {y}' for i in range(20)); p = f'M110 34{zz(34, -16)}V806' + ''.join(f'L{680 - (i + .5) * 28.5:.1f} {822}L{680 - (i + 1) * 28.5:.1f} 806' for i in range(20)) + 'Z'
    a(f'<g transform="rotate(-1.6 395 430)"><path d="{p}" fill="#000" opacity=".45" filter="url(#bl)" transform="translate(12 16)"/><path d="{p}" fill="#fffdf6"/>' + T(395, 104, 52, 'office noun', INK, 700, 'middle') + T(395, 138, 23, 'another day at the office', '#5a6488', 700, 'middle', M) + T(146, 186, 22, 'dec 24, 2026', INK, 700, 'start', M) + T(644, 186, 22, 'till 1', INK, 700, 'end', M) + '<path d="M146 204H644" stroke="#13204d" stroke-width="3" stroke-dasharray="9 7"/>' + T(146, 244, 27, 'for ' + J['name'], '#c92c12', 700, 'start', M))
    y = 294
    for k, v in J['items'][:6]:
        q = textwrap.wrap(k, 25)[:2]
        for i, l in enumerate(q): a(T(146, y + i * 30, 26, l, INK, 700, 'start', M) + (T(644, y, 26, v, INK, 700, 'end', M) if i == 0 else ''))
        y += 30 * len(q) + 15
    y = max(y + 4, 560); a(f'<path d="M146 {y - 12}H644" stroke="#13204d" stroke-width="3" stroke-dasharray="9 7"/>' + T(146, y + 24, 25, 'tax', INK, 700, 'start', M) + T(644, y + 24, 25, 'no', INK, 700, 'end', M) + T(146, y + 82, 56, 'total') + T(644, y + 82, 56, '$0.00', INK, 700, 'end'))
    x = 146
    for ch in CA:
        w = 2 + ord(ch) % 7; a(f'<rect x="{x}" y="{y + 106}" width="{w}" height="50" fill="#13204d"/>') if x < 636 else None; x += w + 3 + ord(ch) % 5
    a(T(395, y + 178, 17.5, CA, INK, 700, 'middle', M) + T(395, min(y + 212, 796), 24, J['note'], '#c92c12', 700, 'middle') + '</g>'); a(N(J.get('noun') or ['gold', 'cash-register', 'square-black'], 946, 806, 14)); a('<g transform="translate(938 210)"><path d="M-176 -96H176Q194 -96 194 -78V54Q194 72 176 72H24L-26 128L-34 72H-176Q-194 72 -194 54V-78Q-194 -96 -176 -96Z" fill="#fffdf6"/>' + T(0, -20, 41, 'that’s nothing.', INK, 700, 'middle') + T(0, 34, 36, 'bag?', '#c92c12', 700, 'middle') + '</g>'); a('<rect y="852" width="1200" height="48" fill="#0b1533"/>' + T(1172, 885, 28, '@officenoun', '#ffeecb', 700, 'end') + T(28, 884, 23, 'no refunds on time.', '#8fb4ff'))
if KIND == 'mood':
    a('<rect width="1200" height="900" fill="#e8d9b8"/>' + ''.join(f'<path d="M{x} 0V900" stroke="#dccaa2" stroke-width="22"/>' for x in range(20, 1200, 74)) + '<rect x="48" y="44" width="826" height="776" rx="16" fill="#000" opacity=".35" filter="url(#bl)" transform="translate(10 18)"/><rect x="48" y="44" width="826" height="776" rx="16" fill="#8a5a34"/><rect x="72" y="68" width="778" height="728" rx="6" fill="#1f4f41"/>')
    a(T(112, 138, 58, 'who’s in') + '') if False else a(T(108, 136, 56, 'who’s in', '#ffeecb') + T(566, 134, 31, 'in', '#ffd45a', 700, 'middle') + T(630, 134, 31, 'out', '#ffd45a', 700, 'middle') + T(690, 134, 31, 'mood', '#ffd45a') + '<path d="M104 158H818" stroke="#ffeecb" stroke-width="4"/>')
    R = [('the coffee', 1, 'on'), ('the stapler', 0, '?'), ('legal', 0, 'see above'), (J['name'], 1, J['mood']), ('the printer', 1, 'don’t'), ('everybody', 1, 'fine')]; y = 158
    for i, (n, on, m) in enumerate(R):
        me = i == 3; h = 176 if me else 92
        if me: a(f'<rect x="84" y="{y + 8}" width="754" height="{h - 16}" rx="8" fill="#ffd45a"/>')
        c = INK if me else '#ffeecb'; z = min(66 if me else 40, 400 / max(1, wide(n, 1))) ; cy = y + (h / 2 if not me else 62); a(T(112, cy + z * .34, z, n, c)); a(f'<circle cx="566" cy="{cy}" r="17" fill="#0b1533" opacity=".45"/><circle cx="630" cy="{cy}" r="17" fill="#0b1533" opacity=".45"/><circle cx="{566 if on else 630}" cy="{cy - 3}" r="20" fill="{"#79d3bd" if on else "#ff5f3f"}" stroke="#0b1533" stroke-width="4"/>')
        if me: L, z = lay(m, 690, (54, 48, 42, 37, 33), 1); a(T(112, y + 142, z, L[0], '#c92c12'))
        else: a(T(690, cy + 11, 33, m, '#a8d8c4', 700, 'start', 'Hand'))
        y += h
        if i < 5 and not me and i != 2: a(f'<path d="M104 {y}H818" stroke="#ffeecb" stroke-opacity=".25" stroke-width="2"/>')
    a(N(J['noun'], 1030, 812, 10)); foot(INK, '#ffd45a', '#ffeecb', '')
if KIND == 'kudos':
    b1, b2 = r.choice([('#5a4330', '#4d3827'), ('#2a3c7a', '#22326a'), ('#2c6e60', '#245d51')]); a(f'<rect width="1200" height="900" fill="{b1}"/>' + ''.join(f'<path d="M0 {y}H1200" stroke="{b2}" stroke-width="{r.uniform(2, 9):.1f}"/>' for y in range(8, 860, 23)))
    a('<g transform="rotate(-2 420 430)"><rect x="66" y="42" width="716" height="784" fill="#000" opacity=".45" filter="url(#bl)" transform="translate(12 18)"/><rect x="66" y="42" width="716" height="784" fill="#ffb3c4"/><rect x="66" y="42" width="716" height="26" fill="#e8748a"/>' + T(424, 142, 62, 'while you were out', '#8c1a3a', 700, 'middle'))
    for y, k, v in ((212, 'to', J['to']), (278, 'from', J['from'])): a(T(104, y, 30, k, '#8c1a3a') + f'<path d="M190 {y + 10}H744" stroke="#8c1a3a" stroke-width="3"/>' + T(202, y, min(48, 500 / max(1, wide(v, 1)) * 1.25), v, '#22326a', 700, 'start', 'Hand'))
    for i, (k, on) in enumerate(zip(('came by', 'said it twice', 'wants nothing', 'will be back'), J.get('ticks', [1, 1, 1, 0]))): x, y = 104 + (i % 2) * 330, 336 + (i // 2) * 56; a(f'<rect x="{x}" y="{y - 26}" width="34" height="34" fill="#ffd9e2" stroke="#8c1a3a" stroke-width="4"/>' + (f'<path d="M{x + 5} {y - 10}l10 11l22 -32" stroke="#22326a" stroke-width="7" fill="none" stroke-linecap="round"/>' if on else '') + T(x + 50, y, 32, k, '#8c1a3a'))
    a(T(104, 470, 30, 'message', '#8c1a3a') + ''.join(f'<path d="M104 {y}H744" stroke="#8c1a3a" stroke-opacity=".5" stroke-width="2.5"/>' for y in (560, 636, 712))); a(T(116, 548, 74, J['word'], '#22326a', 700, 'start', 'Hand')); L = textwrap.wrap(J['say'], 34)[:2]; a(''.join(T(116, 624 + i * 76, 48, l, '#22326a', 700, 'start', 'Hand') for i, l in enumerate(L)) + T(104, 780, 28, 'taken by', '#8c1a3a') + T(230, 782, 44, 'the front desk', '#22326a', 700, 'start', 'Hand') + '</g>')
    a('<g transform="translate(980 176)"><ellipse cx="6" cy="112" rx="176" ry="26" fill="#000" opacity=".4"/><path d="M-130 100L-92 10H92L130 100Z" fill="#c92c12"/><circle cy="56" r="42" fill="#fffdf6"/>' + ''.join(f'<circle cx="{30 * math.cos(t):.0f}" cy="{56 + 30 * math.sin(t):.0f}" r="6" fill="#13204d"/>' for t in [i * math.pi / 5 for i in range(10)]) + '<path d="M-150 -4Q-150 -62 0 -62Q150 -62 150 -4L96 4Q90 -26 0 -26Q-90 -26 -96 4Z" fill="#a81f0a"/></g>'); a(N(J.get('noun') or ['computerblue', 'cordlessphone', 'square-red'], 984, 808, 13)); foot('#0b1533', '#ffd45a', '#ffeecb', '')
with Shot() as h: im = h.svg(W, H, ''.join(o), 'w', False)[..., :3].astype(np.float32)
im += np.random.default_rng(5).normal(0, 2.8, im.shape[:2])[..., None]; cv2.imwrite(OUT, np.clip(im, 0, 255).astype(np.uint8)); print(OUT)
