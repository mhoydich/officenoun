"""the office's discord: the server's picture, the machine's picture, the punch clock, and the post that says come in.   python3 discordart.py"""
import os, sys
os.environ.setdefault('SHOTDIR', '/tmp/wk/badges/shot2'); os.makedirs(os.environ['SHOTDIR'], exist_ok=True); sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/train', '/tmp/wk/badges']
import cv2, numpy as np
from punch import FACE, b64, noun, Shot, CA
from art import *
T = lambda x, y, z, t, fill='#13204d', w=700, an='start', fam='J', ex='': f'<text x="{x}" y="{y}" font-size="{z}" font-weight="{w}" fill="{fill}" text-anchor="{an}" font-family="{fam}" {ex}>{t}</text>'
him = lambda x, y, s, k, sh=True: (f'<ellipse cx="{x + 17 * s}" cy="{y + 32 * s}" rx="{12 * s}" ry="{1.6 * s}" fill="#0b1533" opacity=".35"/>' if sh else '') + f'<image x="{x}" y="{y}" width="{32 * s}" height="{32 * s}" href="{b64(noun(k, s))}" style="image-rendering:pixelated"/>'
with Shot() as h:
    # round crops cut the corners, so everything sits well inside the circle
    sq = lambda bg, k, s, y: f'<defs>{FACE}</defs><rect width="1024" height="1024" fill="{bg}"/><image x="{512 - 16 * s}" y="{y}" width="{32 * s}" height="{32 * s}" href="{b64(noun(k, s))}" style="image-rendering:pixelated"/>'
    cv2.imwrite('/tmp/wk/badges/server.png', h.svg(1024, 1024, sq('#ffb81f', ('computerblue', 'stapler', 'square-black'), 22, 120), 's', False)[..., :3])
    cv2.imwrite('/tmp/wk/badges/bot.png', h.svg(1024, 1024, sq('#79d3bd', ('gold', 'vending-machine', 'square-black'), 22, 130), 'm', False)[..., :3])
    # the clock on the wall by the door, 1200x760 like the badges
    o = [f'<defs>{FACE}</defs><rect width="1200" height="760" fill="#79d3bd"/><rect y="600" width="1200" height="160" fill="#2f8f78"/>']; a = o.append
    a('<rect x="318" y="66" width="420" height="600" rx="26" fill="#0b1533" opacity=".22" transform="translate(10 14)"/><rect x="318" y="66" width="420" height="600" rx="26" fill="#33488f"/><rect x="346" y="94" width="364" height="330" rx="16" fill="#fbf8f0"/>')
    a('<circle cx="528" cy="258" r="138" fill="#fff" stroke="#13204d" stroke-width="12"/>' + ''.join(f'<path d="M528 {134 if i % 3 else 134}V{150 if i % 3 else 164}" stroke="#13204d" stroke-width="{6 if i % 3 else 11}" transform="rotate({i * 30} 528 258)"/>' for i in range(12)))
    a('<path d="M528 258L450 246" stroke="#13204d" stroke-width="18" stroke-linecap="round"/><path d="M528 258L568 168" stroke="#13204d" stroke-width="11" stroke-linecap="round"/><circle cx="528" cy="258" r="11" fill="#c92c12"/>')
    a('<rect x="372" y="452" width="312" height="30" rx="8" fill="#0b1533"/><g transform="rotate(-3 528 560)"><rect x="396" y="466" width="264" height="230" fill="#ffe08a"/><path d="M396 528H660M396 574H660M396 620H660" stroke="#c98d1c" stroke-width="4"/>' + T(414, 514, 32, 'time card', '#13204d') + T(414, 562, 28, 'in', '#8a6a1c', 500) + T(642, 562, 28, '9:04', '#c92c12', 700, 'end', "'IBM Plex Mono'") + T(414, 608, 28, 'out', '#8a6a1c', 500) + T(414, 654, 28, 'lunch', '#8a6a1c', 500) + T(642, 654, 28, 'yes', '#33488f', 700, 'end', "'IBM Plex Mono'") + '</g>')
    a(him(804, 344, 10, ('red', 'mug', 'square-magenta')) + him(26, 344, 10, ('peachy-B', 'frog', 'square-red')) + T(1172, 50, 30, '@officenoun', '#13204d', 700, 'end'))
    cv2.imwrite('/tmp/wk/badges/clock.jpg', h.svg(1200, 760, ''.join(o), 'c', False)[..., :3], [1, 86])
