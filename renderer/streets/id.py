"""indonesia: the painted cloth of a night food stall, strip light and stools.   python3 id.py"""
from common import *
import math, random
fonts('titan-one/400', 'lilita-one/400', 'lobster/400', 'baloo-2/700', 'baloo-2/800', 'ibm-plex-mono/700')
RED, GRN, ORG, YEL, INK, BLU, CLOTH = '#d9191f', '#0b8a3c', '#f57a0c', '#ffd414', '#15100e', '#123f9e', '#fbf7ea'
TIT = 'font-family="Titan One"'; LIL = 'font-family="Lilita One"'; BAL = "font-family=\"'Baloo 2'\" font-weight=\"800\""; MONO = "font-family=\"'IBM Plex Mono'\" font-weight=\"700\""
r = random.Random(11)

def t(x, y, s, size, fill, font=BAL, edge=None, ew=0, anchor='middle', fit=None, shade=None, extra=''):
    a = f'x="{x}" y="{y}" font-size="{size}" text-anchor="{anchor}" {font} {extra}' + (f' textLength="{fit}" lengthAdjust="spacingAndGlyphs"' if fit else ''); o = ''
    if shade: o += ''.join(f'<text {a} transform="translate({k} {k})" fill="{shade}" stroke="{shade}" stroke-width="{ew}" stroke-linejoin="round">{s}</text>' for k in range(shade_d, 0, -2))
    if edge: o += f'<text {a} fill="{edge}" stroke="{edge}" stroke-width="{ew}" stroke-linejoin="round">{s}</text>'
    return o + f'<text {a} fill="{fill}">{s}</text>'
shade_d = 10
def painted(x, y, s, size, grad, shade, fit):                    # the warung way: two colours brushed into each other, white ring, black ring, a dropped shadow
    a = f'x="{x}" y="{y}" font-size="{size}" text-anchor="middle" {TIT} textLength="{fit}" lengthAdjust="spacingAndGlyphs"'; o = ''
    o += ''.join(f'<text {a} transform="translate({k} {k})" fill="{shade}" stroke="{shade}" stroke-width="22" stroke-linejoin="round">{s}</text>' for k in (12, 9, 6, 3))
    for c, w in ((INK, 24), ('#ffffff', 14), (INK, 5)): o += f'<text {a} fill="{c}" stroke="{c}" stroke-width="{w}" stroke-linejoin="round">{s}</text>'
    o += f'<text {a} fill="url(#{grad})">{s}</text>'
    return o + f'<text {a} fill="none" stroke="#fff" stroke-width="3" opacity=".8" stroke-dasharray="26 90" transform="translate(-3 -4)">{s}</text>'

grad = lambda i, a, b, c, y0, y1: f'<linearGradient id="{i}" gradientUnits="userSpaceOnUse" x1="0" y1="{y0}" x2="0" y2="{y1}"><stop offset="0" stop-color="{a}"/><stop offset=".5" stop-color="{b}"/><stop offset="1" stop-color="{c}"/></linearGradient>'
o = '<defs>' + grad('gr', '#ffe21a', '#ff7a10', '#d5101a', 190, 320) + grad('gg', '#d8ff4a', '#22b04a', '#05622d', 340, 440)
o += '<filter id="hand" x="-5%" y="-20%" width="110%" height="140%"><feTurbulence type="fractalNoise" baseFrequency=".025" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="7" xChannelSelector="R" yChannelSelector="G"/></filter>'
o += '<radialGradient id="glow"><stop offset="0" stop-color="#e8fff4" stop-opacity=".75"/><stop offset="1" stop-color="#e8fff4" stop-opacity="0"/></radialGradient></defs>'
# the night and the pavement
o += f'<rect width="{W}" height="{H}" fill="#0c1026"/><rect y="1372" width="{W}" height="128" fill="#2a2430"/>' + ''.join(f'<circle cx="{r.randint(0, W)}" cy="{r.randint(1290, 1360)}" r="{r.randint(8, 20)}" fill="{r.choice([YEL, ORG, "#fff3c0"])}" opacity=".28"/>' for _ in range(16))
# bamboo poles and ropes
for x in (14, 1160): o += f'<rect x="{x}" y="0" width="26" height="1440" rx="10" fill="#9a7b34"/>' + ''.join(f'<rect x="{x - 3}" y="{y}" width="32" height="9" rx="4" fill="#5d4718"/>' for y in range(90, 1440, 210))
o += '<path d="M28 80L62 122M1172 80L1138 122M28 1270L62 1232M1172 1270L1138 1232" stroke="#d9c58c" stroke-width="7" fill="none"/>'
# the cloth
cloth = 'M50 112Q600 134 1150 112Q1138 670 1152 1244Q600 1222 48 1244Q62 670 50 112Z'
o += f'<path d="{cloth}" fill="{CLOTH}"/>'
for x, w, c, a in ((180, 90, '#000', .045), (300, 40, '#fff', .5), (520, 130, '#000', .03), (760, 60, '#000', .045), (930, 110, '#fff', .45), (1070, 50, '#000', .05)):
    o += f'<path d="M{x} 122q{w * .4} 560 {-w * .2} 1108h{w}q{w * .3} -600 {w * .1} -1108z" fill="{c}" opacity="{a}"/>'
