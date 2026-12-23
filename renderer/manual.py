"""the office noun identity manual, ten pages.   python3 manual.py outdir [page ...]"""
from school3 import *
from vault_page import ico
OFFN = dict(head='calculator', body='body-computerblue', acc='none', gl='square-blue')
def mark(x, y, z): return f'<image href="{ROOF}" x="{x:.1f}" y="{y:.1f}" width="{z}" height="{z}" {PIX}/>'
def pixels():
    im = Image.open(io.BytesIO(base64.b64decode(ROOF.split(',')[1]))).convert('RGBA'); return im if im.size == (32, 32) else im.resize((32, 32), Image.NEAREST)
def page(no, bg, fg, head, cap, body, who=None, ac=SUN, most=190):
    s = frame('', bg, fg, head, cap, 'cc0. copy the whole thing', 'officenoun.xyz/manual', who, body, ac=ac, most=most)
    return s.replace(flap('night school', 64, 21), flap('identity', 64, 21)).replace(flap('no ', W - 64 - 3 * 58 + 6, 21), flap('p ' + str(no), W - 64 - (2 + len(str(no))) * 58 + 6, 21))
def cover(top): return mark(240, 1804 - 1120, 1120)
def grid_(top):
    im = pixels(); px = im.load(); c = 33; x0, y0 = 370, top + 84; o = [R(x0, y0, 32 * c, 32 * c, '#e9eefb')]
    for y in range(32):
        for x in range(32):
            if px[x, y][3]: o.append(R(x0 + x * c, y0 + y * c, c, c, '#%02x%02x%02x' % px[x, y][:3]))
    o.append(''.join(R(x0 + i * c - 1, y0, 2, 32 * c, INK if i % 8 == 0 else '#9fb0e6', 'opacity="%s"' % (.7 if i % 8 == 0 else .45)) + R(x0, y0 + i * c - 1, 32 * c, 2, INK if i % 8 == 0 else '#9fb0e6', 'opacity="%s"' % (.7 if i % 8 == 0 else .45)) for i in range(33)))
    dim = lambda x1, y1, x2, y2: D(f'M{x1} {y1}L{x2} {y2}', 'none', S_(5, RED))
    o.append(dim(x0, y0 - 38, x0 + 32 * c, y0 - 38) + dim(x0, y0 - 56, x0, y0 - 20) + dim(x0 + 32 * c, y0 - 56, x0 + 32 * c, y0 - 20) + R(x0 + 16 * c - 60, y0 - 66, 120, 56, PAPER) + T(x0 + 16 * c, y0 - 22, '32', 52, 600, RED, 'middle', fam='Plex'))
    o.append(dim(x0 + 32 * c + 38, y0, x0 + 32 * c + 38, y0 + 32 * c) + dim(x0 + 32 * c + 20, y0, x0 + 32 * c + 56, y0) + dim(x0 + 32 * c + 20, y0 + 32 * c, x0 + 32 * c + 56, y0 + 32 * c) + R(x0 + 32 * c + 2, y0 + 16 * c - 34, 76, 68, PAPER) + T(x0 + 32 * c + 40, y0 + 16 * c + 18, '32', 52, 600, RED, 'middle', fam='Plex'))
    for lab, yy, gx in (('a calculator', 6, 9), ('glasses, always', 13.5, 7), ('a body', 26, 9)): Y = y0 + yy * c; o.append(T(64, Y - 14, lab, 40, 700, RED, sp=-1) + D(f'M64 {Y}H{x0 + gx * c}', 'none', S_(5, RED)) + O(x0 + gx * c, Y, 10, RED))
    return ''.join(o)
def colors(top):
    o = []; y0 = top + 44; h = (1610 - y0) / 6
    for i, (c, n, f) in enumerate(((INK, 'after hours', CREAM), (SUN, 'lit window', INK), (CORAL, 'fire door', INK), (MINT, 'lobby wall', INK), (PINK, 'pink slip', INK), (CREAM, 'payroll paper', INK))):
        y = y0 + i * h; o.append(R(64, round(y, 1), 1472, round(h + 1, 1), c) + T(104, y + h * .66, n, 108, 700, f, sp=-4) + T(1496, y + h * .62, c, 54, 600, f, 'end', fam='Plex'))
    return ''.join(o)
def type_(top):
    o = [T(40, top + 640, 'Aa', 800, 700, CORAL, sp=-40)]; y = top + 800
    for i, l in enumerate(('abcdefghijklm', 'nopqrstuvwxyz', '0123456789 $%&?')): z = 1472 / wide(l, 1, 700, 0); o.append(T(64, y + i * 160 + 20, l, min(z, 164), 700, CREAM))
    return ''.join(o)
