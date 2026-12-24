"""punch somebody's ticket for the last train home, and show it to them.   python3 punch.py spec.json out.png
spec: {"lang": "ja", "name": "...", "big": "17:12", "rows": ["...", "..."], "hole": "cat", "card": "#f7cfc9", "noun": ["red", "frog", "square-red"], "behind": {"name": "...", "note": "..."}, "ca": true}"""
import json, math, os, random, sys
os.environ.setdefault('SHOTDIR', '/tmp/wk/punch'); sys.path[:0] = ['/tmp/live/renderer/train']
import base64, cv2, numpy as np
from art import Shot, noun
W, H = 1200, 900; CA = '8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UKu'; INK = '#1f1a24'; RED = '#c92c12'
b64 = lambda im: 'data:image/png;base64,' + base64.b64encode(cv2.imencode('.png', im)[1]).decode()
MONO = '/tmp/wk/train/f/node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-%d-normal.woff2'
FACE = '<style>' + ''.join(f"@font-face{{font-family:'IBM Plex Mono';src:url(file://{MONO % w});font-weight:{w}}}" for w in (400, 500, 600, 700) if os.path.exists(MONO % w)) + '</style>'
L = dict(  # font, the train, from, to, the stamp, the date
 ja=("'Noto Sans CJK JP'", '終電', '会社', '自宅', '改札済', '8.12.24'), zh=("'Noto Sans CJK SC'", '末班车', '公司', '家', '已检票', '2026年12月24日'), tw=("'Noto Sans CJK TC'", '末班車', '公司', '家', '已驗票', '115.12.24'),
 yue=("'Noto Sans CJK HK'", '尾班車', '公司', '屋企', '已驗票', '2026.12.24'), ko=("'Noto Sans CJK KR'", '막차', '회사', '집', '검표 완료', '2026.12.24'), en=('J', 'last train home', 'office', 'home', 'punched', '24 dec 2026'))
# every hole is drawn about its own middle, 100 wide
HOLE = dict(round='<circle r="34"/>', star='<path d="' + 'M' + 'L'.join(f'{(48 if i % 2 == 0 else 20) * math.sin(i * math.pi / 5):.1f} {-(48 if i % 2 == 0 else 20) * math.cos(i * math.pi / 5):.1f}' for i in range(10)) + 'Z"/>',
 heart='<path d="M0 40C-58 0 -46 -44 -18 -40C-6 -38 0 -26 0 -22C0 -26 6 -38 18 -40C46 -44 58 0 0 40Z"/>', moon='<path d="M16 -44A46 46 0 1 0 16 44A36 36 0 1 1 16 -44Z"/>', cat='<path d="M-42 -46L-20 -28Q0 -34 20 -28L42 -46Q48 -16 44 6Q36 42 0 42Q-36 42 -44 6Q-48 -16 -42 -46Z"/>',
 fish='<path d="M-50 0Q-20 -34 18 -10L46 -30Q38 0 46 30L18 10Q-20 34 -50 0Z"/>', cup='<path d="M-36 -34H26V-22Q50 -24 48 -2Q46 18 22 14Q16 38 -5 38Q-34 38 -36 -34ZM26 -10V4Q36 4 36 -4Q36 -12 26 -10Z" fill-rule="evenodd"/>', tree='<path d="M0 -50L30 -10H16L40 24H8V46H-8V24H-40L-16 -10H-30Z"/>', bird='<path d="M-48 2Q-22 -4 -14 -24Q-2 -48 20 -34L42 -34L28 -20Q34 14 0 26L-8 44L-12 26Q-34 22 -48 2Z"/>')
def fabric(r):
    o = ['<rect width="1200" height="900" fill="#9b2621"/>']
    for j in range(24):
        for i in range(32): x, y = i * 40 + (20 if j % 2 else 0), j * 40; o.append(f'<rect x="{x - 5}" y="{y - 5}" width="10" height="10" fill="{"#c8443a" if (i + j) % 3 else "#e0a24a"}" transform="rotate(45 {x} {y})"/>')
    o.append('<path d="M0 0H1200V900H0Z" fill="url(#warm)"/><path d="M-60 900L420 -40H760L280 940Z" fill="#ffd89a" opacity=".16"/><path d="M430 960L910 -40H1010L530 960Z" fill="#ffd89a" opacity=".12"/>'); return ''.join(o)
def card(w, h, c, inner, hole='', hx=0, hy=0, hs=1.5, uid='a'):
    m = f'<mask id="m{uid}"><rect x="-20" y="-20" width="{w + 40}" height="{h + 60}" fill="#fff"/>' + (f'<g transform="translate({hx} {hy}) scale({hs}) rotate(-8)" fill="#000">{HOLE[hole]}</g>' if hole else '') + '</mask>'
    return m + f'<g mask="url(#m{uid})"><path d="M14 0H{w - 14}L{w} 14V{h - 14}L{w - 14} {h}H14L0 {h - 14}V14Z" transform="translate(7 12)" fill="#2a0806" opacity=".45"/><path d="M14 0H{w - 14}L{w} 14V{h - 14}L{w - 14} {h}H14L0 {h - 14}V14Z" transform="translate(0 5)" fill="#8d7a5c"/><path d="M14 0H{w - 14}L{w} 14V{h - 14}L{w - 14} {h}H14L0 {h - 14}V14Z" fill="{c}"/>{inner}</g>' + (f'<g transform="translate({hx} {hy}) scale({hs}) rotate(-8)" fill="none" stroke="#3a0d0a" stroke-width="2.4" opacity=".55">{HOLE[hole]}</g><g transform="translate({hx} {hy + 3}) scale({hs}) rotate(-8)" fill="none" stroke="#fff" stroke-width="1.6" opacity=".35">{HOLE[hole]}</g>' if hole else '')
