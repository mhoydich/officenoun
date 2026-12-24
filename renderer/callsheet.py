"""somebody picked an episode, so here's their call sheet.   python3 callsheet.py spec.json out.png
{"lang": "zh"|"en", "name", "ep", "title", "role", "line", "wear", "time", "noun": [body, head, glasses], "bg": ["#", "#"]}"""
import glob, json, os, sys
os.environ['SHOTDIR'] = '/tmp/wk/ep'; sys.path[:0] = ['/tmp/live/renderer']
import cv2, numpy as np
from punch import FACE, b64, noun, Shot, CA
from PIL import ImageFont
J = json.load(open(sys.argv[1])); L = J.get('lang', 'zh'); W, H = 1200, 900; MS = glob.glob('/tmp/wk/**/ma-shan-zheng/files/ma-shan-zheng-chinese-simplified-400-normal.woff2', recursive=True)[0]; R3 = '/tmp/wk/streets3-fonts/node_modules/@fontsource/'
SC = "'Noto Sans CJK SC'" if L == 'zh' else "J,'Noto Sans CJK SC'"; INK = '#1c1a24'; B = J.get('bg', ['#33488f', '#13204d'])
T = lambda x, y, z, t, fill=INK, w=900 if L == 'zh' else 700, an='start', fam=SC, ex='': f'<text x="{x}" y="{y}" font-size="{z}" font-weight="{w}" fill="{fill}" text-anchor="{an}" font-family="{fam}" {ex}>{t}</text>'
CJ = ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-Black.ttc', 100, index=2); fit = lambda t, z, w: min(z, w / max(1, CJ.getlength(t) / 100))
K = dict(zh=dict(head='通告单', ep=f'第{J["ep"]}集', who='演员', role='角色', line='台词', wear='服装', time='到场', show='永不打烊', slate=[('集', J['ep']), ('场', 1), ('次', 1)], dir='导演　空缺', no='编号', pick=f'{J["name"]} 选的'),
         en=dict(head='call sheet', ep=f'episode {J["ep"]}', who='starring', role='as', line='your line', wear='wearing', time='call time', show='never closed', slate=[('episode', J['ep']), ('scene', 1), ('take', 1)], dir='director: vacant', no='serial no.', pick=''))[L]
o = [FACE + f'<style>@font-face{{font-family:MS;src:url(file://{MS})}}@font-face{{font-family:Hand;src:url(file://{R3}caveat/files/caveat-latin-700-normal.woff2);font-weight:700}}</style>']; a = o.append
a(f'<defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{B[0]}"/><stop offset="1" stop-color="{B[1]}"/></linearGradient><filter id="bl" x="-20%" y="-20%" width="140%" height="150%"><feGaussianBlur stdDeviation="13"/></filter><linearGradient id="bm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9a8" stop-opacity=".85"/><stop offset="1" stop-color="#ffe9a8" stop-opacity=".08"/></linearGradient></defs><rect width="1200" height="900" fill="url(#bg)"/><rect y="722" width="1200" height="178" fill="#0b1022" opacity=".72"/>')
a('<path d="M1010 -30L770 790H1240Z" fill="url(#bm)"/><ellipse cx="996" cy="792" rx="196" ry="36" fill="#ffe9a8" opacity=".9"/><path d="M936 0h150l-22 54h-106z" fill="#0b1022"/>')
# the sheet
a('<g transform="rotate(-1.8 380 450)"><rect x="52" y="46" width="670" height="780" fill="#05070f" opacity=".5" filter="url(#bl)" transform="translate(10 18)"/><rect x="52" y="46" width="670" height="780" fill="#fffdf6"/><rect x="52" y="46" width="670" height="142" fill="#c92c12"/>')
a((f'<text x="84" y="152" font-size="104" fill="#fff6dc" font-family="MS">{K["head"]}</text>' if L == 'zh' else T(84, 146, 82, K['head'], '#fff6dc', 700, ex='letter-spacing="-2"')) + T(694, 106, 40, K['ep'], '#ffd45a', an='end') + T(694, 156, fit(J['title'], 31, 300 if L == 'zh' else 244), J['title'], '#ffeecb', an='end'))
rows = [(K['who'], J['name'], 50), (K['role'], J['role'], 40), (K['line'], J['line'], 40), (K['wear'], J['wear'], 34), (K['time'], J['time'], 34)]; y = 188
for i, (k, v, z) in enumerate(rows):
    h = [122, 122, 130, 112, 112][i]; a(T(84, y + h / 2 + 10, 27, k, '#c92c12') + T(214, y + h / 2 + z * .34, fit(v, z, 476), v, INK) + (f'<path d="M84 {y + h}H690" stroke="#d9d0b6" stroke-width="3"/>' if i < 4 else '')); y += h
a(f'<circle cx="80" cy="74" r="9" fill="{B[1]}" opacity="0"/></g>')
# the board
a('<g transform="translate(822 96) rotate(3)"><rect x="6" y="68" width="336" height="208" rx="8" fill="#05070f" opacity=".5" transform="translate(8 14)"/><rect y="62" width="336" height="208" rx="8" fill="#1c1a24"/><g transform="rotate(-13 8 58)"><rect y="8" width="336" height="46" rx="5" fill="#fffdf6"/>' + ''.join(f'<path d="M{x} 8h38l-26 46h-38z" fill="#1c1a24"/>' for x in range(34, 336, 76)) + '</g><rect y="62" width="336" height="40" fill="#fffdf6"/>' + ''.join(f'<path d="M{x} 62h38l26 40h-38z" fill="#1c1a24"/>' for x in range(-10, 300, 76)))
a((f'<text x="168" y="164" font-size="60" fill="#ffd45a" text-anchor="middle" font-family="MS">{K["show"]}</text>' if L == 'zh' else T(168, 156, 44, K['show'], '#ffd45a', 700, 'middle')) + '<path d="M16 178H320M118 178V252M218 178V252" stroke="#8a8f9c" stroke-width="2.5"/>' + ''.join(T(x, 202, 18 if L == 'zh' else 17, k, '#8fb4ff', 700, 'middle') + T(x, 243, 40, v, '#fffdf6', 700, 'middle', 'J') for x, (k, v) in zip((66, 168, 270), K['slate'])) + '</g>')
a(f'<image x="{996 - 192}" y="{792 - 384}" width="384" height="384" href="{b64(noun(tuple(J["noun"]), 12))}" style="image-rendering:pixelated"/>')
a('<rect y="850" width="1200" height="50" fill="#0b1022"/>' + T(28, 884, 22, K['no'] + ' ' + CA, '#ffd45a', 700, 'start', "'IBM Plex Mono'," + SC) + T(1172, 885, 28, '@officenoun', '#ffeecb', 700, 'end', 'J') + T(850, 884, 22, K['dir'], '#8fb4ff', 700, 'middle'))
with Shot() as h: im = h.svg(W, H, ''.join(o), 'call', False)[..., :3].astype(np.float32)
im += np.random.default_rng(3).normal(0, 2.8, im.shape[:2])[..., None]; cv2.imwrite(sys.argv[2], np.clip(im, 0, 255).astype(np.uint8)); print(sys.argv[2])
