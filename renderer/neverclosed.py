"""永不打烊. somebody wrote that the office is an endless reality show, so this is its poster.   python3 neverclosed.py out.png [lang]"""
import base64, os, random, sys
os.environ['SHOTDIR'] = '/tmp/wk/never'; os.makedirs('/tmp/wk/never', exist_ok=True); sys.path[:0] = ['/tmp/live/renderer']
import cv2, numpy as np
from punch import FACE, b64, noun, Shot, CA
import glob
MS = glob.glob('/tmp/wk/**/ma-shan-zheng/files/ma-shan-zheng-chinese-simplified-400-normal.woff2', recursive=True)[0]; W, H = 1200, 1500; r = random.Random(12)
SC = "'Noto Sans CJK SC'"; SE = "'Noto Serif CJK SC'"
T = lambda x, y, z, t, fill, w=700, an='middle', fam=SC, ex='': f'<text x="{x}" y="{y}" font-size="{z}" font-weight="{w}" fill="{fill}" text-anchor="{an}" font-family="{fam}" {ex}>{t}</text>'
o = [FACE + f'<style>@font-face{{font-family:MS;src:url(file://{MS})}}</style>']; a = o.append
a('''<defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d1a4a"/><stop offset=".45" stop-color="#4b2b7f"/><stop offset=".72" stop-color="#d6453a"/><stop offset="1" stop-color="#ffb04a"/></linearGradient>
<radialGradient id="mo" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff3c4"/><stop offset=".7" stop-color="#ffd45a"/><stop offset="1" stop-color="#ffb81f"/></radialGradient><radialGradient id="gl" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffcf6b" stop-opacity=".75"/><stop offset="1" stop-color="#ffcf6b" stop-opacity="0"/></radialGradient>
<linearGradient id="tw" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1b2a5c"/><stop offset=".5" stop-color="#26397a"/><stop offset="1" stop-color="#121d45"/></linearGradient><linearGradient id="fl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a81f0a"/><stop offset="1" stop-color="#7c1204"/></linearGradient>
<filter id="bl" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="9"/></filter><clipPath id="top"><rect width="1200" height="1010"/></clipPath></defs><rect width="1200" height="1500" fill="url(#sk)"/><g clip-path="url(#top)">''')
import math
for i in range(40):
    t = i * math.pi / 20; u = t + math.pi / 44; a(f'<path d="M600 520L{600 + 1500 * math.cos(t):.0f} {520 + 1500 * math.sin(t):.0f}L{600 + 1500 * math.cos(u):.0f} {520 + 1500 * math.sin(u):.0f}Z" fill="#ffd45a" opacity=".10"/>')
a('<circle cx="600" cy="520" r="520" fill="url(#gl)"/><circle cx="600" cy="500" r="318" fill="url(#mo)"/>')
for i in range(80): a(f'<circle cx="{r.uniform(0, 1200):.0f}" cy="{r.uniform(0, 330):.0f}" r="{r.uniform(1, 3):.1f}" fill="#fff" opacity="{r.uniform(.3, .95):.2f}"/>')
# the city, asleep. and the one building that isn't
for x, w, h in ((-20, 130, 300), (96, 100, 210), (188, 128, 350), (806, 118, 330), (912, 96, 240), (1000, 124, 380), (1112, 110, 260)): a(f'<rect x="{x}" y="{980 - h}" width="{w}" height="{h + 40}" fill="#120f33" opacity=".93"/>')
a('<rect x="392" y="258" width="416" height="760" fill="url(#tw)"/><rect x="392" y="258" width="416" height="16" fill="#0b1533"/><rect x="560" y="176" width="10" height="84" fill="#0b1533"/><circle cx="565" cy="170" r="10" fill="#ff5f3f"/><circle cx="565" cy="170" r="30" fill="#ff5f3f" opacity=".3"/>')
a('<rect x="420" y="196" width="118" height="62" fill="#0b1533"/>' + T(479, 240, 44, '营业', '#ff8f73', 900) + '<rect x="600" y="196" width="180" height="62" fill="#0b1533"/>' + T(690, 238, 36, '24小时', '#ffd45a', 900))
for j in range(10):
    for i in range(7):
        x, y = 414 + i * 54.6, 296 + j * 62; c = r.choice(['#ffe08a', '#ffd45a', '#fff0b8', '#ffc73f', '#bfe3ea']); a(f'<rect x="{x:.0f}" y="{y}" width="42" height="42" fill="{c}"/>'); k = r.random()
        if k < .16: a(f'<rect x="{x + 13:.0f}" y="{y + 18}" width="16" height="24" fill="#13204d"/><rect x="{x + 11:.0f}" y="{y + 10}" width="20" height="13" fill="#13204d"/>')
        elif k < .27: a(f'<path d="M{x + 8:.0f} {y + 42}v-14h16v-6h8v20z" fill="#2f8f5b"/>')
        elif k < .37: a(f'<rect x="{x + 6:.0f}" y="{y + 26}" width="30" height="4" fill="#8a5a34"/><rect x="{x + 16:.0f}" y="{y + 12}" width="14" height="12" fill="#33488f"/>')