o += f'<path d="{cloth}" fill="none" stroke="{RED}" stroke-width="14"/><path d="M70 134Q600 154 1130 134Q1120 670 1132 1222Q600 1202 68 1222Q80 670 70 134Z" fill="none" stroke="{GRN}" stroke-width="7"/>'
# lettering, brushed by hand
g = t(600, 186, 'WARUNG TENDA  ★  OFFICE NOUN', 42, BLU, LIL, extra='xml:space="preserve"')
g += painted(600, 316, 'LOWONGAN:', 148, 'gr', '#0a6b30', 900) + painted(600, 446, 'TEMAN KANTOR', 122, 'gg', '#b3121a', 1000)
g += f'<g transform="rotate(-4 600 510)">' + t(600, 524, 'buka malam', 70, RED, 'font-family="Lobster"', '#fff', 10) + '<path d="M430 540Q600 560 790 532" stroke="#f57a0c" stroke-width="9" fill="none" stroke-linecap="round"/></g>'
o += f'<g filter="url(#hand)">{g}</g>'
# stars and a little smoke beside the opening hours
for x, y, k in ((262, 505, 1.), (348, 486, .6), (852, 492, .65), (938, 508, 1.)):
    o += f'<path transform="translate({x} {y}) scale({k})" d="M0 -30L8 -9L30 -8L13 6L19 28L0 15L-19 28L-13 6L-30 -8L-8 -9Z" fill="{YEL}" stroke="{INK}" stroke-width="4"/>'
# the dishes: whole nouns sitting up on their plates
for i, (spec, name) in enumerate(((('red', 'chicken', 'square-black'), 'AYAM'), (('green', 'duck', 'square-red'), 'BEBEK'), (('computerblue', 'grouper', 'square-black'), 'IKAN'), (('darkpink', 'squid', 'square-black'), 'CUMI'), (('teal', 'crab', 'square-black'), 'KEPITING'))):
    cx = 180 + 210 * i; base = 722
    o += f'<g filter="url(#hand)"><circle cx="{cx}" cy="{base - 84}" r="96" fill="{["#ffc21a", "#62b8f2", "#ffd94a", "#9fdc5c", "#8fd8f0"][i]}"/></g>'
    o += f'<g filter="url(#hand)"><ellipse cx="{cx}" cy="{base + 9}" rx="98" ry="24" fill="#fff" stroke="{BLU}" stroke-width="7"/><ellipse cx="{cx}" cy="{base + 5}" rx="70" ry="13" fill="#2f9a3c"/>'
    o += ''.join(f'<path d="M{cx + dx} {base - 128}q-10 -11 0 -21t0 -19" stroke="#9aa0ab" stroke-width="5" fill="none" stroke-linecap="round"/>' for dx in (-78, 78)) + '</g>'
    o += nsvg(spec, cx - 80, base - 156, 5) + t(cx, base + 68, name, 35, [RED, GRN, ORG, BLU, RED][i], TIT)
