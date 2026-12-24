"""india: the back of a painted truck.   python3 in.py"""
from common import *
import math, random
fonts('yatra-one/400', 'modak/400', 'baloo-2/700', 'baloo-2/800', 'titan-one/400', 'rye/400', 'ibm-plex-mono/700')
RED, YEL, GRN, BLU, INK, CRM, ORG, PNK, TEA = '#d3161e', '#ffc910', '#0c8b45', '#1650b8', '#1a1010', '#fff4d6', '#ff7310', '#f0348c', '#00a3a6'
YAT = "font-family=\"'Yatra One'\""; MOD = 'font-family="Modak"'; BAL = "font-family=\"'Baloo 2'\" font-weight=\"800\""; TIT = 'font-family="Titan One"'; MONO = "font-family=\"'IBM Plex Mono'\" font-weight=\"700\""
r = random.Random(4)

def t(x, y, s, size, fill, font=BAL, edge=None, ew=0, anchor='middle', fit=None, shade=None, ring=None):
    a = f'x="{x}" y="{y}" font-size="{size}" text-anchor="{anchor}" {font}' + (f' textLength="{fit}" lengthAdjust="spacingAndGlyphs"' if fit else ''); o = ''
    if shade: o += ''.join(f'<text {a} transform="translate({k} {k})" fill="{shade}" stroke="{shade}" stroke-width="{ew}" stroke-linejoin="round">{s}</text>' for k in (8, 6, 4, 2))
    if ring: o += f'<text {a} fill="{ring}" stroke="{ring}" stroke-width="{ew + 12}" stroke-linejoin="round">{s}</text>'
    if edge: o += f'<text {a} fill="{edge}" stroke="{edge}" stroke-width="{ew}" stroke-linejoin="round">{s}</text>'
    return o + f'<text {a} fill="{fill}">{s}</text>'
def rect(x, y, w, h, fill, rx=0, sw=0, st=INK): return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{fill}" stroke="{st}" stroke-width="{sw}"/>'
def circ(x, y, rr, fill, sw=0, st=INK): return f'<circle cx="{x}" cy="{y}" r="{rr}" fill="{fill}" stroke="{st}" stroke-width="{sw}"/>'
def petal(x, y, ang, l, w, fill, sw=3, st=INK):
    return f'<path transform="translate({x} {y}) rotate({ang})" d="M0 0C{w} {-l * .3} {w * .8} {-l * .75} 0 {-l}C{-w * .8} {-l * .75} {-w} {-l * .3} 0 0Z" fill="{fill}" stroke="{st}" stroke-width="{sw}"/>'
def lotus(x, y, s, c=PNK, c2='#ffb3d4'):                       # sitting on its leaves, seen from the side
    o = petal(x, y, -100, 40 * s, 14 * s, GRN) + petal(x, y, 100, 40 * s, 14 * s, GRN)
    for a, l, f in ((-68, 40, c), (68, 40, c), (-36, 48, c2), (36, 48, c2), (0, 56, c)): o += petal(x, y, a, l * s, 15 * s, f)
    return o + petal(x, y, 0, 30 * s, 8 * s, YEL, 2) + f'<path d="M{x - 18 * s} {y + 3 * s}Q{x} {y + 14 * s} {x + 18 * s} {y + 3 * s}Z" fill="{YEL}" stroke="{INK}" stroke-width="2"/>'
def feather(x, y, ang, s):
    o = f'<g transform="translate({x} {y}) rotate({ang}) scale({s})">'
    o += ''.join(f'<path d="M0 {-k * 9}q{sg * 14} -6 {sg * 25} -20" stroke="#0f7d4f" stroke-width="3" fill="none"/>' for k in range(8) for sg in (-1, 1))
    o += f'<ellipse cy="-82" rx="25" ry="32" fill="#2f9a43" stroke="{INK}" stroke-width="2"/><ellipse cy="-80" rx="19" ry="24" fill="#e8b21c"/><ellipse cy="-77" rx="14" ry="18" fill="{TEA}"/><ellipse cy="-73" rx="9" ry="11" fill="#14246e"/><path d="M0 6V-60" stroke="#c9a227" stroke-width="4"/>'
    return o + '</g>'
def tassel(x, y, c, n=1.):
    return f'<path d="M{x} {y}v{14 * n}" stroke="{INK}" stroke-width="3"/>' + circ(x, y + 20 * n, 8 * n, YEL, 3) + ''.join(f'<path d="M{x} {y + 26 * n}l{k * n} {38 * n}" stroke="{c}" stroke-width="{4 * n}" stroke-linecap="round"/>' for k in (-12, -6, 0, 6, 12))
