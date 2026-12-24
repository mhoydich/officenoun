"""twelve rooms, one building: the picture that says we're on discord. also the yoga room's own.   python3 rooms12.py"""
import os, sys
os.environ.setdefault('SHOTDIR', '/tmp/wk/badges/shot3'); os.makedirs(os.environ['SHOTDIR'], exist_ok=True); sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/train', '/tmp/wk/badges']
import cv2, numpy as np
from punch import FACE, b64, noun, Shot, CA
T = lambda x, y, z, t, fill='#13204d', w=700, an='start', fam='J', ex='': f'<text x="{x}" y="{y}" font-size="{z}" font-weight="{w}" fill="{fill}" text-anchor="{an}" font-family="{fam}" {ex}>{t}</text>'
him = lambda x, y, s, k: f'<ellipse cx="{x + 17 * s}" cy="{y + 32 * s}" rx="{12 * s}" ry="{1.5 * s}" fill="#0b1533" opacity=".28"/><image x="{x}" y="{y}" width="{32 * s}" height="{32 * s}" href="{b64(noun(k, s))}" style="image-rendering:pixelated"/>'
R = lambda x, y, w, h, c, r=0, ex='': f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{c}" {ex}/>'
CJK = "'Noto Sans CJK JP'"
def bub(x, y, w, t, c, fam='J'): return f'<path d="M{x} {y}h{w}q10 0 10 10v26q0 10 -10 10h{-w + 34}l-14 14l0 -14h-20q-10 0 -10 -10v-26q0 -10 10 -10Z" fill="{c}"/>' + T(x + w / 2, y + 33, 26, t, '#13204d', 700, 'middle', fam)
FL = 212  # where the floor is, in a room 372 x 252
def desk(): return R(196, 146, 150, 14, '#8a5a34', 3) + R(206, 160, 12, 52, '#6d4426') + R(324, 160, 12, 52, '#6d4426') + '<path d="M246 146a24 24 0 0 1 48 0Z" fill="#ffb81f"/><circle cx="270" cy="119" r="5" fill="#c98d1c"/>' + R(240, 144, 60, 5, '#c98d1c')
def mach(): return R(206, 40, 118, 172, '#c92c12', 8) + R(218, 54, 72, 96, '#0b1533', 4) + ''.join(R(224 + (i % 3) * 22, 60 + (i // 3) * 30, 16, 22, c, 3) for i, c in enumerate(['#ffb81f', '#79d3bd', '#8fb4ff', '#ff9fb0', '#ffeecb', '#b79bff', '#79d3bd', '#ffb81f', '#ff7a5c'])) + R(298, 60, 16, 40, '#ffeecb', 3) + R(224, 166, 62, 26, '#0b1533', 4) + '<g transform="translate(300 176) rotate(-12)">' + R(0, 0, 34, 34, '#fff', 6) + ''.join(f'<circle cx="{a}" cy="{b}" r="3.6" fill="#13204d"/>' for a, b in ((9, 9), (25, 25), (25, 9), (9, 25), (17, 17))) + '</g>'
def talk(): return bub(20, 22, 84, '你好', '#ffb81f', "'Noto Sans CJK SC'") + bub(140, 40, 92, 'merhaba', '#79d3bd').replace('font-size="26"', 'font-size="21"') + bub(262, 18, 78, 'hola', '#ffeecb') + bub(214, 98, 126, 'こんばんは', '#ff9fb0', CJK).replace('font-size="26"', 'font-size="22"')
def easel(): return '<path d="M300 212L270 70M206 212L236 70M253 212V60" stroke="#8a5a34" stroke-width="9" stroke-linecap="round"/>' + R(194, 48, 120, 104, '#fbf8f0', 3) + '<path d="M204 142C224 92 246 132 262 100S296 92 304 74" stroke="#ff5f3f" stroke-width="9" fill="none" stroke-linecap="round"/><circle cx="226" cy="76" r="13" fill="#ffb81f"/>'
def tv(): return R(196, 62, 146, 98, '#13204d', 10) + R(206, 72, 126, 78, '#ff7a5c', 4) + '<circle cx="269" cy="128" r="26" fill="#ffb81f"/>' + R(206, 128, 126, 22, '#6b48c8') + ''.join(R(212 + i * 26, 118, 20, 14, '#fbf8f0', 2) for i in range(4)) + R(262, 160, 14, 40, '#13204d') + R(228, 200, 82, 12, '#13204d', 4)
def shelf(): return R(196, 34, 152, 178, '#6d4426', 4) + ''.join(R(204, 42 + r * 56, 136, 48, '#4a2c17') + ''.join(R(208 + i * 17, 50 + r * 56 + (i * 7 + r * 5) % 11, 13, 40 - (i * 7 + r * 5) % 11, ['#ff5f3f', '#ffb81f', '#79d3bd', '#8fb4ff', '#ffeecb', '#ff9fb0', '#b79bff'][(i + r * 3) % 7], 1) for i in range(8)) for r in range(3))
def sea(): return R(190, 40, 156, 118, '#fbf8f0', 6) + R(199, 49, 138, 100, '#ffb3a0') + '<circle cx="268" cy="104" r="24" fill="#ffb81f"/>' + R(199, 104, 138, 45, '#33488f') + ''.join(f'<path d="M{203 + k * 6} {116 + k * 11}q11 -7 22 0t22 0t22 0t22 0t22 0" stroke="#8fb4ff" stroke-width="4" fill="none"/>' for k in range(3)) + R(266, 40, 5, 118, '#fbf8f0')
def mat(): return '<circle cx="272" cy="92" r="42" fill="#ffb81f"/>' + R(18, 204, 336, 14, '#b79bff', 7) + '<path d="M328 204q18 0 18 -14t-14 -14t-10 14" fill="none" stroke="#8a6ae0" stroke-width="6"/>'
def frames(): return R(196, 40, 66, 82, '#c98d1c') + R(203, 47, 52, 68, '#fbf8f0') + '<circle cx="229" cy="80" r="17" fill="#ff5f3f"/>' + R(276, 58, 72, 60, '#13204d') + R(282, 64, 60, 48, '#79d3bd') + '<path d="M282 112L304 82L318 98L330 78L342 112Z" fill="#33488f"/>' + R(210, 136, 96, 58, '#c98d1c') + R(217, 143, 82, 44, '#ffe08a') + '<path d="M222 182q18 -34 36 0t36 0" stroke="#c92c12" stroke-width="7" fill="none"/>'
def quiet(): return ''.join(f'<circle cx="{(i * 83) % 350 + 12}" cy="{(i * 47) % 150 + 16}" r="{1.4 + i % 3 * .7}" fill="#ffeecb"/>' for i in range(26)) + '<path d="M300 44a34 34 0 1 0 26 52a28 28 0 1 1 -26 -52Z" fill="#ffeecb"/>'
def box(): return R(206, 104, 128, 108, '#33488f', 6) + R(238, 118, 64, 9, '#0b1533', 4) + T(270, 168, 24, 'ideas', '#ffeecb', 700, 'middle') + '<g transform="rotate(9 270 90)">' + R(244, 62, 54, 58, '#fbf8f0', 2) + R(252, 74, 38, 5, '#8fb4ff') + R(252, 86, 28, 5, '#8fb4ff') + '</g>'
def pets(): return him(160, 84, 4, ('gold', 'dog', 'square-red')) + him(260, 84, 4, ('teal', 'goldfish', 'square-blue')) + ''
ROOMS = [('front-desk', '#ffe08a', '#d98500', desk, ('red', 'cordlessphone', 'square-black')), ('the-machine', '#ff9fb0', '#d4506a', mach, ('computerblue', 'chips', 'square-yellow-orange-multi')), ('any-language', '#13204d', '#33488f', talk, ('peachy-B', 'bubble-speech', 'square-red')),
 ('pets', '#79d3bd', '#2f8f78', pets, ('purple', 'cat', 'square-frog-green')), ('what-everybody-made', '#ffb3a0', '#d9c8a4', easel, ('darkbrown', 'paintbrush', 'square-blue')), ('the-channel', '#b79bff', '#6b48c8', tv, ('grayscale-7', 'couch', 'square-black')),
 ('the-reading-room', '#ffb81f', '#d98500', shelf, ('red', 'dictionary', 'square-magenta')), ('el-segundo', '#8fb4ff', '#33488f', sea, ('gold', 'wave', 'square-orange')), ('yoga', '#ff7a5c', '#c92c12', mat, ('computerblue', 'frog', 'square-red')),
 ('tezos-and-art', '#ffeecb', '#e0a24a', frames, ('green', 'crown', 'square-black')), ('the quiet room', '#0b1533', '#13204d', quiet, ('darkbrown', 'moon', 'square-blue')), ('suggestions', '#79d3bd', '#2f8f78', box, ('hotbrown', 'pencil-tip', 'square-magenta'))]
def building():
    o = ['<defs>' + FACE + '</defs>' + R(0, 0, 1200, 1500, '#ff5f3f')]; a = o.append
    a(T(40, 118, 122, "we're on discord.", '#ffeecb', 700, ex='letter-spacing="-5"') + T(44, 178, 42, "twelve rooms. somebody's usually in.", '#13204d', 700))
    a(R(26, 210, 1148, 1140, '#0b1533', 6))
    for i, (name, wall, floor, thing, who) in enumerate(ROOMS):
        x, y = 34 + (i % 3) * 380, 218 + (i // 3) * 282; dark = wall in ('#13204d', '#0b1533')
        a(f'<g transform="translate({x} {y})">' + R(0, 0, 372, 274, wall) + R(0, FL, 372, 62, floor) + thing() + him(20 if name != 'pets' else 26, FL - 148, 5, who) + T(14, 260, 27, ('# ' if ' ' not in name else '') + name, '#ffeecb' if floor in ('#33488f', '#2f8f78', '#6b48c8', '#c92c12', '#13204d', '#d4506a') else '#13204d', 700) + '</g>')
    a(T(40, 1424, 56, 'officenoun.xyz/discord', '#ffeecb', 700) + T(40, 1470, 20, 'serial no. ' + CA, '#ffd9cc', 500, fam="'IBM Plex Mono'") + T(1160, 1424, 36, '@officenoun', '#13204d', 700, 'end'))
    return ''.join(o)
def yoga():
    o = ['<defs>' + FACE + '</defs>' + R(0, 0, 1200, 760, '#ff7a5c') + '<circle cx="838" cy="330" r="236" fill="#ffb81f"/>' + R(0, 560, 1200, 200, '#6b48c8') + ''.join(f'<path d="M{-40 + k * 30} {600 + k * 44}q60 -16 120 0t120 0t120 0t120 0t120 0t120 0t120 0t120 0t120 0t120 0" stroke="#b79bff" stroke-width="6" fill="none" opacity=".5"/>' for k in range(3))]; a = o.append
    a(T(56, 150, 128, 'yoga.', '#0b1533', 700, ex='letter-spacing="-5"') + T(60, 214, 44, 'a frog runs it.', '#0b1533', 700) + T(60, 316, 34, 'breathe in.', '#fbf8f0', 700) + T(60, 362, 34, 'hold it.', '#fbf8f0', 700) + T(60, 408, 34, 'you can let go now.', '#fbf8f0', 700) + T(60, 454, 34, 'sorry. should have said.', '#fbf8f0', 700))
    a('<rect x="560" y="606" width="560" height="34" rx="17" fill="#79d3bd"/>' + him(676, 296, 10, ('computerblue', 'frog', 'square-red')) + T(1160, 724, 32, '@officenoun', '#ffeecb', 700, 'end')); return ''.join(o)
if __name__ == '__main__':
    with Shot() as h:
        cv2.imwrite('/tmp/wk/badges/rooms12.png', h.svg(1200, 1500, building(), 'r', False)[..., :3]); cv2.imwrite('/tmp/wk/badges/yoga.jpg', h.svg(1200, 760, yoga(), 'y', False)[..., :3], [1, 86])