# the menu is the steps
def num(y, n, c): return f'<g filter="url(#hand)"><circle cx="138" cy="{y}" r="40" fill="{c}" stroke="{INK}" stroke-width="6"/></g>' + t(138, y + 21, n, 58, '#fff', TIT, INK, 7)
def rule(y): return f'<g filter="url(#hand)"><path d="M100 {y}H1100" stroke="{ORG}" stroke-width="5" stroke-dasharray="2 14" stroke-linecap="round"/></g>'
o += num(848, '1', RED) + t(200, 842, 'Alamat Solana', 48, RED, TIT, anchor='start') + t(200, 888, 'phantom.com/download', 40, INK, MONO, anchor='start') + rule(910)
o += num(964, '2', GRN) + t(200, 958, 'Alamat Tezos', 48, GRN, TIT, anchor='start') + t(200, 1004, 'wallet.kukai.app', 40, INK, MONO, anchor='start') + rule(1026)
o += num(1098, '3', ORG) + t(200, 1064, 'Balas dengan salah satu alamatmu', 40, INK, TIT, anchor='start') + t(200, 1108, 'bingkisan liburan gratis, satu orang satu', 38, '#c25a00', TIT, anchor='start')
o += t(200, 1143, 'Solana: 1 OFFICENOUN, 1 TEAMMOON, 100 TEAMOO, dua sen AS', 31, INK, anchor='start', fit=880) + t(200, 1177, 'Tezos: satu gambar Office Noun', 31, INK, anchor='start') + rule(1193)
# step four gets the foot of the cloth to itself, on a painted red band
o += f'<g filter="url(#hand)"><path d="M84 1202H1116V1292H84Z" fill="{RED}" stroke="{INK}" stroke-width="5"/></g>'
o += f'<circle cx="138" cy="1247" r="34" fill="{YEL}" stroke="{INK}" stroke-width="6"/>' + t(138, 1265, '4', 50, INK, TIT) + t(190, 1240, 'Ada juga di pump.fun', 34, YEL, TIT, anchor='start') + t(190, 1278, CA, 33, '#fff', MONO, anchor='start', fit=908)
# the strip light, hung across the top
o += f'<ellipse cx="600" cy="75" rx="560" ry="150" fill="url(#glow)" opacity=".7"/>'
o += f'<path d="M300 0V52M900 0V52" stroke="#555" stroke-width="5"/><rect x="232" y="48" width="736" height="34" rx="8" fill="#c9d0d6"/><rect x="262" y="60" width="676" height="30" rx="15" fill="#fbfffd" stroke="#cdeee0" stroke-width="4"/><rect x="242" y="56" width="26" height="36" rx="5" fill="#59616a"/><rect x="932" y="56" width="26" height="36" rx="5" fill="#59616a"/>'
# the corner note
o += f'<g transform="rotate(9 1086 162)"><g filter="url(#hand)"><circle cx="1086" cy="162" r="62" fill="{YEL}" stroke="{RED}" stroke-width="8"/></g>' + t(1086, 157, 'sambal', 34, RED, 'font-family="Lobster"') + t(1086, 192, 'gratis', 34, RED, 'font-family="Lobster"') + '</g>'
# small print, on a board propped under the cloth
o += f'<rect x="196" y="1304" width="808" height="88" rx="10" fill="#f4e6bd" stroke="#6b4a1c" stroke-width="7"/>'
o += t(600, 1340, 'Ini memecoin, tidak menjanjikan apa-apa.  •  @officenoun', 27, INK, extra='xml:space="preserve"') + t(600, 1377, 'Orang kantor tidak akan pernah minta kata sandi atau kata rahasia.', 27, RED, fit=772)
# stools and the end of the bench
for x, c, d in ((84, '#1d6fe0', '#0f47a0'), (1022, '#e8252b', '#9c1116')):
    o += f'<path d="M{x + 14} 1366L{x - 8} 1488h22l20 -104zM{x + 80} 1366l22 122h-22l-20 -104z" fill="{d}"/><rect x="{x}" y="1340" width="94" height="34" rx="12" fill="{c}" stroke="{INK}" stroke-width="4"/><ellipse cx="{x + 47}" cy="1356" rx="12" ry="6" fill="{d}"/>'
o += f'<rect x="240" y="1420" width="720" height="26" rx="6" fill="#8b5a2b" stroke="{INK}" stroke-width="4"/><path d="M290 1446l-18 54h24l14 -54zM910 1446l18 54h-24l-14 -54z" fill="#6b421d"/>'

with Shot() as s: im = s.svg(W, H, o, 'id', False)
rng = np.random.default_rng(5); f = im.astype(np.float32)
weave = (np.sin(np.arange(W) * 2.1)[None, :] + np.sin(np.arange(H) * 2.1)[:, None]).astype(np.float32)
lum = f.mean(2) > 150
grain = cv2.resize(rng.normal(0, 1, (H // 2, W // 2)).astype(np.float32), (W, H)); f *= (1 + grain[..., None] * .028 + (weave * lum)[..., None] * .012)
im = np.clip(f, 0, 255).astype(np.uint8)
cv2.imwrite(f'{OUT}/id.png', im); small(im, 'id')