def draw(s, out):
    f, train, frm, to, stamp, date = L[s.get('lang', 'en')]; train, frm, to, stamp = s.get('train', train), s.get('from', frm), s.get('to', to), s.get('stamp', stamp); r = random.Random(s['name']); c = s.get('card', '#f7e4b0'); hole = s.get('hole', 'star'); o = []; a = o.append
    T = lambda x, y, z, t, fill=INK, w=700, an='start', fam=f, mx=0, ex='': f'<text x="{x}" y="{y}" font-size="{z}" font-weight="{w}" fill="{fill}" text-anchor="{an}" font-family="{fam}" data-mx="{mx}" {ex}>{t}</text>'
    a('<defs>' + FACE + '<radialGradient id="warm" cx=".36" cy=".3" r="1"><stop offset="0" stop-color="#ffcf8a" stop-opacity=".22"/><stop offset="1" stop-color="#1a0410" stop-opacity=".55"/></radialGradient></defs>' + fabric(r))
    if s.get('behind'):
        b = s['behind']; a(f'<g transform="translate({b.get("x", 520)} {b.get("y", -2)}) rotate({b.get("tilt", 6)})">' + card(560, 300, b.get('card', '#cfe0f2'), T(34, 66, 30, train, w=700) + T(526, 66, 26, date, '#33488f', 700, 'end', "'IBM Plex Mono'") + '<path d="M34 88H526" stroke="#1f1a24" stroke-width="3"/>' + T(34, 178, 72, b['name'], w=900, mx=330) + T(34, 246, 32, b['note'], RED, 700, mx=480), b.get('hole', 'round'), 452, 156, 1.3, 'b') + '</g>')
    TW, TH = 900, 520; i = T(48, 78, 36, train, w=900) + T(TW - 48, 78, 32, date, '#33488f', 700, 'end', "'IBM Plex Mono'") + f'<path d="M48 104H{TW - 48}" stroke="{INK}" stroke-width="4"/>'
    i += T(48, 226, 112, s['name'], w=900, mx=600, ex='class="nm"') + (T(48, 306, 54, frm, w=700, ex='id="fr"') + '<g id="ar"><path d="M0 0h92M60 -20l28 20l-28 20" transform="translate(0 288)" stroke="#1f1a24" stroke-width="8" fill="none"/></g>' + T(48, 306, 54, to, w=700, ex='id="to"') if not s.get('big') else T(48, 330, 100, s['big'], RED, 700, fam="'IBM Plex Mono'") + T(TW - 250, 326, 40, s.get('bignote', ''), INK, 700, 'end'))
    y0 = 380
    for k, x in enumerate(s.get('rows', [])[:2]): i += T(48, y0 + k * 46, 33, x, w=500, mx=TW - 330)
    i += (T(48, TH - 26, 21, '№ ' + CA, '#5a4a3a', 600, fam="'IBM Plex Mono'") if s.get('ca', True) else T(48, TH - 26, 21, '№ 1224', '#5a4a3a', 600, fam="'IBM Plex Mono'"))
    i += f'<g transform="translate({TW - 186} {TH - 128}) rotate(-9)" opacity=".88"><rect x="-112" y="-42" width="224" height="84" rx="8" fill="none" stroke="{RED}" stroke-width="6"/>' + T(0, 17, 48, stamp, RED, 900, 'middle', mx=196) + '</g>'
    a(f'<g transform="translate({s.get("x", 70)} {s.get("y", 344 if s.get("behind") else 250)}) rotate({s.get("tilt", -4)})">' + card(TW, TH, c, i, hole, TW - 146, 214, 1.75) + '</g>')
    for k in range(11): x, y = r.randint(980, 1170), r.randint(330, 560); a(f'<g transform="translate({x} {y}) scale({.2 + r.random() * .1:.2f}) rotate({r.randint(0, 360)})" fill="{c}">{HOLE[hole]}</g>')
    a(f'<ellipse cx="1036" cy="872" rx="104" ry="12" fill="#1a0410" opacity=".5"/><image x="876" y="556" width="320" height="320" href="{b64(noun(tuple(s.get("noun", ["computerblue", "mug", "square-black"])), 10))}" style="image-rendering:pixelated"/>')
    a(T(1176, 44, 28, '@officenoun', '#ffeecb', 700, 'end', 'J'))
    fit = '''<script>document.fonts.ready.then(() => { for (const e of document.querySelectorAll('text')) { const m = +e.dataset.mx; if (m) for (let v = +e.getAttribute('font-size'); e.getComputedTextLength() > m && v > 12; v -= 1) e.setAttribute('font-size', v) }
      const a = document.getElementById('fr'), b = document.getElementById('to'); if (a && b) { const x = 48 + a.getComputedTextLength() + 24; document.getElementById('ar').setAttribute('transform', `translate(${x} 0)`); b.setAttribute('x', x + 92 + 24) } })</script>'''
    with Shot() as h: im = h.svg(W, H, ''.join(o) + fit, 'punch', False)
    im = im[..., :3].astype(np.float32); im += np.random.default_rng(5).normal(0, 3, im.shape[:2])[..., None]; cv2.imwrite(out, np.clip(im, 0, 255).astype(np.uint8)); print(out, os.path.getsize(out))
if __name__ == '__main__': draw(json.load(open(sys.argv[1])), sys.argv[2])
