"""the suggestion box, opened.   python3 suggestions.py out.png"""
from _b import *
W, H = 1200, 1500; OUT = sys.argv[1]; r = random.Random(1229)
INK = '#1c2030'
o = [f'<rect width="{W}" height="{H}" fill="#4a2744"/>']; a = o.append
for _ in range(2600): x, y = r.randint(0, W), r.randint(0, H); a(f'<path d="M{x} {y}l{r.randint(-7, 7)} {r.randint(-7, 7)}" stroke="{r.choice(["#5a3454", "#3c1e37"])}" stroke-width="2"/>')
a('<defs><filter id="bl" x="-20%" y="-20%" width="140%" height="150%"><feGaussianBlur stdDeviation="9"/></filter><radialGradient id="lt" cx=".5" cy=".25" r=".85"><stop offset="0" stop-color="#ffe2b0" stop-opacity=".18"/><stop offset="1" stop-color="#12040f" stop-opacity=".5"/></radialGradient></defs><rect width="1200" height="1500" fill="url(#lt)"/>')
a(T(600, 122, 78, 'the suggestion box, opened.', '#ffeecb', 700, 'middle', ex='letter-spacing="-2"'))
def grain(x, y, w, h, n):
    for i in range(n):
        yy = y + 8 + i * (h - 16) / n; a(f'<path d="M{x + 4} {yy:.0f}C{x + w * .3:.0f} {yy + r.randint(-12, 12):.0f} {x + w * .65:.0f} {yy + r.randint(-12, 12):.0f} {x + w - 4} {yy + r.randint(-4, 4):.0f}" stroke="#8a5428" stroke-width="{r.uniform(1.5, 4):.1f}" fill="none" opacity=".75"/>')
# the box: lid back, dark inside, front
a('<ellipse cx="600" cy="562" rx="370" ry="34" fill="#000" opacity=".5" filter="url(#bl)"/>')
a('<path d="M330 172H870L896 318H304Z" fill="#c08448" stroke="#4e2c12" stroke-width="6" stroke-linejoin="round"/>'); grain(330, 180, 540, 130, 9)
a('<path d="M370 196H830L844 292H356Z" fill="none" stroke="#7a4a22" stroke-width="5"/><rect x="500" y="232" width="200" height="22" rx="11" fill="#2a1608" stroke="#d9b45a" stroke-width="7"/>')
a('<path d="M304 318H896L870 372H330Z" fill="#2a1608" stroke="#4e2c12" stroke-width="6"/>')
for x, q, c in ((380, -10, '#fdf6e0'), (470, 7, '#cfe6ff'), (640, -5, '#ffe38a'), (728, 12, '#ffd1dc')): a(f'<rect x="{x}" y="326" width="92" height="56" fill="{c}" transform="rotate({q} {x + 46} 354)"/>')
a('<path d="M304 352H896V560H304Z" fill="#b5753a" stroke="#4e2c12" stroke-width="6" stroke-linejoin="round"/>'); grain(304, 352, 592, 208, 14)
for x in (306, 858): a(f'<path d="M{x} 354h36v36l-36 0ZM{x} 522h36v36h-36Z" fill="#d9b45a" stroke="#7a5a1a" stroke-width="3"/>')
a('<rect x="420" y="414" width="360" height="86" rx="10" fill="#e2bd62" stroke="#7a5a1a" stroke-width="5"/>' + ''.join(f'<circle cx="{x}" cy="457" r="6" fill="#7a5a1a"/>' for x in (440, 760)) + T(600, 474, 48, 'suggestions', '#3a2408', 700, 'middle', 'Play'))
def slip(x, y, w, h, q, c, inner, lined=False, pin=True):
    a(f'<g transform="translate({x} {y}) rotate({q})"><rect x="{-w / 2 + 8}" y="{-h / 2 + 12}" width="{w}" height="{h}" fill="#000" opacity=".45" filter="url(#bl)"/>')
    z = [(-w / 2 + i * w / 12, -h / 2 + r.uniform(-3, 3)) for i in range(13)] + [(w / 2 - i * w / 12, h / 2 + r.uniform(-3, 3)) for i in range(13)]
    a('<path d="M' + 'L'.join(f'{u:.0f} {v:.0f}' for u, v in z) + f'Z" fill="{c}"/>')
    if lined: a(''.join(f'<path d="M{-w / 2 + 8} {v}H{w / 2 - 8}" stroke="#9bbbe0" stroke-width="2"/>' for v in range(int(-h / 2 + 40), int(h / 2 - 10), 40)))
    a(inner + '</g>')
def say(lines, z, fam, col=INK, lh=1.08, w=700):
    y0 = -(len(lines) - 1) * z * lh / 2 + z * .3
    return ''.join(T(0, y0 + i * z * lh, z, l, col, w, 'middle', fam) for i, l in enumerate(lines))
slip(232, 692, 340, 190, -6, '#fdf6e0', say(['more chairs'], 58, 'Hand', '#1c3f94'), True)
slip(603, 706, 316, 176, 4, '#ffe38a', say(['fewer', 'chairs'], 54, 'Elite', INK, 1.08, 400))
slip(968, 690, 330, 196, -3, '#cfe6ff', say(['who keeps', 'doing this'], 52, 'Kalam', '#8a1c12'))
cat = f'<g stroke="{INK}" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M-52 -18L-60 -78L-24 -52Q0 -60 24 -52L60 -78L52 -18Q56 26 0 30Q-56 26 -52 -18Z"/><path d="M-22 -18v4M22 -18v4M-7 0L0 6L7 0M-20 8L-92 0M-20 16L-88 30M20 8L92 0M20 16L88 30"/><path d="M-30 30Q-60 92 0 90Q60 92 30 30M46 82Q110 92 98 30"/></g>'
slip(226, 948, 300, 262, 5, '#fffdf6', f'<g transform="translate(-6 -18)">{cat}</g>' + T(0, 112, 34, '(a cat)', INK, 400, 'middle', 'Shadow'))
slip(598, 940, 350, 246, -3, '#c9e8c0', say(['a second kettle,', 'so the first one', 'has someone'], 40, 'Patrick', '#14402a', 1.15, 400))
slip(976, 952, 322, 236, 6, '#ffd1dc', say(['could', 'january', 'be later'], 52, 'Shadow', '#5a1a48', 1.05, 400))
slip(318, 1184, 420, 180, -4, '#e8d5b0', T(0, -6, 33, 'i’d like a day off.', INK, 700, 'middle', 'Courier') + T(170, 58, 44, 'love, the box', '#7a3a10', 700, 'end', 'Hand'))
slip(786, 1188, 420, 170, 3, '#fdf6e0', say(['whoever hums:', 'lovely. carry on.'], 48, 'Hand', '#1f6a4a', 1.05), True)
a(T(56, 1346, 70, 'put one in.', '#ffeecb', 700) + T(56, 1414, 52, 'we’ll read it out.', '#ffc54a', 700))
a(N(('bege-crt', 'index-card', 'square-black'), 1060, 1424, 5, .4))
a(foot(W, H, '#e8c8e0', '#ffeecb', 1474, 56, 36))
render(W, H, ''.join(o), 'sugg', OUT, 3.6)
