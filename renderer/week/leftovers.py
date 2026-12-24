"""a roll of fridge labels.   python3 leftovers.py out.png"""
import random, sys
from _a import *
W, H = 1200, 1500; INK = '#1e2a52'; r = random.Random(8)
o = [face('Hand', 'caveat', 700), face('Marker', 'patrick-hand', 400),
 '''<defs><linearGradient id="roll" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9c4b6"/><stop offset=".28" stop-color="#fffdf6"/><stop offset=".7" stop-color="#eee9da"/><stop offset="1" stop-color="#a9a394"/></linearGradient>
<filter id="bl" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="11"/></filter></defs>''']; a = o.append
a(f'<rect width="{W}" height="{H}" fill="#2f8f7f"/>' + ''.join(f'<circle cx="{x + (30 if (y//60) % 2 else 0)}" cy="{y}" r="4" fill="#fff" opacity=".13"/>' for y in range(20, 1500, 60) for x in range(10, 1200, 60)))
a(T(600, 130, 98, 'leftovers.', '#fff6e0', 700, 'middle', 'J', 'letter-spacing="-2"') + T(600, 190, 36, 'every tub gets a label. that’s the whole system.', '#fff6e0', 500, 'middle'))
SX, SW = 290, 620
# the strip coming off the roll, its end curling up
a(f'<path d="M{SX} 300H{SX+SW}V1366Q600 1394 {SX} 1366Z" fill="#000" opacity=".3" filter="url(#bl)" transform="translate(14 18)"/><path d="M{SX} 300H{SX+SW}V1366H{SX}Z" fill="#e4ddc8"/>')
ROWS = [('frog', 'dec 25', 'mine.', '#ff5f3f'), ('mug', 'dec 25', 'also mine.', '#ffb81f'), ('igloo', 'dec 24', 'ask first.', '#8fb4ff'), ('cake', 'dec 25', 'help yourself, please.', '#ff9fb0'), ('stapler', 'no date', 'not food. leave it.', '#b79bff'), ('you', 'today', '', '#79d3bd')]
LH = 176
for i, (name, date, note, c) in enumerate(ROWS):
    y = 316 + i * (LH + 1)
    a(f'<g transform="rotate({r.uniform(-.5, .5):.2f} 600 {y+LH/2})"><rect x="{SX+22}" y="{y}" width="{SW-44}" height="{LH-14}" rx="16" fill="#fffdf6"/><path d="M{SX+22} {y+16}q0 -16 16 -16h{SW-76}q16 0 16 16v36h-{SW-44}Z" fill="{c}"/>')
    a(T(SX+46, y+38, 27, 'name', INK, 700) + T(SX+SW-46, y+38, 27, date, INK, 700, 'end'))
    a(T(SX+46, y+96, 50, name, INK, 400, 'start', 'Marker'))
    if note: a(T(SX+SW-46, y+142, 56 if len(note) < 12 else 50, note, '#b3240f' if i != 3 else '#1d6b52', 700, 'end', 'Hand'))
    else: a(f'<path d="M{SX+160} {y+136}H{SX+SW-46}" stroke="{INK}" stroke-width="3" stroke-dasharray="3 10" stroke-linecap="round"/>' + T(SX+46, y+144, 30, 'remark', '#6b7394', 500))
    a('</g>')
    if i < len(ROWS) - 1: a(f'<path d="M{SX+8} {y+LH-6}H{SX+SW-8}" stroke="#8d8672" stroke-width="3" stroke-dasharray="10 9"/>')
# the roll itself
a(f'<rect x="{SX-24}" y="228" width="{SW+48}" height="96" rx="20" fill="#000" opacity=".3" filter="url(#bl)" transform="translate(8 16)"/><rect x="{SX-10}" y="222" width="{SW+20}" height="94" fill="url(#roll)"/>')
for x in (SX-10, SX+SW+10): a(f'<ellipse cx="{x}" cy="269" rx="24" ry="47" fill="#d9d3c1" stroke="#8d8672" stroke-width="3"/><ellipse cx="{x}" cy="269" rx="11" ry="22" fill="#a9804f" stroke="#6f5231" stroke-width="3"/>')
a(T(600, 281, 30, 'fridge labels · one roll', '#8d8672', 500, 'middle'))
a(N(('bluegrey', 'pickle', 'square-black'), 1056, 1366, 8))
a(marks(W, H, '#fff6e0', '#fff6e0', .85))
render(''.join(o), W, H, sys.argv[1], 1.8)
