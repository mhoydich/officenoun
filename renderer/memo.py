"""the office memo: a number, three plain points, a link each, and the coin's address on the letterhead like a street address"""
import random, sys, textwrap
from floors import *
from folk import spr, IMGS
from PIL import Image
PAPER, RED = '#fbf8f0', '#c92c12'
P = lambda a: uri(Image.fromarray(a[:, :, [2, 1, 0, 3]])); PIX = 'style="image-rendering:pixelated"'
def figure(k):
    """each stands on y=200 in a box 200 wide"""
    if k == 'tv':
        lit = ''.join(f'<rect x="{62 + c * 13}" y="{76 + r * 13}" width="8" height="7" fill="{SUN if (r * 7 + c * 5) % 3 else BLUE}"/>' for r in range(6) for c in range(6))
        return f'<path d="M70 6L100 40L130 6" fill="none" stroke="{INK}" stroke-width="7"/><rect x="6" y="38" width="188" height="140" rx="12" fill="{INK}"/><rect x="20" y="52" width="140" height="112" fill="{CORAL}"/><rect x="54" y="68" width="88" height="96" fill="{INK}"/>{lit}<circle cx="177" cy="78" r="8" fill="{SUN}"/><circle cx="177" cy="104" r="8" fill="{MINT}"/><path d="M40 178L30 200M160 178L170 200" stroke="{INK}" stroke-width="9"/>'
    if k == 'town':
        h = lambda x, w, t, c, d: f'<rect x="{x}" y="{t}" width="{w}" height="{200 - t}" fill="{c}"/><path d="M{x - 6} {t}L{x + w / 2} {t - 34}L{x + w + 6} {t}Z" fill="{INK}"/><rect x="{x + w / 2 - 8}" y="172" width="16" height="28" fill="{INK}"/><rect x="{x + 8}" y="{t + 14}" width="14" height="14" fill="{d}"/><rect x="{x + w - 22}" y="{t + 14}" width="14" height="14" fill="{d}"/>'
        return f'<circle cx="154" cy="46" r="32" fill="{SUN}"/>' + h(6, 58, 112, CORAL, CREAM) + h(72, 56, 86, CREAM, BLUE) + h(136, 58, 122, BLUE, SUN)
    return prop(k)
def memo(no, to, frm, re_, items, W=1600, H=2000):
    o = [f'<rect width="{W}" height="{H}" fill="{PAPER}"/>']; r = random.Random(no); m = 84
    o += [f'<circle cx="{r.uniform(20, W - 20):.0f}" cy="{r.uniform(20, H - 20):.0f}" r="{r.choice((1.4, 1.8, 2.4, 3.2))}" fill="{INK}" opacity=".32"/>' for _ in range(46)]
    o.append(f'<image href="{ROOF}" x="{m - 14}" y="54" width="168" height="168" {PIX}/>' + T(m + 176, 176, 'office noun', 104, 700, INK, sp=-4) + T(W - m, 176, f'memo {no:03d}', 104, 700, RED, 'end', sp=-4) + f'<rect x="{m}" y="222" width="{W - 2 * m}" height="12" fill="{INK}"/>')
    for i, (a, b) in enumerate((('to', to), ('from', frm), ('re', re_))): o.append(T(m, 312 + i * 66, a, 42, 600, INK, fam='Plex') + T(m + 176, 314 + i * 66, b, 50, 700 if a == 're' else 500, INK, sp=-.5))
    o.append(f'<rect x="{m}" y="490" width="{W - 2 * m}" height="4" fill="{INK}"/>'); y = 530; rh = 396
    for i, (verb, line, url, fig, bg, who) in enumerate(items):
        Y = y + i * rh; tx = W - m - 520
        o.append(f'<circle cx="{m + 48}" cy="{Y + 66}" r="48" fill="{INK}"/>' + T(m + 48, Y + 87, str(i + 1), 62, 700, PAPER, 'middle') + T(m + 124, Y + 98, verb, 112, 700, INK, sp=-4))
        for j, l in enumerate(line.split('\n')): o.append(T(m + 4, Y + 192 + j * 54, l, 46, 500, INK, sp=-.4))
        o.append(T(m + 4, Y + 322, url, 60, 700, RED, sp=-1.5))
        o.append(f'<rect x="{tx}" y="{Y + 6}" width="520" height="344" fill="{bg}"/><rect x="{tx}" y="{Y + 338}" width="520" height="12" fill="{INK}"/><image href="{who}" x="{tx + 14}" y="{Y + 82}" width="256" height="256" {PIX}/><g transform="translate({tx + 276} {Y + 110}) scale(1.14)">{figure(fig)}</g>')
    F = y + 3 * rh + 14
    o.append(f'<rect x="{m}" y="{F}" width="{W - 2 * m}" height="12" fill="{INK}"/>' + T(m, F + 88, '$OFFICENOUN', 62, 700, INK, sp=-2) + T(W - m, F + 84, MINTA, 36, 600, INK, 'end', fam='Plex') + T(m + 2, F + 150, "our address on solana. it's a memecoin and it promises nothing. no airdrop, no claim page.", 35, 500, INK))
    return svg(''.join(o), W, H)
