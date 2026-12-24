"""how to read a candle: two wax candles on a chart.   python3 candle.py out.png"""
import random
from _x import *
W, H = 1200, 1500; OUT = sys.argv[1]; r = random.Random(3)
BG, CREAM, SUN, DIM = '#1d1330', '#ffeecb', '#ffb81f', '#c9b8e6'
o = []; a = o.append
a('<defs><radialGradient id="glow" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#6a3f5e"/><stop offset=".6" stop-color="#2e1c45"/><stop offset="1" stop-color="#160e27"/></radialGradient>'
  '<linearGradient id="gw" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#17704f"/><stop offset=".3" stop-color="#3fc08a"/><stop offset=".48" stop-color="#7be0b0"/><stop offset=".72" stop-color="#2ea877"/><stop offset="1" stop-color="#115a40"/></linearGradient>'
  '<linearGradient id="rw" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#9c2410"/><stop offset=".3" stop-color="#ee5a3c"/><stop offset=".48" stop-color="#ff8a6c"/><stop offset=".72" stop-color="#d93f20"/><stop offset="1" stop-color="#7e1b0a"/></linearGradient>'
  '<radialGradient id="fl" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffcf6a" stop-opacity=".55"/><stop offset="1" stop-color="#ffcf6a" stop-opacity="0"/></radialGradient></defs>')
a(f'<rect width="{W}" height="{H}" fill="url(#glow)"/>')
# header
a(T(40, 56, 26, 'the office explains · no. 2', SUN, 700))
a(T(600, 160, 98, 'how to read a candle', CREAM, 700, 'middle', ex='letter-spacing="-2"'))
a(T(600, 215, 34, 'one candle is one slice of time: five minutes,', DIM, 500, 'middle'))
a(T(600, 256, 34, 'an hour, a day. you choose.', DIM, 500, 'middle'))
# the chart
CX, CY, CW, CH = 50, 290, 1100, 730
a(f'<rect x="{CX}" y="{CY}" width="{CW}" height="{CH}" rx="18" fill="#120b22" opacity=".82" stroke="#8d74b8" stroke-width="3"/>')
for y in range(CY + 70, CY + CH - 30, 70): a(f'<path d="M{CX + 14} {y}H{CX + CW - 14}" stroke="#8d74b8" stroke-width="1.5" opacity=".22"/>')
for x in range(CX + 100, CX + CW, 100): a(f'<path d="M{x} {CY + 14}V{CY + CH - 62}" stroke="#8d74b8" stroke-width="1.5" opacity=".22"/>')
a(T(CX + 28, CY + 44, 28, 'price ↑', DIM, 500, 'start', MONO))
a(T(CX + CW - 26, CY + CH - 20, 28, 'time →', DIM, 500, 'end', MONO))
def candle(x, hi, top, bot, lo, g, rim, pool, string):
    w = 170; s = []
    s.append(f'<ellipse cx="{x}" cy="{(top + bot) / 2}" rx="190" ry="{(bot - top) * .8}" fill="url(#fl)" opacity=".45"/>')
    # wicks: braided string, top and bottom
    for y0, y1, c in ((hi, top + 4, 1), (bot - 4, lo, -1)):
        s.append(f'<path d="M{x} {y0}C{x + 5 * c} {y0 + (y1 - y0) * .33} {x - 5 * c} {y0 + (y1 - y0) * .66} {x} {y1}" fill="none" stroke="{string}" stroke-width="11" stroke-linecap="round"/>'
                 f'<path d="M{x} {y0}C{x + 5 * c} {y0 + (y1 - y0) * .33} {x - 5 * c} {y0 + (y1 - y0) * .66} {x} {y1}" fill="none" stroke="#3b2a1c" stroke-width="3" stroke-dasharray="3 8"/>')
        s.append(f'<circle cx="{x}" cy="{y0 if c == 1 else y1}" r="8" fill="#ff9a3c"/>')
    h = w / 2
    s.append(f'<path d="M{x - h} {top + 8}Q{x - h} {top - 10} {x - h + 22} {top - 8}Q{x} {top + 6} {x + h - 22} {top - 8}Q{x + h} {top - 10} {x + h} {top + 8}V{bot - 14}Q{x + h} {bot} {x + h - 16} {bot}H{x - h + 16}Q{x - h} {bot} {x - h} {bot - 14}Z" fill="url(#{g})"/>')
    s.append(f'<ellipse cx="{x}" cy="{top - 1}" rx="{h - 14}" ry="11" fill="{pool}"/><path d="M{x} {top}v-16" stroke="{string}" stroke-width="11" stroke-linecap="round"/>')
    # drips
    for dx, ln, wd in ((-58, 92, 22), (-30, 40, 18), (44, 128, 20), (66, 58, 16)):
        s.append(f'<path d="M{x + dx - wd / 2 - 6} {top - 3}Q{x + dx - wd / 2} {top + 4} {x + dx - wd / 2} {top + 20}V{top + ln}a{wd / 2} {wd / 2} 0 0 0 {wd} 0V{top + 20}Q{x + dx + wd / 2} {top + 4} {x + dx + wd / 2 + 6} {top - 3}Z" fill="{rim}"/><path d="M{x + dx - wd / 4} {top + 16}V{top + ln - 4}" stroke="#fff" stroke-width="3" opacity=".35" stroke-linecap="round"/>')
    s.append(f'<path d="M{x - h + 26} {top + 40}V{bot - 30}" stroke="#fff" stroke-width="9" opacity=".18" stroke-linecap="round"/>')
    return ''.join(s)
