"""a fruit crate label for everybody at the door. old lithographed citrus labels, and the fruit's you.   python3 crates.py [order numbers]
people.json is made on the spot from the door and isn't kept in here."""
import sys, math, json, html, os, random
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/penny']
from special import *
from PIL import Image, ImageFont
import numpy as np, cv2
S = 1500; INKB = '#1c2340'; CRM = '#fbeecb'; FD = os.path.expanduser('~/.fonts/')
FONT = {'Lobster': 'Lobster.ttf', 'Yesteryear': 'Yesteryear.ttf', 'Alfa Slab One': 'AlfaSlab.ttf', 'Ultra': 'Ultra.ttf', 'Limelight': 'Limelight.ttf', 'Rye': 'Rye.ttf', 'Chango': 'Chango.ttf',
        'Oleo Script Swash Caps': 'OleoSwash.ttf', 'Bowlby One': 'Bowlby.ttf', 'Shrikhand': 'Shrikhand.ttf', 'Rammetto One': 'Rammetto.ttf', 'Knewave': 'Knewave.ttf', 'Oswald': 'Oswald.ttf'}
CJK = '/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc'
han = lambda t: any(ord(c) > 0x2e80 for c in t)
def wid(t, fam, z=200): return ImageFont.truetype(CJK if fam == 'Noto Serif CJK SC' or han(t) else FD + FONT[fam], z).getlength(t) / z
# colour families: sky top, sky low, sun, far hills, near hills, field, letters light, letters dark, extrude, ribbon
SCH = {
 'grove':  dict(sky=('#155a86', '#8fd0cf', '#fbe3a2'), sun='#fff3c4', far='#6d7fb5', near='#3f7f86', fld='#2f7d43', lt='#ffe25a', dk='#f0611f', ex='#7a1613', rib='#c5261b'),
 'coast':  dict(sky=('#c5342b', '#f58a3c', '#fcd98a'), sun='#fff0b8', far='#7b3f6b', near='#1f6f8e', fld='#14506f', lt='#fff6d6', dk='#ffd23f', ex='#1b2f5c', rib='#17375e'),
 'night':  dict(sky=('#0c1642', '#21407c', '#4f77ad'), sun='#fff6d8', far='#1c2c5e', near='#163f4b', fld='#0f3b36', lt='#fff2b0', dk='#f6b42c', ex='#5c1230', rib='#b3202a'),
 'desert': dict(sky=('#e2703a', '#f6b45f', '#fde9b4'), sun='#fff7d0', far='#a8485a', near='#c4633c', fld='#d79a4e', lt='#ffffff', dk='#7ed0c0', ex='#14474f', rib='#0f5560'),
 'morning':dict(sky=('#e78fa3', '#f9c9a8', '#fff2cd'), sun='#fff9e2', far='#8a7cc0', near='#4f9a83', fld='#6aa84f', lt='#fff4d0', dk='#e0392f', ex='#3a1c5a', rib='#4b2a86'),
 'harbour':dict(sky=('#1d8a8a', '#7fd0b8', '#f7efbf'), sun='#fffbe0', far='#4a78a8', near='#2b5f7d', fld='#1c4a66', lt='#ffd84a', dk='#ef4e3a', ex='#122a4a', rib='#d8432e'),
}
def rays(cx, cy, n, c, op):
    o = []
    for i in range(n):
        a = math.pi * 2 * i / n; b = a + math.pi / n
        o.append(f'<path d="M{cx} {cy}L{cx+2400*math.cos(a):.0f} {cy+2400*math.sin(a):.0f}L{cx+2400*math.cos(b):.0f} {cy+2400*math.sin(b):.0f}Z" fill="{c}" opacity="{op}"/>')
    return ''.join(o)
def hills(q, y, amp, c, n=7, k=0, snow=None):
    r = random.Random(q); pts = [(-60 + i * (S + 120) / n, y - amp * (.35 + .65 * r.random()) * (1 if i % 2 else .45)) for i in range(n + 1)]
    d = f'M-60 {y+400}L' + 'L'.join(f'{a:.0f} {b:.0f}' for a, b in pts) + f'L{S+60} {y+400}Z'; o = [f'<path d="{d}" fill="{c}" stroke="{c}" stroke-width="26" stroke-linejoin="round"/>']
    if snow:
        for i in range(1, n, 2):
            a, b = pts[i]; o.append(f'<path d="M{a:.0f} {b-8:.0f}l-44 58 22-10 16 22 18-20 22 14 14-18Z" fill="{snow}" opacity=".9"/>')
    return ''.join(o)
