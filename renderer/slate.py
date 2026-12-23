"""the quarter-hour slates: what's doing, an idea, a connection.   python3 slate.py outdir"""
import sys
from daypass import *
from vault_page import ico
W, H = 1600, 900
KIND = {'doing': (INK, CREAM, SUN), 'idea': (SUN, INK, INK), 'connection': ('#8fb4ff', INK, INK)}
def flap(s, x, y, w=66, h=94):
    return ''.join('' if c == ' ' else R(x + i * (w + 7), y, w, h, '#22336f') + T(x + i * (w + 7) + w / 2, y + 70, c, 70, 600, CREAM, 'middle', fam='Plex') + R(x + i * (w + 7), y + h / 2 - 2, w, 4, '#0b1533') for i, c in enumerate(s))
def slate(time, kind, lines, a, who, link, b=None, coin=True, bg=None):
    base, fg, ac = KIND[kind]; base = bg or base; o = [f'<rect width="{W}" height="{H}" fill="{base}"/>', R(0, 0, W, 150, '#0b1533' if kind != 'doing' else '#0a1230'), flap(time, 60, 28), flap(kind, W - 60 - len(kind) * 73 + 7, 28)]
    z = min(128, 1010 / max(len(l) * .47 for l in lines) if not b else 1480 / max(len(l) * .47 for l in lines)); top = 262 if not b else 640
    if b:
        for i, k in enumerate((a, b)): cx = 440 + i * 720; o.append((f'<rect x="440" y="352" width="720" height="34" fill="{INK}"/>' if i == 0 else ''))
        for i, (k, tile) in enumerate((a, b)): cx = 440 + i * 720; o.append(O(cx, 369, 176, INK) + O(cx, 369, 160, tile) + f'<g transform="translate({cx - 92} {369 - 98}) scale(.92)">{ico(k) if k[:1] != "<" else k}</g>')
        o.append(f'<image href="{who}" x="720" y="194" width="160" height="160" {PIX}/>'); z = min(z, 104)
        for i, l in enumerate(lines): o.append(T(W / 2, 672 + i * z * .98, l, z, 700, fg, 'middle', sp=-z * .038))
    else:
        for i, l in enumerate(lines): o.append(T(62, 300 + i * z * .98, l, z, 700, fg, sp=-z * .042))
        o.append((R(1296, 516, 262, 270, a[1]) if kind == 'doing' else '') + R(0, 786, W, 10, ac if kind != 'doing' else CORAL)); o.append(f'<image href="{who}" x="1000" y="406" width="380" height="380" {PIX}/><g transform="translate({1322 if kind != 'doing' else 1318} {786 - (236 if kind != 'doing' else 218)}) scale({1.18 if kind != 'doing' else 1.09})">{a[0] if a[0][:1] == '<' else ico(a[0])}</g>')
    o.append(R(0, 796, W, 104, INK if kind != 'doing' else '#0a1230') + T(62, 862, link, 48, 700, SUN, sp=-1))
    o.append(T(W - 62, 842, '$OFFICENOUN ' + MINTA, 21, 600, CREAM, 'end', fam='Plex') + T(W - 62, 874, 'a memecoin we made. it promises nothing.', 25, 500, CREAM, 'end') if coin else T(W - 62, 862, 'another day at the office', 32, 500, CREAM, 'end'))
    return svg(''.join(o), W, H)