GX, RX = 360, 840
g = (GX, 372, 500, 790, 915)   # hi, end, start, lo
rd = (RX, 400, 515, 815, 940)
a(candle(*g, 'gw', '#4fcf98', '#a6f0cd', '#e9dcc0')); a(candle(*rd, 'rw', '#ff7254', '#ffb09a', '#e9dcc0'))
def lead(x0, x1, y): return f'<path d="M{x0} {y}H{x1}" stroke="{CREAM}" stroke-width="2.5" stroke-dasharray="7 7" opacity=".8"/>'
# green labels, left
a(lead(235, GX - 14, g[1]) + T(226, g[1] + 10, 28, 'highest', CREAM, 700, 'end'))
a(lead(235, GX - 92, g[2]) + T(226, g[2] + 10, 34, 'ended', '#7be0b0', 700, 'end'))
a(lead(235, GX - 92, g[3]) + T(226, g[3] + 10, 34, 'started', '#7be0b0', 700, 'end'))
a(lead(235, GX - 14, g[4]) + T(226, g[4] + 10, 28, 'lowest', CREAM, 700, 'end'))
# red labels, right
a(lead(RX + 14, 965, rd[1]) + T(974, rd[1] + 10, 28, 'highest', CREAM))
a(lead(RX + 92, 965, rd[2]) + T(974, rd[2] + 10, 34, 'started', '#ff8a6c'))
a(lead(RX + 92, 965, rd[3]) + T(974, rd[3] + 10, 34, 'ended', '#ff8a6c'))
a(lead(RX + 14, 965, rd[4]) + T(974, rd[4] + 10, 28, 'lowest', CREAM))
# the middle: what the parts are called
def mid(y, t1, t2, to):
    s = T(600, y, 34, t1, CREAM, 700, 'middle') + T(600, y + 36, 27, t2, DIM, 500, 'middle')
    for x0, x1, yy in to: s += f'<path d="M{x0} {y - 10}Q{(x0 + x1) / 2} {y - 10} {x1} {yy}" fill="none" stroke="{SUN}" stroke-width="3.5"/><circle cx="{x1}" cy="{yy}" r="7" fill="{SUN}"/>'
    return s
a(mid(358, 'the wick', 'as far as it got', ((525, GX + 12, 420), (675, RX - 12, 440))))
a(mid(645, 'the body', 'start to end', ((525, GX + 90, 655), (675, RX - 90, 665))))
a(T(GX, 996, 32, 'green: ended higher', '#7be0b0', 700, 'middle'))
a(T(RX, 996, 32, 'red: ended lower', '#ff8a6c', 700, 'middle'))
# three footnotes
def card(x, t1, lines, art):
    s = f'<rect x="{x}" y="1042" width="352" height="262" rx="16" fill="{CREAM}"/>' + art + T(x + 176, 1180, 33, t1, '#1d1330', 700, 'middle')
    for i, l in enumerate(lines): s += T(x + 176, 1222 + i * 35, 27, l, '#4a3a66', 500, 'middle')
    return s
def mini(x, hi, top, bot, lo, c): return f'<path d="M{x} {hi}V{lo}" stroke="#6b543c" stroke-width="5" stroke-linecap="round"/><rect x="{x - 19}" y="{top}" width="38" height="{bot - top}" rx="4" fill="{c}"/>'
a(card(50, 'long top wick', ['it went up there', 'and came back.'], mini(226, 1058, 1112, 1134, 1142, '#2ea877')))
a(card(424, 'tiny body', ['a lot of arguing,', 'or nobody there.'], mini(600, 1058, 1096, 1105, 1142, '#8a7a9a')))
a(card(798, 'japan and china', ['often the other way', 'round. red is up.'], mini(942, 1060, 1072, 1124, 1140, '#d93f20') + f'<path d="M1006 1128V1074M990 1092l16 -20l16 20" fill="none" stroke="#d93f20" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>'))
# the line
a(N(('purple', 'crystalball', 'square-black'), 150, 1458, 4, .4))
a(T(268, 1358, 36, 'a candle tells you what happened.', CREAM, 700))
a(T(268, 1402, 36, 'it doesn’t know what happens next.', SUN, 700))
a(T(268, 1442, 30, '(nor do we.)', DIM, 500))
a(T(268, 1482, 17, 'serial no. ' + CA, DIM, 500, 'start', MONO))
a(T(1160, 1478, 30, '@officenoun', CREAM, 700, 'end'))
render(''.join(o), OUT)