def fruit(x, y, r, kind, leaf=True, rot=0):
    c = {'orange': ('#ffd06a', '#f58a1f', '#c04a0c'), 'lemon': ('#fff3a0', '#ffd42a', '#cf8f0a'), 'apple': ('#ff9a86', '#dd2b28', '#7e1015'), 'pear': ('#f6f3a4', '#c3cf3b', '#6f8a1c'),
         'plum': ('#c9a4ee', '#6f3aa6', '#33155c'), 'peach': ('#ffe0b0', '#f9946b', '#c74a4c'), 'lime': ('#e2f7a4', '#7cc243', '#33721f'), 'grapefruit': ('#ffe3a8', '#f7a05a', '#d2584a')}[kind]
    g = f'{kind}{int(x)}{int(y)}'; o = [f'<radialGradient id="{g}" cx=".36" cy=".3" r=".78"><stop offset="0" stop-color="{c[0]}"/><stop offset=".45" stop-color="{c[1]}"/><stop offset="1" stop-color="{c[2]}"/></radialGradient>']
    if kind == 'lemon': body = f'<path d="M{x-r*1.18} {y}C{x-r*.9} {y-r*.36} {x-r*.62} {y-r*.86} {x} {y-r*.86}C{x+r*.62} {y-r*.86} {x+r*.9} {y-r*.36} {x+r*1.18} {y}C{x+r*.9} {y+r*.36} {x+r*.62} {y+r*.86} {x} {y+r*.86}C{x-r*.62} {y+r*.86} {x-r*.9} {y+r*.36} {x-r*1.18} {y}Z" fill="url(#{g})" stroke="{c[2]}" stroke-width="5"/>'
    elif kind == 'pear': body = f'<path d="M{x} {y-r*1.28}C{x+r*.5} {y-r*1.28} {x+r*.42} {y-r*.5} {x+r*.74} {y-r*.1}C{x+r*1.16} {y+r*.46} {x+r*.8} {y+r} {x} {y+r}C{x-r*.8} {y+r} {x-r*1.16} {y+r*.46} {x-r*.74} {y-r*.1}C{x-r*.42} {y-r*.5} {x-r*.5} {y-r*1.28} {x} {y-r*1.28}Z" fill="url(#{g})" stroke="{c[2]}" stroke-width="5"/>'
    else: body = f'<circle cx="{x}" cy="{y}" r="{r}" fill="url(#{g})" stroke="{c[2]}" stroke-width="5"/>'
    o.append(body); top = y - r * (1.28 if kind == 'pear' else .86 if kind == 'lemon' else 1)
    if leaf:
        o.append(f'<path d="M{x} {top+6}q6 -{r*.3:.0f} {r*.16:.0f} -{r*.42:.0f}" stroke="#5a3a1c" stroke-width="{max(6,r*.09):.0f}" fill="none" stroke-linecap="round"/>')
        for s, w in ((1, .95), (-1, .72)): o.append(f'<path d="M{x+4*s} {top+2}c{r*.24*s*w:.0f} -{r*.52*w:.0f} {r*.76*s*w:.0f} -{r*.56*w:.0f} {r*1.02*s*w:.0f} -{r*.26*w:.0f}c-{r*.2*s*w:.0f} {r*.36*w:.0f} -{r*.62*s*w:.0f} {r*.46*w:.0f} -{r*1.02*s*w:.0f} {r*.26*w:.0f}Z" fill="{"#3e8f3a" if s > 0 else "#2b6f33"}" stroke="#174a22" stroke-width="4"/>')
    return f'<g transform="rotate({rot} {x} {y})">' + ''.join(o) + f'<ellipse cx="{x-r*.36}" cy="{y-r*.42}" rx="{r*.2}" ry="{r*.12}" fill="#fff" opacity=".6" transform="rotate(-32 {x-r*.36} {y-r*.42})"/></g>'
