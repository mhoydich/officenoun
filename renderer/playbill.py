"""a playbill for tonight, with the whole cast on it in order of appearance.   python3 playbill.py big.png small.png"""
import sys, json
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/penny', '/tmp/live/renderer/fifteen']
from crates import *
from striker import pull
W4, H4 = 2400, 3000; INK, RED4, PAP4 = '#1a1712', '#b3261b', '#f1e6cb'
O_ = {int(k): v for k, v in json.load(open('/tmp/private/orders.json')).items() if int(k) <= 265}   # the cast closed at four o'clock
names = [O_[n]['name'] for n in sorted(O_)]
WORDS = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(); TENS = '. . twenty thirty forty fifty sixty seventy eighty ninety'.split()
def say(n): return WORDS[n] if n < 20 else TENS[n // 10] + ('-' + WORDS[n % 10] if n % 10 else '') if n < 100 else WORDS[n // 100] + ' hundred' + (' and ' + say(n % 100) if n % 100 else '')
T = lambda x, y, s, z, fam, f=INK, a='middle', sp=0, w=400, e='': f'<text x="{x:.0f}" y="{y:.0f}" font-family="{fam}" font-weight="{w}" font-size="{z:.1f}" fill="{f}" text-anchor="{a}" letter-spacing="{sp}" {e}>{html.escape(s, quote=False)}</text>'
def across(y, s, fam, width, zmax, f=INK, x=W4 / 2): z = min(zmax, width / wid(s, fam)); return T(x, y, s, z, fam, f), z
def bill():
    M = 150; IW = W4 - 2 * M; o = [R(0, 0, W4, H4, PAP4), f'<rect x="70" y="70" width="{W4-140}" height="{H4-140}" fill="none" stroke="{INK}" stroke-width="16"/>', f'<rect x="100" y="100" width="{W4-200}" height="{H4-200}" fill="none" stroke="{INK}" stroke-width="4"/>']
    def rule(y, k=1): return R(M, y, IW, 9, INK) + (R(M, y + 15, IW, 3, INK) if k else '')
    def orn(x, y, s=1): return f'<g transform="translate({x} {y}) scale({s})" fill="{INK}"><path d="M0 -13L13 0L0 13L-13 0Z"/><path d="M-30 0h-150M30 0h150" stroke="{INK}" stroke-width="5"/><circle cx="-196" cy="0" r="7"/><circle cx="196" cy="0" r="7"/></g>'
    a = lambda *q, **k: o.append(across(*q, **k)[0])
    a(212, 'THE OFFICE CHANNEL PRESENTS, FOR THREE SHOWINGS ONLY,', 'Oswald', IW - 60, 62)
    a(398, 'TO-NIGHT!', 'Ultra', IW * .585, 240, RED4); o += [T(M + 196, 336, 'AT FIVE', 70, 'Rye'), T(M + 196, 402, 'O’CLOCK', 60, 'Rye'), T(W4 - M - 196, 336, 'AND SEVEN', 58, 'Rye'), T(W4 - M - 196, 402, 'AND NINE', 58, 'Rye')]
    o.append(rule(448)); a(640, 'EVERYBODY GETS', 'Alfa Slab One', IW, 230); a(858, 'FIFTEEN SECONDS', 'Ultra', IW, 260, RED4); o.append(rule(906))
    a(996, f'a grand entertainment in {say(len(names))} parts', 'Limelight', IW - 60, 88)
    o.append(orn(W4 / 2, 1044)); a(1118, 'THE CAST, IN ORDER OF APPEARANCE', 'Oswald', IW * .7, 64)
    # everybody
    cols = 6; rows = -(-len(names) // cols); y0, y1 = 1160, 2470; step = (y1 - y0) / rows; cw = IW / cols
    for i, n in enumerate(names):
        c, r = divmod(i, rows); x = M + c * cw; y = y0 + (r + .74) * step; room = cw - 74; est = sum(1.02 if ord(ch) > 0x2e7f else .7 if ch.isupper() else .56 for ch in n) * 30; z = 30 * min(1, room / est)
        o += [T(x + 40, y, str(i + 1), 21, 'Oswald', RED4, 'end', w=600), T(x + 50, y, n, z, "Jost, 'Noto Sans CJK SC', 'Noto Color Emoji'", INK, 'start', w=600, sp=-.3)]
    o += [R(M + c * cw - 6, y0 + 6, 2, y1 - y0 - 12, '#1a171244') for c in range(1, cols)]
    o.append(rule(2496)); a(2592, 'WITH THE MOON, AT 5:28, AS HERSELF', 'Alfa Slab One', IW, 96)
    o.append(T(W4 / 2, 2654, 'also the tides, the band (there are two of them, and one’s a tape), and a curtain called joan', 45, 'Oswald'))
    # two ushers, whole, either side of the prices
    z = 8.4; o += [im('hanger', 'red', 'black', M + 34, 2704 + 0, z * .72), im('cone', 'teal', 'red', W4 - M - 34 - 32 * z * .72, 2704, z * .72)]
    a(2770, 'ADMISSION: NOTHING', 'Rye', IW * .62, 104, RED4); o.append(T(W4 / 2, 2836, 'officenoun.xyz/live, or @officenoun on X. if you see your name, wave.', 48, 'Oswald')); o.append(T(W4 / 2, 2884, 'wednesday, december 23, 2026. pacific time. el segundo, california.', 34, 'Oswald'))
    return svg(''.join(o), W4, H4)
if __name__ == '__main__':
    shoot([(bill(), W4, H4, '/tmp/crt/playbill.png')]); pull('/tmp/crt/playbill.png', sys.argv[1], (2400, 3000)); a = cv2.imread(sys.argv[1]); cv2.imwrite(sys.argv[2], cv2.resize(a, (1080, 1350), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_PNG_COMPRESSION, 6]); print(len(names), 'in the cast')
