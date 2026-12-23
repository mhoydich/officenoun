"""draws the network: python3 netmap.py /path/to/public/network   (map svg for the page, riders sheet, poster and link card)"""
import sys, random
from floors import *
from folk import spr
from net import *
from PIL import Image
PAPER, RED = '#fbf8f0', '#c92c12'; P = lambda a: uri(Image.fromarray(a[:, :, [2, 1, 0, 3]])); PIX = 'style="image-rendering:pixelated"'
LX, RX, HUBY, STEP = 560, 1040, 1070, 92
def stops(k):
    """where line k's seven stops sit: lines 0 and 1 run up from the loom, 2 and 3 run down"""
    x = LX if k % 2 == 0 else RX; ys = [HUBY - 146 - STEP * (6 - i) for i in range(7)] if k < 2 else [HUBY + 166 + STEP * i for i in range(7)]; return x, ys
def inner(web=False):
    o = []; esc = lambda s: s.replace('&', '&amp;')
    for k, (name, dom, col, S) in enumerate(LINES):
        x, ys = stops(k); end = ys[0] - 40 if k < 2 else ys[-1] + 40; near = ys[-1] + 26 if k < 2 else ys[0] - 26; hx = 800 - 110 if x == LX else 800 + 110; bend = abs(HUBY - near); d = f'M{x} {end}V{near}L{hx if abs(hx - x) < bend else hx} {HUBY + (-34 if k < 2 else 34)}'
        o.append(f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="42" stroke-linejoin="round"/><path d="{d}" fill="none" stroke="{col}" stroke-width="30" stroke-linejoin="round"/>')
    for k, (name, dom, col, S) in enumerate(LINES):
        x, ys = stops(k); left = x == LX; tx = x - 44 if left else x + 44; an = 'end' if left else 'start'; ty = ys[0] - 84 if k < 2 else ys[-1] + 92; w = len(name) * 17.6 + 34; bx = x - w + 21 if left else x - 21
        o.append(f'<rect x="{bx:.0f}" y="{ty - 34:.0f}" width="{w:.0f}" height="50" fill="{INK}"/>' + T(bx + w / 2, ty + 2, name, 34, 700, col, 'middle', sp=-.3))
        for i, (n, p, l) in enumerate(S):
            g = f'<circle cx="{x}" cy="{ys[i]}" r="19" fill="{PAPER}" stroke="{INK}" stroke-width="8" class="dot"/>' + T(tx, ys[i] + 7, esc(n), 45, 700, INK, an, sp=-1.4) + T(tx, ys[i] + 41, esc(l), 27, 500, INK, an, sp=-.2)
            o.append(f'<a href="https://{dom}{p}" data-stop="{dom}{p}">{g}</a>' if web else g)
    hub = f'<rect x="622" y="{HUBY - 74}" width="356" height="148" rx="74" fill="{INK}"/><rect x="636" y="{HUBY - 60}" width="328" height="120" rx="60" fill="none" stroke="{SUN}" stroke-width="5"/>' + T(800, HUBY + 9, HUB[0], 66, 700, CREAM, 'middle', sp=-2.5) + T(800, HUBY + 40, HUB[2], 21, 500, CREAM, 'middle')
    o.append(f'<a href="{HUB[1]}" data-stop="hub">{hub}</a>' if web else hub)
    glass = ['#8fb4ff', '#ffd994', '#ffb3bf', '#79d3bd', '#ffb3bf', '#8fb4ff']
    for i in range(18):
        r, c = divmod(i, 3); X = 632 + c * 113; base = (474 + r * 160) if r < 3 else (1374 + (r - 3) * 160)
        if c == 0: o.append(f'<rect x="616" y="{base - 126}" width="368" height="136" rx="22" fill="{INK}"/><rect x="624" y="{base - 118}" width="352" height="120" rx="15" fill="{glass[r]}"/>')
        if i < len(RIDERS): o.append(f'<image {"data-rider=" + chr(34) + str(i) + chr(34) + " " if web else ""}href="{P(spr(RIDERS[i]))}" x="{X}" y="{base - 109}" width="111" height="111" {PIX}/>')
        else: o.append(f'<g id="seat"><path d="M{X + 21} {base - 92}h70v48h-70zM{X + 21} {base + 1}v-45h70v45" fill="none" stroke="{INK}" stroke-width="4" stroke-dasharray="8 7"/>' + T(X + 56, base - 59, 'you?', 26, 700, INK, 'middle') + '</g>')
    return ''.join(o)
def poster(W=1600, H=2000):
    r = random.Random(9); o = [f'<rect width="{W}" height="{H}" fill="{PAPER}"/>'] + [f'<circle cx="{r.uniform(20, W - 20):.0f}" cy="{r.uniform(20, H - 20):.0f}" r="{r.choice((1.4, 1.8, 2.4))}" fill="{INK}" opacity=".3"/>' for _ in range(50)]
    o.append(T(62, 172, 'the network.', 176, 700, INK, sp=-9) + T(W - 62, 118, '4 lines, 28 stops,', 46, 500, INK, 'end') + T(W - 62, 172, '17 riders, 1 empty seat.', 46, 500, INK, 'end')); o.append('<g transform="translate(0 22)">' + inner() + '</g>')
    o.append(f'<rect y="1922" width="{W}" height="78" fill="{INK}"/>' + T(62, 1976, 'officenoun.xyz/network', 50, 700, SUN, sp=-1.2) + T(W - 62, 1973, 'the riders are people we talked with this month. cc0.', 32, 500, CREAM, 'end')); return svg(''.join(o), W, H)
if __name__ == '__main__':
    out = sys.argv[1]; __import__('os').makedirs(out, exist_ok=True); shoot([(poster(), 1600, 2000, '/tmp/net.png')])
    sheet = Image.new('RGBA', (32 * len(RIDERS), 32), (0, 0, 0, 0))
    for i, n in enumerate(RIDERS): sheet.paste(Image.fromarray(spr(n)[:, :, [2, 1, 0, 3]]), (i * 32, 0))
    sheet.save(f'{out}/riders.png'); Image.open('/tmp/net.png').convert('RGB').quantize(128, dither=0).save(f'{out}/poster.png')
