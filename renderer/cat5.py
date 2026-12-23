"""where the fifth cat could be. the picture's "santa comes to athens" by christina savvatianou.   python3 cat5.py out.jpg"""
import sys, base64, io
from badge import *
W, H = 1600, 2000
def scene():
    a = Image.open('/tmp/santa/53498.png').convert('RGB').resize((1464, 1464), Image.LANCZOS); b = io.BytesIO(); a.save(b, 'PNG'); u = 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode(); X, Y = 68, 300; k = 1464 / 500
    s = [R(0, 0, W, H, '#b79bff'), T(56, 218, 'where\'s the cat?', 216, 700, INK, sp=-10.6), R(X + 12, Y + 14, 1464, 1464, '#8f70d8'), R(X - 12, Y - 12, 1488, 1488, CREAM), f'<image href="{u}" x="{X}" y="{Y}" width="1464" height="1464"/>']
    def c(x, y, rx, ry, t, tx, ty, an='middle'):
        x, y, tx, ty = X + x * k, Y + y * k, X + tx * k, Y + ty * k; w = len(t) * 31 + 40; bx = tx - w / 2 if an == 'middle' else tx
        return f'<ellipse cx="{x}" cy="{y}" rx="{rx*k}" ry="{ry*k}" fill="none" stroke="{SUN}" stroke-width="15" transform="rotate(-6 {x} {y})"/>' + R(bx, ty - 50, w, 70, SUN) + T(bx + w / 2, ty + 2, t, 56, 700, INK, 'middle', sp=-1.9)
    s += [c(104, 322, 66, 25, 'under the sleigh', 108, 372), c(405, 158, 52, 34, 'behind a column', 400, 214), c(341, 398, 27, 36, 'in the bath', 380, 456), c(163, 82, 62, 60, 'the moon', 163, 166)]
    s += [T(56, 1898, "we've circled everywhere it could be.", 86, 700, INK, sp=-3.2), T(58, 1966, '"santa comes to athens," by christina savvatianou', 44, 500, INK, sp=-1)]
    return svg(''.join(s), W, H)
if __name__ == '__main__': shoot([(scene(), W, H, '/tmp/c5.png')]); Image.open('/tmp/c5.png').convert('RGB').save(sys.argv[1], quality=90, subsampling=0)