def orchard(y0, y1, tree, dot, road='#d9b071', r=3):
    o = [f'<path d="M{S*.5-26} {y0}L{S*.5+26} {y0}L{S*.5+330} {y1}L{S*.5-330} {y1}Z" fill="{road}"/>']; q = random.Random(r)
    for row in range(7):
        t = (row / 6) ** 1.7; y = y0 + 16 + (y1 - y0 - 40) * t; z = 15 + 62 * t; gap = 60 + 330 * t
        for side in (-1, 1):
            for k in range(9):
                x = S * .5 + side * (gap + k * z * 2.25)
                if not -80 < x < S + 80: continue
                o.append(f'<ellipse cx="{x:.0f}" cy="{y+z*.86:.0f}" rx="{z*.98:.0f}" ry="{z*.2:.0f}" fill="#0c2b1a" opacity=".35"/><rect x="{x-z*.09:.0f}" y="{y+z*.4:.0f}" width="{z*.18:.0f}" height="{z*.5:.0f}" fill="#4a2c18"/><circle cx="{x:.0f}" cy="{y:.0f}" r="{z:.0f}" fill="{tree[1]}"/><circle cx="{x-z*.2:.0f}" cy="{y-z*.24:.0f}" r="{z*.7:.0f}" fill="{tree[0]}"/>')
                if z > 20: o += [f'<circle cx="{x+z*.72*math.cos(a):.0f}" cy="{y+z*.66*math.sin(a):.0f}" r="{max(3,z*.13):.0f}" fill="{dot}"/>' for a in (q.random() * 6.28 for _ in range(6))]
    return ''.join(o)
def palm(x, y, h, lean, c):
    tx, ty = x + lean, y - h; o = [f'<path d="M{x-16} {y}Q{x+lean*.2-10} {y-h*.55} {tx-7} {ty}L{tx+7} {ty}Q{x+lean*.2+18} {y-h*.55} {x+18} {y}Z" fill="{c}"/>']
    for a in (-168, -140, -112, -62, -34, -8, 14, 166):
        r = math.radians(a); L = h * .42; ex, ey = tx + L * math.cos(r), ty + L * math.sin(r) + L * .32; mx, my = tx + L * .55 * math.cos(r), ty + L * .75 * math.sin(r) - 10
        o.append(f'<path d="M{tx:.0f} {ty:.0f}Q{mx:.0f} {my-14:.0f} {ex:.0f} {ey:.0f}Q{mx:.0f} {my+30:.0f} {tx:.0f} {ty:.0f}Z" fill="{c}"/>')
    return ''.join(o)
