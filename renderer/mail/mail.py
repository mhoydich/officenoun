"""the mail: what people wrote, and what we wrote back.   python3 mail.py 1 out.png"""
import sys, os, json
sys.path[:0] = ['/tmp/live/renderer']; os.chdir('/tmp/live/renderer')
from calls import *
from PIL import Image, ImageFont
W, H = 1600, 2000
MAIL = {1: [("real???", "ルナ アリゾナ", "yes."), ("wish me luck", "dimash", "luck. you didn't need it, it was free."), ("bless me", "Ransi", "gesundheit."), ("can i get legend?", "Marlinaxszy", "it only comes in the one size."),
            ("let's go", "zeon", "where? we just got here."), ("already", "0xakbarrr", "already what? it's been bothering us."), ("wow thanks sir", "YouDiet", "you're welcome. we're a stapler."), ("order 58 receipt and all, appreciate you back", "Riery", "keep it for your taxes. it says zero.")]}
J = {w: '/home/claude/pc-two/public/printer/type/jost-%d.ttf' % w for w in (500, 700)}; F_ = {}
def width(s, z, w=700, sp=0): f = F_.setdefault((z, w), ImageFont.truetype(J[w], z)); return f.getlength(s) + sp * len(s)
def wrap(s, z, room, sp):
    out, cur = [], ''
    for w in s.split():
        q = (cur + ' ' + w).strip()
        if width(q, z, 700, sp) <= room or not cur: cur = q
        else: out.append(cur); cur = w
    out += [cur]
    if len(out) != 2: return out
    ws = s.split(); return min(([' '.join(ws[:i]), ' '.join(ws[i:])] for i in range(1, len(ws))), key=lambda p: max(width(q, z, 700, sp) for q in p) + (0 if width(p[0], z, 700, sp) <= room and width(p[1], z, 700, sp) <= room else 9e9))
def draw(no):
    L_ = MAIL[no]; top = 372; rh = (H - top - 92) / len(L_); s = [R(0, 0, W, H, CREAM), R(0, 0, W, top - 26, INK), T(52, 262, 'the mail.', 300, 700, CREAM, sp=-14)]
    s += [im('mailbox', 'red', 'black', 1200, top - 26 - 32 * 10.4, 10.4)]
    for i, (a, who, b) in enumerate(L_):
        y = top + i * rh; z = 58; la, lb = wrap(a, z, 600, -1.6), wrap(b, z + 4, 690, -1.8); big = 1 if len(la) < 2 else .78; za = round(z * big); la = wrap(a, za, 600, -1.6 * big)
        tilt = (-.7, .6, -.4, .8, -.6, .5, -.8, .4)[i % 8]; hh = rh - 26
        s += [f'<g transform="rotate({tilt} 420 {y+hh/2:.0f})">', R(58, round(y + 8), 740, round(hh), '#e6cf9d'), R(48, round(y), 740, round(hh), '#fffdf6'), P2(48, y, 740, i), *[T(80, y + hh / 2 - (14 if len(la) == 1 else 11) - (len(la) - 1) * za * .54 + j * za * 1.06, t, za, 700, INK, sp=-1.6 * big) for j, t in enumerate(la)], T(82, y + hh - 20, who, 34, 500, '#6a4a2c', sp=-.6), '</g>']
        s += [T(846, y + hh / 2 + 20 - (len(lb) - 1) * (z + 4) * .53 + j * (z + 4) * 1.06, t, z + 4, 700, RED, sp=-1.8) for j, t in enumerate(lb)]
    s += [R(0, H - 78, W, 78, SUN), T(52, H - 24, 'we read all of it.', 48, 700, INK, sp=-1.4), sig(W - 52, H - 25, INK, 42)]; return svg(''.join(s), W, H)
def P2(x, y, w, i):  # a stamp in the corner of the letter, with somebody on it
    c = (CORAL, MINT, SUN, PINK, LB, VIOLET, SUN, MINT)[i % 8]; h, b = (('house', 'red'), ('clover', 'gold'), ('cloud', 'computerblue'), ('crown', 'teal'), ('taxi', 'grayscale-1'), ('retainer', 'gold'), ('stapler', 'red'), ('piggybank', 'teal'))[i % 8]; z = 1600 / 1080 * 2
    return R(round(x + w - 126), round(y + 14), 108, 116, c) + im(h, b, 'black', x + w - 126 + (108 - 32 * z) / 2, y + 14 + 116 - 32 * z - 6, z)
if __name__ == '__main__':
    shoot([(draw(int(sys.argv[1])), W, H, '/tmp/mail.png')]); Image.open('/tmp/mail.png').convert('RGB').resize((1080, 1350), Image.LANCZOS).save(sys.argv[2])