a('</g><rect y="985" width="1200" height="515" fill="url(#fl)"/><rect y="985" width="1200" height="7" fill="#ffd45a"/>')
# the cast
CAST = [(('computerblue', 'stapler', 'square-red'), 136, 9, '订书机', '饰　法务'), (('green', 'frog', 'square-red'), 352, 10, '青蛙', '饰　瑜伽老师'), (('red', 'mug', 'square-black'), 600, 13, '咖啡', '饰　最早到的那位'), (('gold', 'cake', 'square-black'), 850, 10, '蛋糕', '饰　寿星（每天）'), (('teal', 'vending-machine', 'square-black'), 1066, 9, '售货机', '饰　它自己')]
for g, x, z, n, p in CAST:
    s = z * 32; y = 1000; a(f'<ellipse cx="{x}" cy="{y}" rx="{s * .36:.0f}" ry="{s * .05:.0f}" fill="#000" opacity=".5"/><image x="{x - s / 2:.0f}" y="{y - s + z * .2:.0f}" width="{s}" height="{s}" href="{b64(noun(g, z))}" style="image-rendering:pixelated"/>')
for g, x, z, n, p in CAST: a(T(x, 1043, 32, n, '#ffd45a', 900) + T(x, 1075, 23, p, '#ffeecb', 700))
# the title
a(f'<g stroke-linejoin="round"><text x="600" y="1308" font-size="244" fill="#3a0702" stroke="#3a0702" stroke-width="34" text-anchor="middle" font-family="MS" transform="translate(8 12)">永不打烊</text><text x="600" y="1308" font-size="244" fill="#c92c12" stroke="#c92c12" stroke-width="26" text-anchor="middle" font-family="MS">永不打烊</text><text x="600" y="1308" font-size="244" fill="#fff6dc" stroke="#fff6dc" stroke-width="3" text-anchor="middle" font-family="MS">永不打烊</text></g>')
a(T(600, 1376, 38, '办公室里的又一天　没有大结局的真人秀', '#ffd45a', 900))
a('<path d="M60 1396H1140" stroke="#ffd45a" stroke-width="2" opacity=".6"/>' + T(600, 1428, 25, '原著　NO.12　　编剧　大家　　导演　空缺　　首席执行官　没有　　集数　没完', '#ffeecb', 700))
a(T(60, 1474, 25, '全天播出　officenoun.xyz/live', '#ffeecb', 900, 'start') + T(1140, 1474, 19.5, '编号 ' + CA, '#ffd45a', 700, 'end', "'IBM Plex Mono'," + SC))
# the line at the top
a(T(600, 74, 41, '第一代回答问题，第二代执行任务。', '#ffeecb', 900) + T(600, 132, 47, '这一代，在泡咖啡。', '#ffd45a', 900) + T(1172, 36, 24, '@officenoun', '#ffeecb', 700, 'end', 'J'))
with Shot() as h: im = h.svg(W, H, ''.join(o), 'never', False)[..., :3].astype(np.float32)
# printed a while ago, folded in four
for x in (400, 800): im[:, x - 1:x + 2] *= np.array([.90, 1.07, .95])[None, :, None]
for y in (500, 1000): im[y - 1:y + 2] *= np.array([.90, 1.07, .95])[:, None, None]
im += np.random.default_rng(8).normal(0, 5.2, im.shape[:2])[..., None]; im = im * .97 + np.array([20, 26, 34]) * .10; cv2.imwrite(sys.argv[1], np.clip(im, 0, 255).astype(np.uint8)); print(sys.argv[1], os.path.getsize(sys.argv[1]))