def scene(kind, dot, seed):
    c = SCH[kind]; hy = 820; o = [f'<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{c["sky"][0]}"/><stop offset=".55" stop-color="{c["sky"][1]}"/><stop offset="1" stop-color="{c["sky"][2]}"/></linearGradient><rect width="{S}" height="{hy+60}" fill="url(#sky)"/>']
    if kind == 'grove': o += [rays(750, hy, 26, '#fff3c4', .17), hills(seed, hy + 20, 250, c['far'], 7, snow='#eef3ff'), hills(seed + 5, hy + 46, 120, c['near'], 9), R(0, hy + 30, S, 700, c['fld']), orchard(hy + 40, 1290, ('#57a84b', '#2f7a37'), dot, r=seed)]
    if kind == 'morning': o += [O(750, hy - 40, 190, c['sun']), rays(750, hy - 40, 20, '#fff9e2', .22), hills(seed, hy + 20, 210, c['far'], 6), hills(seed + 2, hy + 50, 140, c['near'], 8), R(0, hy + 36, S, 700, c['fld']), orchard(hy + 46, 1290, ('#8fce68', '#4d9444'), dot, '#f0d59a', r=seed)]
    if kind == 'night':
        q = random.Random(seed); o += [O(1130, 470, 170, '#fff6d8'), O(1130, 470, 230, '#fff6d8').replace('/>', ' opacity=".12"/>'), O(1080, 420, 30, '#ecdcae'), O(1180, 520, 42, '#ecdcae'), O(1150, 400, 18, '#ecdcae')]
        o += [O(q.randint(30, S - 30), q.randint(30, 760), q.choice((2, 3, 3, 5)), '#fff6d8') for _ in range(90)] + [hills(seed, hy + 20, 230, c['far'], 7, snow='#9fb6e0'), hills(seed + 3, hy + 46, 120, c['near'], 9), R(0, hy + 30, S, 700, c['fld']), orchard(hy + 40, 1290, ('#2f7a5c', '#17503f'), dot, '#6f7f96', r=seed)]
    if kind == 'desert':
        o += [O(750, hy - 30, 210, c['sun']), rays(750, hy - 30, 22, '#fff7d0', .2)]; o += [f'<path d="M{x} {hy+40}v-{h}h{w}v{h}Z" fill="{c["far"]}"/><path d="M{x+w*.62:.0f} {hy+40}v-{h}h{w*.38:.0f}v{h}Z" fill="#7d2f49"/>' for x, h, w in ((60, 230, 260), (380, 130, 130), (1090, 260, 210), (1330, 170, 190))]
        o += [hills(seed, hy + 60, 60, c['near'], 6), R(0, hy + 60, S, 700, c['fld'])] + [f'<path d="M0 {y}q375 -{a} 750 0t750 0v900h-1500Z" fill="{f}"/>' for y, a, f in ((980, 60, '#c98540'), (1120, 46, '#b87235'))]
        for x, y, z in ((1300, 1130, 1.0), (1410, 1040, .62)): o.append(f'<g transform="translate({x} {y}) scale({z})" fill="#2f7a55" stroke="#174a38" stroke-width="7"><rect x="-32" y="-300" width="64" height="320" rx="32"/><path d="M-32 -110h-50q-22 0 -22 -22v-70q0 -20 20 -20t20 20v44h32ZM32 -70h50q22 0 22 -22v-90q0 -20 -20 -20t-20 20v64h-32Z"/></g>')
    if kind in ('coast', 'harbour'):
        sunc = c['sun']; o += [O(750, hy, 240 if kind == 'coast' else 170, sunc), rays(750, hy, 24, sunc, .18), R(0, hy, S, 700, c['near'])]
        o += [f'<path d="M{750-w} {y}q{w/2:.0f} -14 {w} 0t{w} 0v14q-{w/2:.0f} -14 -{w} 0t-{w} 0Z" fill="{sunc}" opacity=".55"/>' for y, w in ((846, 210), (886, 170), (930, 250), (980, 150), (1036, 290))]
        o += [f'<path d="M0 {y}' + ''.join(f'q{34} -{a} {68} 0t{68} 0' for _ in range(12)) + f'V{S}H0Z" fill="{f}"/>' for y, a, f in ((1080, 26, '#2f8fa8' if kind == 'coast' else '#2c7a94'), (1170, 34, c['fld']))]
        if kind == 'coast': o += [palm(1380, 1290, 560, -70, '#2a1838'), palm(1470, 1300, 430, -40, '#2a1838')]
        else:
            x = 1270; o += [f'<path d="M1060 {hy+90}q120 -90 440 -96v160Z" fill="#27496b"/>', f'<path d="M{x-46} {hy+20}L{x-28} {hy-300}H{x+28}L{x+46} {hy+20}Z" fill="#fff4d6"/>'] + [f'<path d="M{x-46+i*6.5:.0f} {hy+20-i*116}l{4} -58h{84-i*13}l4 58Z" fill="#d8432e"/>' for i in range(3)] + [R(x - 40, hy - 318, 80, 18, INKB), R(x - 24, hy - 372, 48, 54, '#ffe48a'), f'<path d="M{x-36} {hy-372}L{x} {hy-416}L{x+36} {hy-372}Z" fill="#d8432e"/>', f'<path d="M{x-24} {hy-352}L-40 {hy-560}V{hy-300}L{x-24} {hy-336}Z" fill="#fff3b0" opacity=".28"/>']
    return ''.join(o)
def lettering(lines, fam, c, top=330, arch=120, maxz=330):
    """the brand, on a hill, standing off the paper"""
    o = []; y = top
    for i, t in enumerate(lines):
        room = 1290 if i == 0 or len(lines) == 1 else 1240; z = min(maxz if i == 0 else maxz * .84, room / max(.2, wid(t, fam))); a = arch if i == 0 else arch * .38
        if i: y += z * .84
        pid = f'p{i}'; o.append(f'<path id="{pid}" d="M70 {y+a:.0f}Q750 {y-a:.0f} 1430 {y+a:.0f}" fill="none"/>'); e = html.escape(t, quote=False)
        tx = lambda f, st, sw, dx=0, dy=0: f'<text transform="translate({dx} {dy})" font-family="{fam}" font-weight="{900 if 'CJK' in fam else 400}" font-size="{z:.0f}" fill="{f}" stroke="{st}" stroke-width="{sw}" stroke-linejoin="round" text-anchor="middle"><textPath href="#{pid}" startOffset="50%">{e}</textPath></text>'
        n = max(8, int(z * .085)); o += [tx(c['ex'], c['ex'], 30, k, k * 1.15) for k in range(n, 0, -2)]
        o += [tx(CRM, CRM, 30), tx(INKB, INKB, 15), f'<linearGradient id="g{i}" gradientUnits="userSpaceOnUse" x1="0" y1="{y-z*.86:.0f}" x2="0" y2="{y+a*.6:.0f}"><stop offset="0" stop-color="{c["lt"]}"/><stop offset=".42" stop-color="{c["lt"]}"/><stop offset="1" stop-color="{c["dk"]}"/></linearGradient>', tx(f'url(#g{i})', 'none', 0)]
    return ''.join(o), y
