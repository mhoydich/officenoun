"""what time did you get out? reply, and we punch your ticket.   python3 punch_ask.py out.png      (no coin on this one: it's for the paid slot)"""
import os, sys
os.environ['SHOTDIR'] = '/tmp/wk/punch/ask'; os.makedirs('/tmp/wk/punch/ask', exist_ok=True)
import cv2, numpy as np
from punch import FACE, HOLE, card, fabric, b64, noun, Shot, INK, RED
import random
W, H = 1080, 1350; f = "'Noto Sans CJK JP'"; M = "'IBM Plex Mono'"
T = lambda x, y, z, t, fill=INK, w=700, an='start', fam=f, ex='': f'<text x="{x}" y="{y}" font-size="{z}" font-weight="{w}" fill="{fill}" text-anchor="{an}" font-family="{fam}" {ex}>{t}</text>'
def tk(name, time, note, c, hole, uid): return card(470, 262, c, T(26, 48, 24, '終電', w=900) + T(444, 48, 21, '8.12.24', '#33488f', 600, 'end', M) + f'<path d="M26 66H444" stroke="{INK}" stroke-width="3"/>' + T(26, 130, 52, name, w=900) + T(26, 194, 54, time, RED, 600, fam=M if time[0].isdigit() else f) + T(26, 236, 23, note, w=500), hole, 374, 156, 1.08, uid)
o = [FACE, '<defs><radialGradient id="warm" cx=".4" cy=".2" r="1.1"><stop offset="0" stop-color="#ffcf8a" stop-opacity=".26"/><stop offset="1" stop-color="#1a0410" stop-opacity=".6"/></radialGradient></defs>', '<g transform="scale(1.52)">' + fabric(random.Random(1)) + '</g>']; a = o.append
a('<g filter="drop-shadow(0 6px 0 rgba(40,4,6,.55))">' + T(540, 176, 126, '何時に', '#fff6dc', 900, 'middle') + T(540, 322, 126, '上がれました？', '#fff6dc', 900, 'middle', ex='letter-spacing="-6"') + '</g>')
for x, y, t, q in [(30, 690, -5, ('佐藤さま', '17:02', '寄り道はケーキ屋さん。', '#cfe6d4', 'star', 'q1')), (576, 672, 4, ('田中さま', '18:47', 'おつかれさまでした。', '#cfe0f2', 'heart', 'q2')), (250, 936, -2, ('猫', '出社せず', '切符は切りました。', '#f8dfa9', 'cat', 'q3'))]: a(f'<g transform="translate({x} {y}) rotate({t})">{tk(*q)}</g>')
a('<g transform="translate(92 384) rotate(-2)">' + card(900, 330, '#fbf5e4', T(40, 62, 32, '終電', w=900) + T(860, 62, 28, '令和8年12月24日', '#33488f', 700, 'end') + f'<path d="M40 86H860" stroke="{INK}" stroke-width="4"/>' + T(40, 176, 38, 'お名前', w=700) + f'<path d="M190 184H590" stroke="{INK}" stroke-width="3" stroke-dasharray="3 9"/>' + T(40, 280, 38, '退社', w=700) + T(190, 290, 92, '__:__', RED, 600, fam=M) + T(860, 298, 26, '← 返信で教えてください', '#5a4a3a', 700, 'end')) + '</g>')
a('<rect y="1192" width="1080" height="158" fill="#ffb81f"/>' + T(40, 1258, 45, '返信してください。', INK, 900) + T(40, 1316, 38, '切符を切って、お返しします。', INK, 700))
a(f'<ellipse cx="930" cy="1320" rx="106" ry="12" fill="#8a5a00" opacity=".5"/><image x="764" y="1002" width="326" height="326" href="{b64(noun(("computerblue", "mug", "square-black"), 10))}" style="image-rendering:pixelated"/>' + T(1056, 40, 26, '@officenoun', '#ffeecb', 700, 'end', 'J'))
with Shot() as h: im = h.svg(W, H, ''.join(o), 'ask', False)[..., :3].astype(np.float32)
im += np.random.default_rng(5).normal(0, 3, im.shape[:2])[..., None]; cv2.imwrite(sys.argv[1], np.clip(im, 0, 255).astype(np.uint8)); print(sys.argv[1], os.path.getsize(sys.argv[1]))
