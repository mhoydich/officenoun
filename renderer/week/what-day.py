"""a desk planner for the days between.   python3 what-day.py out.png"""
from _b import *
W, H = 1200, 900; OUT = sys.argv[1]; r = random.Random(29)
G, PAPER, INK, PEN = '#1e6e66', '#f7f3e4', '#20303a', '#1c3f94'
o = []; a = o.append
a(f'<rect width="{W}" height="{H}" fill="#a86f42"/>' + ''.join(f'<path d="M0 {y}C300 {y + r.randint(-18, 18)} 800 {y + r.randint(-18, 18)} 1200 {y + r.randint(-8, 8)}" stroke="#93603a" stroke-width="{r.uniform(1.5, 7):.1f}" fill="none"/>' for y in range(6, 900, 21)))
a('<defs><filter id="bl" x="-10%" y="-10%" width="120%" height="125%"><feGaussianBlur stdDeviation="12"/></filter></defs>')
a('<rect x="40" y="46" width="980" height="800" fill="#000" opacity=".45" filter="url(#bl)" transform="translate(6 12)"/>')
a(f'<rect x="28" y="30" width="984" height="816" rx="8" fill="#27333a"/><rect x="40" y="42" width="960" height="792" fill="{PAPER}"/>')
a(f'<rect x="28" y="30" width="984" height="46" rx="8" fill="#27333a"/>' + ''.join(f'<circle cx="{x}" cy="53" r="5" fill="#c9a85a"/>' for x in range(70, 1000, 75)))
a(T(64, 148, 66, 'week planner', G, 700, fam='Osw') + T(976, 122, 27, 'for the days between', G, 500, 'end', 'Osw', 'letter-spacing="3"') + T(976, 156, 27, 'week of: ______?', G, 500, 'end', 'Osw', 'letter-spacing="3"'))
X, Y, CW = 64, 176, 182.4
a(f'<rect x="{X}" y="{Y}" width="{CW * 5}" height="72" fill="{G}"/>')
for i in range(5):
    x = X + i * CW; a(T(x + CW / 2, Y + 53, 46, 'day', PAPER, 700, 'middle', 'Osw', 'letter-spacing="4"') + f'<path d="M{x} {Y}V790" stroke="{G}" stroke-width="3"/>')
a(f'<path d="M{X + CW * 5} {Y}V790M{X} 790H{X + CW * 5}" stroke="{G}" stroke-width="3" fill="none"/>')
ROWS = (248, 384, 520, 656)
for y in ROWS:
    a(f'<path d="M{X} {y}H{X + CW * 5}" stroke="{G}" stroke-width="3"/>')
    for yy in (y + 46, y + 91): a(f'<path d="M{X} {yy}H{X + CW * 5}" stroke="{G}" stroke-width="1" stroke-dasharray="3 6" opacity=".7"/>')
E = [[['cheese'], ['same'], ['a walk'], ['same']],
     [['a walk'], ['looked in', 'the fridge'], ['cheese'], ['looked', 'again']],
     [['same'], ['nap', '(surprise)'], ['same'], ['cheese,', 'the last of']],
     [['looked in', 'the fridge'], ['cheese'], ['put on', 'real socks'], ['took them', 'off']],
     [['?'], ['a walk', '(to fridge)'], ['is it', 'trash day'], ['same']]]
for i, col in enumerate(E):
    for j, l in enumerate(col):
        x, y = X + i * CW + CW / 2, ROWS[j] + 76 - (len(l) - 1) * 22; z = 62 if l == ['?'] else 39; q = r.uniform(-4, 3)
        a(f'<g transform="rotate({q:.1f} {x} {y})">' + ''.join(T(x, y + k * 40, z, t, PEN, 700, 'middle', 'Hand') for k, t in enumerate(l)) + '</g>')
a(f'<ellipse cx="{X + CW * 4 + 91}" cy="724" rx="78" ry="46" fill="none" stroke="#c92c12" stroke-width="4" transform="rotate(-6 {X + CW * 4 + 91} 724)"/>')
a(f'<circle cx="934" cy="298" r="50" fill="none" stroke="#8a5a30" stroke-width="9" opacity=".22"/>')
a(T(520, 822, 25, 'what day do you make it? guesses welcome.', G, 500, 'middle', 'Osw', 'letter-spacing="1"'))
# a pen, and the planner's owner
a('<g transform="translate(1056 90) rotate(8)"><rect x="0" y="0" width="30" height="330" rx="12" fill="#1c3f94"/><path d="M0 330L15 384L30 330Z" fill="#d8dbe2"/><path d="M11 368L15 384L19 368Z" fill="#1c3f94"/><rect x="24" y="14" width="10" height="118" rx="4" fill="#c9a85a"/></g>')
a(N(('hotbrown', 'calendar', 'square-black'), 1104, 780, 6))
a(T(30, 882, 18, 'serial no. ' + CA, '#fff3da', 600, fam=M) + T(1172, 884, 28, '@officenoun', '#fff3da', 700, 'end'))
render(W, H, ''.join(o), 'pad', OUT, 3)
