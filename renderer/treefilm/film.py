"""the lights coming on, all 1,240, and three of them opening.   python3 film.py stills|film"""
import json, subprocess, sys, os, math, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont
W, H, FPS = 1080, 1350, 30; T7='/home/claude/pc-two/public/printer/type/jost-700.ttf'; T5='/home/claude/pc-two/public/printer/type/jost-500.ttf'
hx = lambda s: (int(s[5:7],16), int(s[3:5],16), int(s[1:3],16)); INK, CREAM, SUN, PINK, CORAL = map(hx, ('#13204d','#ffeecb','#ffb81f','#ff9fb0','#ff5f3f'))
D = json.load(open('/tmp/treefilm/pts.json')); COL = [SUN, PINK, CORAL]
cx, top, th = W/2, 338, 822; tw = th*.42; rad = max(2., D['gap']*th*.3); SH = 4
P = sorted(([cx+x*tw, top+y*th, c] for x, y, c in D['p']), key=lambda q: -q[1])
rng = np.random.default_rng(5); order = np.argsort([-(q[1]) + rng.uniform(-26, 26) for q in P]); P = [P[i] for i in order]
def poly(im, pts, c): cv2.fillPoly(im, [np.round(np.array(pts)*(1<<SH)).astype(np.int32)], c, cv2.LINE_AA, SH)
def dot(im, x, y, r, c): cv2.circle(im, (round(x*(1<<SH)), round(y*(1<<SH))), round(r*(1<<SH)), c, -1, cv2.LINE_AA, SH)
def star(im, x, y, r, c):
    a = [(x+math.cos(i*math.pi/8-math.pi/2)*(r*.2 if i%2 else r*.55 if i%4 else r), y+math.sin(i*math.pi/8-math.pi/2)*(r*.2 if i%2 else r*.55 if i%4 else r)) for i in range(16)]; poly(im, a, c)
def text(im, s, x, y, size, col, font=T7, anchor='ls', ls=0):
    f = ImageFont.truetype(font, size); pil = Image.fromarray(im); d = ImageDraw.Draw(pil)
    if ls:
        w = sum(f.getlength(ch)+ls*size for ch in s)-ls*size; px = x-w/2 if anchor[0]=='m' else x-w if anchor[0]=='r' else x
        for i, ch in enumerate(s): d.text((px, y), ch, font=f, fill=col, anchor='ls'); px += f.getlength(s[i:i+2])-(f.getlength(s[i+1]) if i+1 < len(s) else 0)+ls*size
    else: d.text((x, y), s, font=f, fill=col, anchor=anchor)
    return np.array(pil)
def base():
    im = np.zeros((H, W, 3), np.uint8); im[:] = INK; fl = top+th+66; u = tw*.01
    im[fl:fl+7, int(cx-tw*1.02):int(cx+tw*1.02)] = hx('#0b1533'); cv2.rectangle(im, (int(cx-8*u), int(top+th-2)), (int(cx+8*u), fl-1), hx('#a4552f'), -1)
    for x, w, h, c, r, band in [(-74,26,17,'#ff5f3f','#ffeecb',0),(-46,15,22,'#8fb4ff','#ffeecb',1),(-29,18,11,'#ffb81f','#c92c12',0),(12,20,20,'#ff9fb0','#fbf8f0',1),(35,27,13,'#ffeecb','#ff5f3f',0),(64,14,18,'#79d3bd','#c92c12',0)]:
        X, WW, HH = cx+x*u, w*u, h*u; cv2.rectangle(im, (round(X), round(fl-HH)), (round(X+WW), fl-1), hx(c), -1); cv2.rectangle(im, (round(X+WW*.42), round(fl-HH)), (round(X+WW*.58), fl-1), hx(r), -1)
        if band: cv2.rectangle(im, (round(X), round(fl-HH*.62)), (round(X+WW), round(fl-HH*.42)), hx(r), -1)
    for y0, y1, a, b in reversed(D['tiers']):
        for c, s in ((hx('#1c7a68'), -1), (hx('#155f55'), 1)): poly(im, [(cx, top+y0*th), (cx+s*a*tw, top+y0*th), (cx+s*b*tw, top+y1*th), (cx, top+y1*th)], c)
    for x, y, _ in P: dot(im, x, y, rad, hx('#0f4a44'))
    return text(im, 'last christmas.', W/2, 176, 158, CREAM, anchor='ms', ls=-.05)