def ribbon(t, y, c, w=None):
    fam = 'Oswald'; z = 62; ww = wid(t.upper(), fam) * z * 1.075
    if ww > 1130: z = z * 1130 / ww; ww = 1130
    w = ww + 120; x0, x1 = 750 - w / 2, 750 + w / 2; h = 104; d = lambda q: q
    o = [f'<path d="M{x0-78} {y+34}h130v{h}h-130l36 -{h/2}Z" fill="{c["ex"]}"/>', f'<path d="M{x1+78} {y+34}h-130v{h}h130l-36 -{h/2}Z" fill="{c["ex"]}"/>', f'<rect x="{x0+7}" y="{y+10}" width="{w}" height="{h}" fill="{INKB}" opacity=".45"/>', f'<rect x="{x0}" y="{y}" width="{w}" height="{h}" fill="{c["rib"]}" stroke="{CRM}" stroke-width="7"/>']
    o.append(f'<text x="750" y="{y+h/2+z*.36:.0f}" text-anchor="middle" font-family="Oswald" font-weight="600" font-size="{z:.0f}" letter-spacing="{z*.045:.1f}" fill="{CRM}">{html.escape(t.upper(), quote=False)}</text>'); return ''.join(o)
def crate(x, y, w, h, kind, stencil):
    q = random.Random(int(x)); o = []; r = 74
    for row, n, dy in ((0, 4, -20), (1, 3, -112)):
        for i in range(n): o.append(fruit(x + w * (i + .5 + .5 * row) / 4, y + dy + q.randint(-8, 8), r, kind, leaf=(row == 1 or i in (0, 3)), rot=q.randint(-14, 14)))
    o += [f'<rect x="{x-20+9}" y="{y+12}" width="{w+40}" height="{h}" fill="#1a0f0a" opacity=".4"/>']
    for i in range(3): yy = y + i * h / 3; o.append(f'<rect x="{x-20}" y="{yy:.0f}" width="{w+40}" height="{h/3-9:.0f}" fill="{"#e2b06c" if i % 2 == 0 else "#d59f58"}" stroke="#7a4a1e" stroke-width="5"/>')
    o += [f'<rect x="{a}" y="{y-8}" width="40" height="{h+6}" fill="#c08a45" stroke="#7a4a1e" stroke-width="5"/>' for a in (x - 26, x + w - 14)]
    z = min(74, (w - 70) / max(.2, wid(stencil, 'Oswald'))); o.append(f'<text x="{x+w/2}" y="{y+h/2+z*.33:.0f}" text-anchor="middle" font-family="Oswald" font-weight="600" font-size="{z:.0f}" fill="#5a2f12" opacity=".88">{html.escape(stencil)}</text>'); return ''.join(o)