def zig(x, y, w, h, n, c): return f'<path d="M{x} {y}' + ''.join(f'l{w / n / 2:.2f} {h}l{w / n / 2:.2f} {-h}' for _ in range(n)) + f'Z" fill="{c}"/>'

o = f'<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2560"/><stop offset=".7" stop-color="#d66a6a"/><stop offset="1" stop-color="#f6b36b"/></linearGradient><linearGradient id="chr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#8c96a0"/><stop offset=".6" stop-color="#e8edf1"/><stop offset="1" stop-color="#7a828c"/></linearGradient></defs>'
o += rect(0, 0, W, H, 'url(#sky)') + rect(0, 1374, W, 126, '#2b2730')
# tyres under the body
for x in (66, 966): o += rect(x, 1230, 168, 168, '#131013', 26) + ''.join(rect(x + 20 + 52 * k, 1318, 24, 80, '#2c282f', 6) for k in range(3))
# the crown board
crown = 'M120 214V140Q180 132 210 96Q300 108 360 66Q480 60 600 12Q720 60 840 66Q900 108 990 96Q1020 132 1080 140V214Z'
o += f'<path d="{crown}" fill="{BLU}" stroke="{INK}" stroke-width="8"/><path d="{crown}" fill="none" stroke="{YEL}" stroke-width="4" transform="translate(30 10) scale(.95 .94)"/>'
o += t(600, 180, 'OFFICE NOUN', 108, YEL, TIT, INK, 16, fit=730, shade='#8a0d12', ring=CRM)
o += lotus(178, 196, .8) + lotus(1022, 196, .8)
# the body
o += rect(28, 212, 1144, 1070, RED, 14, 8)
o += rect(40, 224, 1120, 1046, 'none', 10, 6, YEL)
# side borders of peacock feathers
for x in (80, 1120):
    o += rect(x - 36, 236, 72, 1024, '#0d2f63', 8, 4)
    for k in range(9): o += feather(x, 345 + 112 * k, 0, .92)
# headline
o += rect(128, 234, 944, 170, GRN, 14, 6) + zig(134, 240, 932, 16, 30, YEL)
o += t(600, 332, 'जगह है, आ जाइए', 98, YEL, YAT, INK, 14, fit=820, shade='#064d25', ring=CRM) + t(600, 384, 'यह असली नौकरी नहीं है: न तनख़्वाह, न इंटरव्यू', 38, CRM, BAL, INK, 8, fit=880)
# the painted scene: hills, lake, and four colleagues standing in it, each in an arch
o += rect(128, 414, 944, 224, '#7fd0ee', 14, 6)
o += f'<path d="M132 600L250 494L330 560L470 470L600 566L700 500L810 568L930 478L1068 596V634H132Z" fill="#5b4a9e"/><path d="M470 470L500 490L480 488L462 500L446 486Z M930 478L958 500L938 496L920 508L906 494Z M250 494L276 516L256 512L240 524L228 514Z" fill="#fff"/>' + rect(132, 594, 936, 40, '#2aa35a') + ''.join(f'<path d="M{150 + 75 * k} 620q14 -9 28 0t28 0" stroke="#bfeadc" stroke-width="4" fill="none"/>' for k in range(12))
for i, spec in enumerate((('red', 'mug', 'square-black'), ('computerblue', 'flamingo', 'square-black'), ('magenta', 'chilli', 'square-black'), ('teal', 'flower', 'square-red'))):
    cx = 245 + 237 * i
    o += f'<path d="M{cx - 92} 622V520Q{cx - 92} 428 {cx} 424Q{cx + 92} 428 {cx + 92} 520V622" fill="none" stroke="{YEL}" stroke-width="9"/><path d="M{cx - 92} 622V520Q{cx - 92} 428 {cx} 424Q{cx + 92} 428 {cx + 92} 520V622" fill="none" stroke="{RED}" stroke-width="3" stroke-dasharray="3 12"/>'
    o += nsvg(spec, cx - 80, 462, 5)
# the panels with the steps
def panel(y, h, c, n, nc):
    return rect(128, y, 944, h, c, 14, 6) + rect(137, y + 9, 926, h - 18, 'none', 8, 3, CRM if c != YEL else RED) + ''.join(petal(198, y + h / 2, 45 * k, 49, 17, nc, 3) for k in range(8)) + circ(198, y + h / 2, 32, CRM, 4) + t(198, y + h / 2 + 18, n, 52, INK, TIT)
