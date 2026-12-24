"""what a market cap isn't: two tins on a grocer's shelf, one labelled, one cut open, and a jug.   python3 tin.py out.png"""
from _x import *
W, H = 1200, 1500; OUT = sys.argv[1]
INK, CREAM, RED, TEAL, SUN = '#1d2b33', '#f8eed3', '#c92c12', '#1f6f6a', '#ffb81f'
o = []; a = o.append
a(face('Alfa', 'alfa-slab-one') + face('Lob', 'lobster'))
a('<defs><linearGradient id="met" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#6d7478"/><stop offset=".18" stop-color="#e9edee"/><stop offset=".34" stop-color="#b9c0c3"/><stop offset=".62" stop-color="#d9dee0"/><stop offset=".86" stop-color="#959da1"/><stop offset="1" stop-color="#595f63"/></linearGradient>'
  '<linearGradient id="lab" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".38"/><stop offset=".2" stop-color="#fff" stop-opacity=".16"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset=".8" stop-color="#000" stop-opacity=".06"/><stop offset="1" stop-color="#000" stop-opacity=".42"/></linearGradient>'
  '<linearGradient id="in" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#2d3437"/><stop offset=".45" stop-color="#596165"/><stop offset="1" stop-color="#24292c"/></linearGradient>'
  '<pattern id="ging" width="48" height="48" patternUnits="userSpaceOnUse"><rect width="48" height="48" fill="#f8eed3"/><rect width="24" height="48" fill="#d8a58a" opacity=".22"/><rect width="48" height="24" fill="#d8a58a" opacity=".22"/></pattern></defs>')
a(f'<rect width="{W}" height="{H}" fill="url(#ging)"/>')
a(T(40, 56, 26, 'the office explains · no. 4', RED, 700))
a(T(600, 168, 82, 'what a market cap isn’t', INK, 400, 'middle', 'Alfa'))
a(T(600, 232, 36, 'it’s one price times every coin there is.', TEAL, 700, 'middle'))
TOP, BOT, RY = 388, 1030, 46
def body(x, w, fill): return f'<path d="M{x} {TOP}V{BOT}A{w / 2} {RY} 0 0 0 {x + w} {BOT}V{TOP}Z" fill="{fill}"/>'
def rims(x, w): return ''.join(f'<path d="M{x} {y}A{w / 2} {RY} 0 0 0 {x + w} {y}" fill="none" stroke="{c}" stroke-width="{q}"/>' for y, c, q in ((TOP + 26, '#7b8387', 5), (TOP + 34, '#eef1f2', 4), (BOT - 30, '#7b8387', 5), (BOT - 22, '#eef1f2', 4), (BOT, '#6d7478', 10)))
def mouth(x, w): return f'<ellipse cx="{x + w / 2}" cy="{TOP}" rx="{w / 2}" ry="{RY}" fill="url(#met)" stroke="#596165" stroke-width="4"/><ellipse cx="{x + w / 2}" cy="{TOP + 3}" rx="{w / 2 - 20}" ry="{RY - 10}" fill="url(#in)"/>'
# the shelf
a(f'<rect x="0" y="{BOT + 34}" width="1200" height="30" fill="#a8693a"/><rect x="0" y="{BOT + 64}" width="1200" height="16" fill="#7a4522"/>')
for x, w in ((60, 500), (640, 500)): a(f'<ellipse cx="{x + w / 2 + 14}" cy="{BOT + 40}" rx="{w / 2 + 6}" ry="30" fill="#000" opacity=".22"/>')
# tin one: the proud one
x, w = 60, 500; cx = x + w / 2
a(f'<g transform="rotate(20 {x + w - 90} {TOP - 36})"><ellipse cx="{x + w - 80}" cy="{TOP - 66}" rx="104" ry="66" fill="url(#met)" stroke="#596165" stroke-width="5"/><ellipse cx="{x + w - 80}" cy="{TOP - 66}" rx="80" ry="47" fill="none" stroke="#7b8387" stroke-width="5"/></g>')
a(body(x, w, 'url(#met)')); a(mouth(x, w))
ly0, ly1 = TOP + 58, BOT - 52
lab = f'M{x} {ly0}A{w / 2} {RY} 0 0 0 {x + w} {ly0}V{ly1}A{w / 2} {RY} 0 0 1 {x} {ly1}Z'
a(f'<clipPath id="lc"><path d="{lab}"/></clipPath><path d="{lab}" fill="{RED}"/><g clip-path="url(#lc)">')
for i in range(20): a(f'<path d="M{cx} 690L{cx + 700 * __import__("math").cos(i * .314159 * 1)} {690 + 700 * __import__("math").sin(i * .314159)}L{cx + 700 * __import__("math").cos(i * .314159 + .157)} {690 + 700 * __import__("math").sin(i * .314159 + .157)}Z" fill="#df4526"/>')
a('</g>')
a(T(cx, 535, 46, 'office brand', CREAM, 400, 'middle', 'Lob'))
a(T(cx, 612, 58, 'MARKET CAP', CREAM, 400, 'middle', 'Alfa'))
a(f'<rect x="{x + 36}" y="640" width="{w - 72}" height="150" rx="75" fill="{CREAM}" stroke="{SUN}" stroke-width="8"/>')
a(T(cx, 683, 30, 'about', INK, 700, 'middle')); a(T(cx, 757, 82, '$79,600', RED, 400, 'middle', 'Alfa'))
a(T(cx, 836, 36, '$0.0000796 a coin', CREAM, 700, 'middle'))
a(T(cx, 882, 36, '× 1 billion coins', CREAM, 700, 'middle'))
a(T(cx, 940, 27, 'contents may have settled', '#ffe3a0', 500, 'middle', ex='font-style="italic"'))
a(f'<path d="{lab}" fill="url(#lab)"/>'); a(rims(x, w))
# tin two: cut open, to the same scale
x = 640; cx = x + w / 2
a(body(x, w, 'url(#met)')); a(mouth(x, w))
iy0, iy1 = TOP + 74, BOT - 28
a(f'<path d="M{x + 30} {iy0}H{x + w - 30}V{iy1}Q{cx} {iy1 + 56} {x + 30} {iy1}Z" fill="#232a2e" stroke="#eef1f2" stroke-width="7" stroke-linejoin="round"/>')
full = iy1 + 18 - iy0; lvl = iy1 + 18 - full * 9700 / 79600
a(f'<clipPath id="ic"><path d="M{x + 34} {iy0 + 4}H{x + w - 34}V{iy1}Q{cx} {iy1 + 52} {x + 34} {iy1}Z"/></clipPath><g clip-path="url(#ic)"><rect x="{x}" y="{lvl}" width="{w}" height="200" fill="#8c68e8"/>')
for row in range(4):
    for i in range(10): a(f'<ellipse cx="{x + 40 + i * 52 + (row % 2) * 26}" cy="{lvl + 12 + row * 24}" rx="27" ry="11" fill="#c9a8ff" stroke="#4b2e96" stroke-width="3"/>')