def goods(n): return ['1 office noun', '1 team moon'] + (['100 cows'] if n >= 240 else []) + (['2 cents, twice'] if n >= 248 else ['2 cents'])
def label(n, r):
    c = SCH[r['sc']]; kind = r['fruit']; dot = {'orange': '#ff9a2a', 'lemon': '#ffe03a', 'apple': '#ef3b32', 'pear': '#e3e45a', 'plum': '#a86ae0', 'peach': '#ffa27a', 'lime': '#c9f26a', 'grapefruit': '#ffb066'}[kind]
    o = [scene(r['sc'], dot, n)]; L = r['brand'] if isinstance(r['brand'], list) else [r['brand']]
    let, y = lettering(L, r['font'], c, top=r.get('top', 366 if len(L) == 1 else 268), arch=r.get('arch', 92), maxz=r.get('z', 392 if len(L) == 1 else 236))
    B = 1288; z = 20; nx = 1035 - 16 * z if r['sc'] not in ('coast', 'desert') else 965 - 16 * z
    o += [f'<rect y="{B}" width="{S}" height="{S-B}" fill="{INKB}"/>', f'<rect y="{B}" width="{S}" height="10" fill="{c["lt"]}"/>']
    o += [crate(130, 1130, 500, 158, kind, r.get('stencil', 'el segundo'))]
    o += [f'<image href="{N(r["head"], "body-" + r.get("body", "computerblue"), "none", "square-" + r.get("spec", "black"))}" x="{nx+12}" y="{B-32*z}" width="{32*z}" height="{32*z}" style="image-rendering:pixelated;filter:brightness(0)" opacity=".28"/>', im(r['head'], r.get('body', 'computerblue'), r.get('spec', 'black'), nx, B - 32 * z, z)]
    o += [let, ribbon(r['line'], y + (62 if len(L) > 1 else 122 if set(L[0]) & set('gjpqyf_') else 92), c)]
    g = r.get('goods') or '   ·   '.join(goods(n)); o += [f'<text x="70" y="{B+92}" font-family="Alfa Slab One" font-size="66" fill="{c["lt"]}">{r.get("lot") or f"lot {n}"}</text>']
    zz = min(47, (1300 - 66 * wid(r.get('lot') or f'lot {n}', 'Alfa Slab One')) / (wid(g, 'Oswald') + .02 * len(g))); o += [f'<text x="{1430}" y="{B+86}" text-anchor="end" font-family="Oswald" font-weight="600" font-size="{zz:.0f}" letter-spacing="{zz*.02:.1f}" fill="{CRM}">{g}</text>']
    o += [f'<text x="72" y="{B+158}" font-family="Jost" font-weight="500" font-size="36" fill="{CRM}" letter-spacing="-.6">packed by the office, el segundo, california</text>', f'<text x="1430" y="{B+158}" text-anchor="end" font-family="Jost" font-weight="700" font-size="40" fill="{c["lt"]}" letter-spacing="-.8">@officenoun</text>']
    return svg(''.join(o), S, S)
PAPER_ = None
def press(src, dst, seed):
    """off the stone: ink a hair out of line, paper tooth, a white edge that's been in a drawer"""
    global PAPER_
    a = cv2.imread(src, cv2.IMREAD_COLOR); h, w = a.shape[:2]
    if PAPER_ is None:
        q = np.random.default_rng(7); f = lambda s, k: cv2.GaussianBlur(cv2.resize(q.normal(0, 1, (h // s, w // s)).astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC), (0, 0), k)
        PAPER_ = np.clip(128 + f(1, .7) * 17 + f(6, 3) * 13 + f(60, 30) * 14, 0, 255).astype(np.uint8)
    b, g, r = cv2.split(a); M = lambda ch, dx, dy: cv2.warpAffine(ch, np.float32([[1, 0, dx], [0, 1, dy]]), (w, h), borderMode=cv2.BORDER_REPLICATE)
    a = cv2.merge([b, M(g, .9, -.6), M(r, -1.1, .8)]); p = cv2.merge([PAPER_] * 3)
    lut = np.clip(np.linspace(16, 246, 256), 0, 255).astype(np.uint8); a = cv2.LUT(a, lut); a = cv2.addWeighted(a, 1, p, .34, -.34 * 128)
    warm = np.stack([np.clip(np.arange(256) * .93, 0, 255), np.arange(256) * .985, np.arange(256)], 1).astype(np.uint8).reshape(1, 256, 3); a = cv2.LUT(a, warm)
    m = 44; W2, H2 = 1080, 1080; inner = cv2.resize(a, (W2 - 2 * m, H2 - 2 * m), interpolation=cv2.INTER_AREA)
    pp = cv2.resize(PAPER_, (W2, H2), interpolation=cv2.INTER_AREA); out = cv2.addWeighted(np.full((H2, W2, 3), (206, 232, 244), np.uint8), 1, cv2.merge([pp] * 3), .3, -.3 * 128); out[m:-m, m:-m] = inner
    cv2.rectangle(out, (m - 7, m - 7), (W2 - m + 6, H2 - m + 6), (64, 35, 28), 2); cv2.imwrite(dst, out, [cv2.IMWRITE_PNG_COMPRESSION, 6])
if __name__ == '__main__':
    P = {int(k): v for k, v in json.load(open('/tmp/private/crates.json')).items()}; want = [int(a) for a in sys.argv[1:] if a.isdigit()] or sorted(P); C = sys.argv[sys.argv.index('--to') + 1] if '--to' in sys.argv else '/tmp/live/public/live/cards'; os.makedirs('/tmp/crt', exist_ok=True)
    shoot([(label(n, P[n]), S, S, f'/tmp/crt/{n}.png') for n in want])
    for n in want: press(f'/tmp/crt/{n}.png', f'{C}/crate-{n:03d}.png', n)
    print(len(want), 'labels')