ART = [('/tmp/lcart/17.png', 'Pool Frogs, Four O\u2019Clock Float'), ('/tmp/lcart/02.png', 'Dracula, 1897'), ('/tmp/lcart/14.png', 'The Shark, a skateboard'), ('/tmp/lcart/09.png', 'The Chicken & the Mountain')]
def art(p, box=600):
    im = cv2.imread(p); h, w = im.shape[:2]; k = box/max(h, w*1.0); im = cv2.resize(im, (round(w*k), round(h*k)), interpolation=cv2.INTER_AREA); return im
LEAD, RISE, STAR = 16, 150, 14; OPEN0 = LEAD+RISE+34; EACH = 34; N = len(ART); END = OPEN0+N*EACH; TOTAL = END+64
B = base(); LIT = B.copy(); lit_n = 0; PICS = None; PICK = [min(range(len(P)), key=lambda i: abs(P[i][0]-x)+abs(P[i][1]-y)) for x, y in ((430, 960), (660, 760), (500, 640), (620, 1040))]
ease = lambda k: 1-(1-k)**3
def foot(im, big, small=None):
    im = text(im, big, W/2, 1296 if small is None else 1284, 62, CREAM, anchor='ms', ls=-.02); return im
def frame(f):
    global LIT, lit_n
    k = min(1, max(0, (f-LEAD)/RISE)); n = round(len(P)*(k*k*(3-2*k)*.55+k*.45))
    if n < lit_n: LIT = B.copy(); lit_n = 0
    for i in range(lit_n, n): dot(LIT, P[i][0], P[i][1], rad, COL[P[i][2]])
    lit_n = n; im = LIT.copy()
    for i in range(max(0, n-26), n if k < 1 else 0): dot(im, P[i][0], P[i][1], rad*1.7, hx('#fff6dc'))
    if k >= 1 or n > 200:
        t = f//11
        for i in range(0, n):
            if P[i][2] == 0 and (i*2654435761 >> 7) % 9 == t % 9: dot(im, P[i][0], P[i][1], rad, hx('#fff3c9'))
    s = f-LEAD-RISE; r = 74
    star(im, cx, top-14, r*(1 if s < 0 else 1+.55*math.exp(-s/5)*math.cos(s*.55)), hx('#3a4a86') if s < 0 else CREAM)
    if f < LEAD+RISE+6: return foot(im, f'{n:,} light{"" if n == 1 else "s"}')
    if f < OPEN0: return foot(im, 'every one is a piece of art.')
    if f < END:
        j, q = divmod(f-OPEN0, EACH); a, name = PICS[j]; o = ease(min(1, (q+1)/8)) if q < 26 else 1-ease(min(1, (q-25)/8)); x0, y0, _ = P[PICK[j]]; h, w = a.shape[:2]; X, Y = x0+(W/2-x0)*o, y0+(772-y0)*o; S = max(.02, o)
        ww, hh = max(6, round(w*S)), max(6, round(h*S)); pad = max(2, round(12*S)); x1, y1 = round(X-ww/2), round(Y-hh/2); im = cv2.addWeighted(im, 1-.42*o, np.full_like(im, 0)+np.uint8(INK), .42*o, 0)
        cv2.rectangle(im, (x1-pad, y1-pad), (x1+ww+pad-1, y1+hh+pad-1), CREAM, -1); im[y1:y1+hh, x1:x1+ww] = cv2.resize(a, (ww, hh), interpolation=cv2.INTER_AREA if S < 1 else cv2.INTER_LINEAR)
        return foot(im, 'free.' if o < .5 else name)
    return text(im, 'officenoun.xyz/lastchristmas', W/2, 1300, 70, SUN, anchor='ms', ls=-.022)
def main(kind):
    global PICS; PICS = [(art(p), n) for p, n in ART]
    if kind == 'stills':
        for i, f in enumerate((0, 60, 130, LEAD+RISE+12, OPEN0+14, OPEN0+EACH+14, OPEN0+EACH*3+14, TOTAL-1)): cv2.imwrite(f'/tmp/treefilm/s{i}.png', frame(f))
    else:
        ff = subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-framerate',str(FPS),'-i','-','-i','/tmp/treefilm/snd.wav','-c:v','libx264','-crf','20','-preset','medium','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart','/tmp/treefilm/tmp.mp4'], stdin=subprocess.PIPE)
        for f in range(TOTAL): ff.stdin.write(frame(f).tobytes())
        ff.stdin.close(); assert ff.wait() == 0; os.rename('/tmp/treefilm/tmp.mp4', '/tmp/treefilm/tree.mp4')
    print(TOTAL, TOTAL/FPS, LEAD, RISE, OPEN0, EACH, END)
if __name__ == '__main__': main(sys.argv[1])