a('</g>')
a(T(cx, 526, 30, 'that’s not money', CREAM, 700, 'middle')); a(T(cx, 562, 30, 'anybody has.', CREAM, 700, 'middle'))
a(T(cx, 606, 30, 'it’s the last price,', '#b9c6cc', 500, 'middle')); a(T(cx, 642, 30, 'multiplied.', '#b9c6cc', 500, 'middle'))
a(f'<path d="M{x + 40} {lvl - 8}H{x + w - 40}" stroke="{SUN}" stroke-width="4" stroke-dasharray="12 9"/>')
a(T(cx, 736, 30, 'what’s really in the pool', CREAM, 500, 'middle')); a(T(cx, 772, 30, 'to pay people with:', CREAM, 500, 'middle'))
a(T(cx, 852, 80, '$9,700', SUN, 400, 'middle', 'Alfa')); a(T(cx, 896, 34, 'about, in SOL', SUN, 700, 'middle'))
a(f'<path d="M{cx} 908v{lvl - 928}m-14 -14l14 16l14 -16" fill="none" stroke="{SUN}" stroke-width="5"/>') if lvl - 908 > 24 else None
a(rims(x, w))
# the jug: everybody at once
jy = 1150
a(f'<rect x="40" y="{jy - 16}" width="1120" height="226" rx="20" fill="#fffaf0" stroke="{TEAL}" stroke-width="4"/>')
glass = f'M90 {jy + 10}H250L236 {jy + 184}Q235 {jy + 194} 224 {jy + 194}H116Q105 {jy + 194} 104 {jy + 184}Z'
a(f'<clipPath id="jc"><path d="{glass}"/></clipPath><path d="M248 {jy + 40}q64 4 52 62q-10 46 -62 46" fill="none" stroke="#8fb4bd" stroke-width="16"/><path d="{glass}" fill="#e3f4f5"/>')
jl = jy + 194 - 160 * .84
a(f'<g clip-path="url(#jc)"><rect x="80" y="{jl}" width="200" height="200" fill="#a98bf2"/><ellipse cx="170" cy="{jl}" rx="90" ry="9" fill="#c9a8ff"/></g><path d="{glass}" fill="none" stroke="#4c7f8a" stroke-width="5"/>')
for i in range(1, 10): a(f'<path d="M108 {jy + 194 - 16 * i}h{20 if i == 5 else 12}" stroke="#1d2b33" stroke-width="3"/>')
a(T(181, jy + 130, 32, '$8,400', INK, 700, 'middle'))
a(T(340, jy + 46, 36, 'if everybody sold everything at once,', INK, 700))
a(T(340, jy + 92, 36, 'there’d be about $8,400 to share out.', RED, 700))
a(T(340, jy + 140, 29, 'not a scandal. it’s how all of them work.', INK, 500))
a(T(340, jy + 178, 29, 'it’s the other number. hardly anybody tells you it.', INK, 500))
a(T(40, 1402, 28, 'our coin, 24 dec 2026, 12:10 am pacific.', INK, 700))
a(T(40, 1438, 25, 'our own coin. we made it, we hold some, it promises nothing.', INK, 500))
a(N(('teal', 'cannedham', 'square-red'), 860, 1484, 4, .3))
a(T(40, 1476, 18, 'serial no. ' + CA, INK, 500, 'start', MONO)); a(T(1160, 1478, 30, '@officenoun', INK, 700, 'end'))
render(''.join(o), OUT)