o += panel(648, 118, YEL, '1', PNK) + t(266, 700, 'Solana पता बनाइए', 46, RED, BAL, anchor='start') + t(1046, 746, 'phantom.com/download', 40, INK, MONO, anchor='end')
o += panel(774, 118, BLU, '2', ORG) + t(266, 826, 'Tezos पता बनाइए', 46, YEL, BAL, anchor='start') + t(1046, 872, 'wallet.kukai.app', 40, CRM, MONO, anchor='end')
o += panel(900, 190, GRN, '3', YEL) + t(266, 948, 'कोई भी एक पता जवाब में लिखिए', 42, CRM, BAL, anchor='start') + t(266, 996, 'छुट्टियों का तोहफ़ा मुफ़्त, एक जन को एक', 42, YEL, BAL, anchor='start')
o += rect(262, 1008, 790, 72, INK, 8) + t(274, 1037, 'Solana: 1 OFFICENOUN, 1 TEAMMOON, 100 TEAMOO, दो अमेरिकी सेंट', 29, YEL, BAL, anchor='start', fit=764) + t(274, 1071, 'Tezos: Office Noun की एक तस्वीर', 29, CRM, BAL, anchor='start')
o += rect(128, 1098, 944, 104, CRM, 14, 6) + rect(137, 1107, 926, 86, 'none', 8, 3, RED) + circ(184, 1150, 33, RED, 4) + t(184, 1168, '4', 50, CRM, TIT) + t(232, 1143, 'हम pump.fun पर भी हैं', 36, RED, BAL, anchor='start') + t(232, 1184, CA, 31, INK, MONO, anchor='start', fit=822)
# horn ok please, as written on every one
o += rect(128, 1208, 944, 68, YEL, 10, 5) + t(312, 1261, 'HORN', 62, RED, TIT, INK, 9, fit=250) + t(888, 1261, 'PLEASE', 62, RED, TIT, INK, 9, fit=290)
o += circ(600, 1243, 37, BLU, 5) + lotus(600, 1281, .48, ORG, YEL) + t(600, 1244, 'OK', 33, CRM, TIT, INK, 7)
# bumper, plate, lamps, tassels
o += rect(28, 1300, 1144, 76, INK, 10, 0) + ''.join(f'<path d="M{34 + 76 * k} 1300h38l-38 76h-38z" fill="{YEL}"/>' for k in range(1, 15))
for x in (100, 1100): o += circ(x, 1338, 34, 'url(#chr)', 4) + circ(x, 1338, 24, '#e62b2b', 3) + circ(x - 8, 1330, 6, '#ffb3a8')
o += rect(414, 1306, 372, 66, CRM, 8, 6) + t(600, 1352, 'OFFICE 0024', 40, INK, TIT, fit=324)
o += rect(160, 1314, 224, 50, RED, 25, 4) + t(272, 1350, 'फिर मिलेंगे', 32, CRM, YAT) + rect(816, 1314, 224, 50, GRN, 25, 4) + t(928, 1350, 'धीरे चलिए', 32, CRM, YAT)
o += f'<path d="M28 1282H1172" stroke="url(#chr)" stroke-width="9" stroke-dasharray="16 6"/>'
for k in range(22):
    x = 54 + 52 * k
    if x < 150 or x > 1050: o += tassel(x, 1376, [PNK, YEL, TEA, ORG][k % 4], .75)
# the small print, on the mud flap
o += rect(160, 1386, 880, 104, '#100d12', 10, 4, YEL)
o += t(600, 1428, 'यह मीमकॉइन है, कोई वादा नहीं।  •  @officenoun', 31, CRM, BAL) + t(600, 1472, 'दफ़्तर का कोई आदमी पासवर्ड या गुप्त शब्द नहीं माँगेगा।', 31, YEL, BAL, fit=836)

with Shot() as s: im = s.svg(W, H, o, 'inn', False)
rng = np.random.default_rng(8); f = im.astype(np.float32)
grain = cv2.resize(rng.normal(0, 1, (H // 3, W // 3)).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC); f *= (1 + grain[..., None] * .03)
im = np.clip(f, 0, 255).astype(np.uint8)
cv2.imwrite(f'{OUT}/inn.png', im); small(im, 'inn')