def paper_(top):
    y = top + 50; o = []
    o.append('<g transform="rotate(-3 420 1100)">' + R(84, y + 14, 720, 1000, INK, 'opacity=".18"') + R(70, y, 720, 1000, PAPER) + mark(110, y + 40, 150) + T(280, y + 112, 'another day', 58, 700, INK, sp=-2) + T(280, y + 168, 'at the office', 58, 700, INK, sp=-2) + R(110, y + 214, 640, 6, INK))
    o.append(''.join(R(110, y + 280 + i * 44, w, 12, '#c9d3ee') for i, w in enumerate((560, 620, 600, 640, 380, 0, 610, 640, 560, 300))) + f'<text x="110" y="{y + 840}" font-family="Marker" font-size="86" fill="{RED}">yours, the desk</text>' + '</g>')
    o.append(R(880, y + 60, 650, 380, INK, 'opacity=".18"') + R(866, y + 46, 650, 380, SUN) + D(f'M866 {y + 46}L1191 {y + 270}L1516 {y + 46}', 'none', S_(7, INK)) + O(1191, y + 262, 58, RED) + mark(1141, y + 212, 100))
    o.append(R(934, y + 534, 560, 330, INK, 'opacity=".18"') + R(920, y + 520, 560, 330, INK) + mark(950, y + 590, 260) + T(1230, y + 640, 'the desk', 60, 700, CREAM, sp=-2) + T(1230, y + 690, 'a bot', 40, 500, SUN) + T(1230, y + 810, 'officenoun.xyz', 32, 700, CREAM, sp=-.6))
    return ''.join(o)
def things(top):
    y = top + 30; o = []
    # balloon
    cx, cy, r = 430, y + 330, 300; o.append(D(f'M{cx - 60} {cy + 410}L{cx - 190} {cy + 210}M{cx + 60} {cy + 410}L{cx + 190} {cy + 210}', 'none', S_(7, INK)) + D(f'M{cx - r} {cy}A{r} {r} 0 0 1 {cx + r} {cy}C{cx + r} {cy + 150} {cx + 130} {cy + 240} {cx + 70} {cy + 330}H{cx - 70}C{cx - 130} {cy + 240} {cx - r} {cy + 150} {cx - r} {cy}Z', CORAL) + D(f'M{cx - 150} {cy - 258}C{cx - 210} {cy - 60} {cx - 170} {cy + 180} {cx - 60} {cy + 330}H{cx + 60}C{cx + 170} {cy + 180} {cx + 210} {cy - 60} {cx + 150} {cy - 258}A300 300 0 0 0 {cx - 150} {cy - 258}Z', SUN) + mark(cx - 150, cy - 190, 300) + R(cx - 66, cy + 404, 132, 96, '#a4561f'))
    # water tower
    tx_, ty = 1150, y + 40; o.append(''.join(D(f'M{tx_ + a} {ty + 410}L{tx_ + b} {ty + 850}', 'none', S_(20, INK)) for a, b in ((-190, -250), (-70, -90), (70, 90), (190, 250))) + D(f'M{tx_ - 226} {ty + 640}H{tx_ + 226}', 'none', S_(14, INK)) + D(f'M{tx_ - 270} {ty + 90}L{tx_} {ty - 40}L{tx_ + 270} {ty + 90}Z', INK) + R(tx_ - 250, ty + 90, 500, 330, PAPER) + R(tx_ - 270, ty + 410, 540, 26, INK) + mark(tx_ - 130, ty + 130, 260))
    # truck and mug
    vy = y + 1010; o.append(R(0, vy + 180, 1600, 10, INK) + R(500, vy - 150, 640, 290, PAPER) + D(f'M1140 {vy - 70}h130l90 110v100h-220z', SUN) + R(1190, vy - 40, 90, 70, '#8fb4ff') + O(640, vy + 140, 56, INK) + O(640, vy + 140, 24, PAPER) + O(1230, vy + 140, 56, INK) + O(1230, vy + 140, 24, PAPER) + mark(548, vy - 146, 206) + T(790, vy - 10, 'another day', 52, 700, INK, sp=-2) + T(790, vy + 44, 'at the office', 52, 700, INK, sp=-2))
    o.append(R(110, vy - 120, 250, 300, INK) + f'<path d="M110 {vy - 60}h-20a60 60 0 0 0 0 150h20" fill="none" stroke="{INK}" stroke-width="30"/>' + mark(135, vy - 80, 200))
    return ''.join(o)
def donts(top):
    o = []; w, h = 470, 470; y0 = top + 46
    for i, t in enumerate(("don't crop it", "don't stretch it", "don't tilt it", "don't cover it up", 'no glasses alone', "don't make it 3d")):
        x, y = 64 + (i % 3) * 501, y0 + i // 3 * 580; o.append(f'<rect x="{x + 4}" y="{y + 4}" width="{w - 8}" height="{h - 8}" fill="none" stroke="{PAPER}" stroke-width="8" stroke-dasharray="30 22"/>' + T(x, y + h + 56, t, 54, 700, PAPER, sp=-1.6) + D(f'M{x + 175} {y + 175}l120 120m0 -120l-120 120', 'none', f'stroke="{SUN}" stroke-width="22" stroke-linecap="square"'))
    return ''.join(o)
