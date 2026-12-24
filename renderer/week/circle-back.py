"""january 2027 on the office wall, pencilled in.   python3 circle-back.py out.png"""
from _b import *
import datetime
W, H = 1200, 1500; OUT = sys.argv[1]; r = random.Random(2027)
INK, RED, PAPER = '#1d2433', '#c92c12', '#fbf8f0'
o = []; a = o.append
a(f'<rect width="{W}" height="{H}" fill="#7f9c96"/>' + ''.join(f'<path d="M{x} 0V{H}" stroke="#76928c" stroke-width="12"/>' for x in range(18, W, 46)))
a('<defs><filter id="bl" x="-10%" y="-10%" width="120%" height="125%"><feGaussianBlur stdDeviation="16"/></filter></defs>')
a(f'<rect x="56" y="78" width="1104" height="1340" fill="#000" opacity=".4" filter="url(#bl)"/><rect x="44" y="56" width="1112" height="1348" fill="{PAPER}"/>')
# the nail and the wire binding
a('<path d="M520 58L600 18L680 58" stroke="#3a3f48" stroke-width="4" fill="none"/><circle cx="600" cy="18" r="10" fill="#2a2e36"/><circle cx="597" cy="15" r="3" fill="#cfd4dc"/>')
for x in range(86, 1130, 34):
    if not 500 < x < 690: a(f'<circle cx="{x}" cy="84" r="7" fill="#5f6b70"/><path d="M{x} 84q-8 -44 6 -40" stroke="#b9c0c8" stroke-width="5" fill="none"/>')
a(T(68, 218, 126, 'january', RED, 700, fam='Play') + T(1132, 218, 126, '2027', INK, 400, 'end', 'Play'))
a(T(72, 264, 29, 'shared calendar. pencil only. nobody has an eraser.', '#5a6488', 700))
X, Y, CW, CH = 68, 336, 152, 176
for i, d in enumerate(('mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun')):
    a(f'<rect x="{X + i * CW}" y="{Y - 48}" width="{CW}" height="48" fill="{INK if i < 5 else RED}"/>' + T(X + i * CW + CW / 2, Y - 14, 28, d, PAPER, 700, 'middle'))
first = datetime.date(2027, 1, 1).weekday(); assert first == 4
for row in range(5):
    for col in range(7):
        x, y = X + col * CW, Y + row * CH; day = row * 7 + col - first + 1
        a(f'<rect x="{x}" y="{y}" width="{CW}" height="{CH}" fill="{"#f1ecdf" if day < 1 or col > 4 else "none"}" stroke="#8c8a84" stroke-width="2"/>')
        if day >= 1: a(T(x + 10, y + 34, 30, day, RED if col > 4 or day == 1 else INK, 700))
# hands: (font, colour, size, weight)
P = ('Shadow', '#4b4f57', 29, 400); B = ('Hand', '#1f4fae', 36, 700); K = ('Patrick', '#222222', 29, 400); G = ('Kalam', '#1f7a4d', 27, 700); R_ = ('Kalam', '#b4231a', 27, 400)
def write(day, lines, hand, dy=0, rot=None):
    c = day + first - 1; x, y = X + (c % 7) * CW + CW / 2, Y + (c // 7) * CH + 78 + dy; fam, col, z, w = hand; q = r.uniform(-5, 4) if rot is None else rot
    a(f'<g transform="rotate({q:.1f} {x} {y + 20})" opacity=".94">' + ''.join(T(x, y + i * z * 1.04, z, l, col, w, 'middle', fam) for i, l in enumerate(lines)) + '</g>')
a(f'<g transform="rotate(-4 372 436)">' + T(372, 424, 46, 'still last year', '#6b6f77', 400, 'middle', 'Shadow') + '<path d="M150 446H590M150 446l18 -10M150 446l18 10" stroke="#6b6f77" stroke-width="3" fill="none"/></g>')
write(1, ['no.'], B, 18); write(4, ['that', 'thing'], B, 6); write(5, ['the', 'other', 'thing'], K)
write(7, ['legal,', 'again'], R_, 8); write(8, ['that thing', 'moved', 'to 12'], P); write(12, ['that thing', '(for real)'], B, 4)
write(14, ['legal,', 'still'], R_, 12); write(19, ['?'], ('Hand', '#4b4f57', 76, 700), 28)
write(21, ['ask who', 'has the', 'stapler'], G); write(26, ['legal', '(a different', 'legal)'], R_, 4); write(29, ['circle', 'back re:', 'circling'], K)
write(16, ['nothing.', 'keep it', 'that way'], P)
write(22, ['the other', 'other', 'thing'], B, 0); write(11, ['circle', 'back'], G, 10)
x, y = X + 4 * CW + 76, Y + 3 * CH + 100
a(f'<ellipse cx="{X + 0 * CW + 76}" cy="{Y + 2 * CH + 96}" rx="68" ry="58" fill="none" stroke="#1f7a4d" stroke-width="4" transform="rotate(-9 {X + 76} {Y + 2 * CH + 96})"/>')
a(f'<circle cx="{X + 6 * CW + 80}" cy="{Y + 2 * CH + 108}" r="34" fill="none" stroke="#9a6a3a" stroke-width="7" opacity=".3"/>')
a(T(72, 1280, 54, 'reply “circle back” and a thing.', INK, 700) + T(72, 1342, 46, 'we’ll pencil it in.', RED, 700))
a(N(('yellow', 'pencil-tip', 'square-black'), 1036, 1372, 5, .18))
a(foot(W, H, '#14202c', '#0b1533', 1470))
render(W, H, ''.join(o), 'cal', OUT, 2.8)