n = N
S = [  # slot, time, kind, lines, picture, noun, link, second picture, coin
 ('1730', '5:30', 'idea', ['a call-in line', 'for the show.'], ('radio', PINK), n('cordlessphone', 'body-red', 'none', 'square-blue'), 'officenoun.xyz/live', None, True),
 ('1745', '5:45', 'connection', ['one person hits it. everybody hears.'], ('drum', CORAL), n('boombox', 'body-yellow', 'stripes-blit', 'square-black'), 'pointcast.xyz', ('gong', MINT), False),
 ('1800', '6:00', 'doing', ['the loom reads', 'like a feed now.'], ('notes', MINT), n('bubble-speech', 'body-green', 'txt-yay', 'square-orange'), 'pointcast.xyz/loom/feed', None, True),
 ('1830', '6:30', 'idea', ['every town within', '25 miles gets', 'its own stop.'], ('map', PAPER), n('taxi', 'body-computerblue', 'none', 'square-red'), 'officenoun.xyz/network', None, True),
 ('1845', '6:45', 'connection', ['el segundo to portland, 832 miles.'], ('sun', MINT), n('mailbox', 'body-gold', 'tie-red', 'square-black'), 'officenoun.xyz/network', ('<g>' + D('M100 92C108 130 94 160 102 200', 'none', S_(12, G)) + f'<ellipse cx="132" cy="150" rx="32" ry="13" fill="{G}" transform="rotate(-32 132 150)"/>' + O(100, 58, 54, '#e23a4e') + D('M66 52A34 34 0 1 1 128 80M84 68A18 18 0 1 1 116 58', 'none', S_(8, '#a51c33')) + '</g>', PINK), False),
 ('1900', '7:00', 'doing', ['the pm got it wrong', 'and hung up the chart.'], ('bars', SUN), n('chart-bars', 'body-computerblue', 'tie-black-on-white', 'square-red'), 'officenoun.xyz/pm', None, True),
 ('1915', '7:15', 'idea', ['a nap room', 'for coins.'], ('<g>' + R(6, 60, 14, 140, INK) + R(180, 110, 14, 90, INK) + R(6, 146, 188, 26, INK) + R(20, 112, 160, 38, CORAL) + R(24, 90, 58, 34, CREAM) + T(128, 78, 'z', 60, 700, INK) + T(164, 44, 'z', 40, 700, INK) + '</g>', B), n('goldcoin', 'body-grayscale-7', 'tie-red', 'square-red'), 'officenoun.xyz/vault', None, True),
 ('1945', '7:45', 'connection', ['the moon moves the water here.'], ('<g>' + O(100, 100, 74, CREAM) + O(76, 78, 13, '#e3d3a8') + O(124, 116, 18, '#e3d3a8') + O(92, 134, 9, '#e3d3a8') + '</g>', BLUE), n('moon', 'body-purple', 'none', 'square-yellow-saturated'), 'elsegundo.xyz/daily', ('sun', MINT), True),
 ('2000', '8:00', 'doing', ['good evening from', 'the front desk.'], ('clock', PINK), n('bell', 'body-peachy-a', 'tie-red', 'square-black'), 'officenoun.xyz', None, True),
 ('2015', '8:15', 'idea', ['borrow a noun.', 'bring it back.'], ('card', PINK), n('dictionary', 'body-green', 'pocket-pencil', 'square-black'), 'officenoun.xyz', None, True),
 ('2030', '8:30', 'connection', ['somebody told somebody.'], ('notes', PAPER), n('lips', 'body-teal', 'none', 'square-red'), 'officenoun.xyz/two', ('notes', PINK), False),
 ('2045', '8:45', 'doing', ['counting the', 'windows.'], ('tv', CORAL), n('house', 'body-gold', 'none', 'square-blue'), 'officenoun.xyz/live', None, True),
 ('2100', '9:00', 'idea', ['an intermission.', '30 seconds of ocean.'], ('sun', MINT), n('film-strip', 'body-red', 'none', 'square-black'), 'officenoun.xyz/live', None, True),
 ('2115', '9:15', 'connection', ['eight nouns made it a band.'], ('band', '#ffd994'), n('boombox', 'body-yellow', 'stripes-blit', 'square-black'), 'pointcast.xyz/office-band', ('<g>' + D('M14 150H186V170H14Z', INK) + D('M20 146L176 96Q190 92 186 110L182 124L24 150Z', CORAL) + R(20, 170, 166, 14, INK) + O(34, 146, 13, SUN) + '</g>', PINK), True),
 ('2130', '9:30', 'doing', ['watering', 'the plant.'], ('tree', SUN), n('bonsai', 'body-green', 'leaf', 'square-black'), 'officenoun.xyz/plant', None, True),
 ('2145', '9:45', 'idea', ['a printer that only', 'prints compliments.'], ('money', PINK), n('fax-machine', 'body-computerblue', 'heart', 'square-red'), 'officenoun.xyz', None, True),
 ('2200', '10:00', 'connection', ['el segundo means the second.'], ('#1', PAPER), n('wave', 'body-orange', 'sunset', 'square-blue'), 'elsegundo.xyz', ('#2', SUN), True),
 ('2230', '10:30', 'idea', ['leave one light on', 'in every building.'], ('doors', PINK), n('hardhat', 'body-gold', 'none', 'square-black'), 'officenoun.xyz/network', None, True),
 ('2245', '10:45', 'connection', ['same thread. you only need a name.'], ('us', SUN), n('bubble-speech', 'body-green', 'txt-yay', 'square-orange'), 'pointcast.xyz/loom', (f'<image href="{n("robot", "body-gold", "tie-black-on-white", "square-black")}" x="0" y="0" width="200" height="200" {PIX}/>', MINT), True),
 ('2300', '11:00', 'doing', ['goodnight from', 'the front desk.'], ('fire', CORAL), n('ghost-B', 'body-computerblue', 'none', 'square-red'), 'officenoun.xyz/live', None, True)]
import memo_figs
if __name__ == '__main__':
    out = sys.argv[1]; shoot([(slate(t, k, l, a, w, u, b, c), W, H, f'/tmp/sl-{s}.png') for s, t, k, l, a, w, u, b, c in S])
    for s, *_ in S: Image.open(f'/tmp/sl-{s}.png').convert('RGB').quantize(128, dither=0).save(f'{out}/slate-{s}.png')
