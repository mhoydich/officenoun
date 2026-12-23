"""the internal mail envelope, with everybody crossed out.   python3 envelope.py out.png "last to" "last from" """
import sys, base64
from badge import *
W, H = 1600, 2000
FONT = '<style>@font-face{font-family:Yellowtail;src:url(data:font/ttf;base64,' + base64.b64encode(open('/home/claude/pc-two/public/printer/type/yellowtail.ttf','rb').read()).decode() + ')}</style>'
def scene(to, frm):
    MAN, MAN2, LINE = '#e3a85c', '#cf9244', '#a86f2a'
    Y = lambda x, y, s, z, c, r=0: f'<text x="{x}" y="{y}" font-family="Yellowtail" font-size="{z}" fill="{c}" transform="rotate({r} {x} {y})">{s}</text>'
    s = [FONT, R(0, 0, W, H, '#33488f'), f'<g transform="rotate(-2.2 800 1000)">', R(112, 112, 1400, 1800, '#1d2b61'), R(92, 86, 1400, 1800, MAN)]
    s += [f'<path d="M92 86H1492V330L812 404H772L92 330Z" fill="{MAN2}"/>', O(792, 430, 46, '#c92c12'), O(792, 430, 15, '#7d1a08'), O(792, 300, 46, '#c92c12'), O(792, 300, 15, '#7d1a08'), f'<path d="M792 300C730 340 850 392 792 430C740 464 842 470 850 420C856 380 740 350 742 306C744 262 838 260 842 302" fill="none" stroke="{CREAM}" stroke-width="9" stroke-linecap="round"/>']
    s += [T(150, 566, 'internal mail', 104, 700, INK, sp=-4), T(1436, 566, 'use again', 60, 700, INK, 'end', sp=-1.8), R(150, 600, 1286, 8, INK), T(150, 664, 'to', 46, 700, INK, sp=-1), T(860, 664, 'from', 46, 700, INK, sp=-1)]
    rows = [('the stapler', 'the good stapler', 0), ('accounts', 'the ox', 1), ('the moon', 'the office', 0), ('lost and found', 'a glove', 1), ('spithas (chewed)', 'christina', 0), ('skllzrmy', 'spithas', 1), (to, frm, 2)]
    for i, (a, b, k) in enumerate(rows):
        y = 780 + i * 142; ink = ('#1c3aa8', '#13204d', '#c92c12')[k]; big = k == 2
        if not big: s += [R(150, y + 34, 1286, 4, LINE), R(836, y - 100, 4, 138, LINE), Y(162, y, a, 96, ink, -1.2 if i % 2 else .8), Y(866, y, b, 96, ink, .6 if i % 2 else -1)]
        else:
            w = a.split(); n = min(range(1, len(w)), key=lambda q: abs(len(' '.join(w[:q])) - len(' '.join(w[q:])))) if len(a) > 14 else len(w); L = [t for t in (' '.join(w[:n]), ' '.join(w[n:])) if t]; z = min(128, 640 / max(len(t) for t in L) / .37)
            s += [R(150, y + 188, 1286, 4, LINE), R(836, y - 100, 4, 292, LINE)] + [Y(162, y + 30 + j * z * .98, t, z, ink, -1.4) for j, t in enumerate(L)] + [Y(876, y + 74, b, min(150, 520 / len(b) / .37), ink, -2)]
        if not big: s += [f'<path d="M150 {y-26}C340 {y-48} 560 {y-6} {200 + len(a) * 34} {y-30}" fill="none" stroke="{ink}" stroke-width="9" stroke-linecap="round"/>', f'<path d="M856 {y-30}C980 {y-8} 1160 {y-50} {900 + len(b) * 34} {y-24}" fill="none" stroke="{ink}" stroke-width="9" stroke-linecap="round"/>']
    s += ['</g>']
    return svg(''.join(s), W, H)
if __name__ == '__main__': shoot([(scene(*sys.argv[2:4]), W, H, '/tmp/ev.png')]); Image.open('/tmp/ev.png').convert('RGB').quantize(220, dither=0).save(sys.argv[1])