def signs(top):
    o = []; w = 292; g = (1472 - 4 * w) / 3; y0 = top + 40
    for i, (k, n, c) in enumerate((('gong', 'gong', SUN), ('steps', 'upstairs', CREAM), ('drum', 'drum', CORAL), ('cup', 'coffee', PAPER), ('fire', 'fire', PINK), ('tree', 'the plant', CREAM), ('clock', 'time clock', MINT), ('phone', 'front desk', SUN), ('coin', 'the coin', '#8fb4ff'), ('radio', 'the show', PINK), ('us', 'staff', SUN), ('money', 'printer', MINT))):
        x, y = 64 + (i % 4) * (w + g), y0 + i // 4 * (w + 72); o.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w}" height="{w}" rx="34" fill="{c}"/><g transform="translate({x + w * .14:.1f} {y + w * .12:.1f}) scale({w * .72 / 200:.3f})">{ico(k)}</g>' + T(round(x + 4, 1), round(y + w + 50, 1), n, 42, 700, CREAM, sp=-1.2))
    return ''.join(o)
def badges(top):
    o = []; y = top + 60
    for i, (h_, b_, g_, n, j, c) in enumerate((('calculator', 'body-computerblue', 'square-blue', 'x desk', 'says things', SUN), ('cordlessphone', 'body-red', 'square-black', 'mint wire', 'prints things', MINT), ('dictionary', 'body-green', 'square-red', 'paper desk', 'files things', CORAL))):
        x = 64 + i * 501; w = 470; o.append(D(f'M{x + w / 2 - 70} {top - 6}L{x + w / 2} {y + 74}L{x + w / 2 + 70} {top - 6}', 'none', S_(26, INK)) + f'<rect x="{x}" y="{y + 60}" width="{w}" height="860" rx="44" fill="{PAPER}"/><rect x="{x + w / 2 - 60}" y="{y + 88}" width="120" height="26" rx="13" fill="{INK}"/>' + R(x + 40, y + 150, w - 80, 420, c) + f'<image href="{N(h_, b_, "none", g_)}" x="{x + 40}" y="{y + 180}" width="390" height="390" {PIX}/>' + T(x + 40, y + 672, n, 80, 700, INK, sp=-3.2) + T(x + 42, y + 726, j, 44, 500, INK) + ''.join(R(x + 40 + q * 11, y + 778, 7 if (q * 7 + i) % 3 else 3, 96, INK) for q in range(35)))
    return ''.join(o)
PG = {
 'cover': lambda: page(1, SUN, INK, ['corporate', 'identity.'], ['first edition,', 'december 2026.'], cover, ac=CORAL, most=330),
 'mark': lambda: page(2, PAPER, INK, ['the mark is', '32 pixels square.'], ['use all of it, every time.'], grid_, ac=RED),
 'colors': lambda: page(3, PAPER, INK, ['six colors, named', 'after the building.'], ["they're screen colors. nobody's found the paint yet."], colors, N('paintbrush', 'body-red', 'none', 'square-blue'), ac=CORAL),
 'type': lambda: page(4, INK, CREAM, ['one typeface.'], ["it's called jost, it's free, and it goes in lower case."], type_, N('pencil-tip', 'body-gold', 'none', 'square-red'), ac=CORAL, most=230),
 'paper': lambda: page(5, MINT, INK, ['for writing to', 'people on paper.'], ['nobody has written to us on paper yet.'], paper_, N('mailbox', 'body-gold', 'tie-red', 'square-black'), ac=CORAL),
 'things': lambda: page(6, '#8fb4ff', INK, ['the mark, on things.'], ["we don't own a balloon, a truck, a water tower", "or a mug. we're mostly a website."], things, None, ac=CORAL),
 'donts': lambda: page(7, CORAL, PAPER, ['how not to use it.'], ["we couldn't bring ourselves to show you."], donts, N('eraser' if False else 'thumbsup', 'body-computerblue', 'none', 'square-black'), ac=SUN),
 'signs': lambda: page(8, INK, CREAM, ['you should be able', 'to find the gong.'], ['twelve signs, for twelve things you can go and use.'], signs, None, ac=SUN),
 'badges': lambda: page(9, PINK, INK, ['everybody gets', 'a badge.'], ['three of the staff. all of them are bots.', 'make yours: officenoun.xyz/badge'], badges, None, ac=CORAL),
}
if __name__ == '__main__':
    out = sys.argv[1]; pick = sys.argv[2:] or list(PG); shoot([(PG[k](), W, H, f'/tmp/mn-{k}.png') for k in pick])
    for k in pick: Image.open(f'/tmp/mn-{k}.png').convert('RGB').quantize(200, dither=0).save(f'{out}/manual-{k}.png')
